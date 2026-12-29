"""Local-only Spine conversion. Mount on the same loopback origin as the editor."""
import io
import json
import re
import struct
import subprocess
import tempfile
import threading
import zipfile
from pathlib import Path

SPINE = Path('/Applications/Spine.app/Contents/MacOS/Spine')
VERSIONS = {'4.2': '4.2.43', '4.3': '4.3.26'}
LIMIT = 128 * 1024 * 1024
LOCK = threading.Lock()


def check(value):
    if not value:
        raise ValueError('invalid')


def relative(name):
    check(isinstance(name, str) and 0 < len(name) <= 500)
    check(all(p and p == p.strip() and not p.startswith('.') and
              not re.search(r'[\\:\x00-\x1f]', p) for p in name.split('/')))
    return name


def inputs(data, folder):
    with zipfile.ZipFile(io.BytesIO(data)) as z:
        items = z.infolist()
        check(len(items) < 5000 and sum(i.file_size for i in items) <= LIMIT)
        check(all(i.compress_type == zipfile.ZIP_STORED for i in items))
        pixels = 0
        for i in items:
            if i.filename in ('input.json', 'options.json'):
                continue
            name = relative(i.filename)
            check(name.startswith('images/') and name.endswith('.png'))
            raw = z.read(i)
            check(raw.startswith(b'\x89PNG\r\n\x1a\n') and raw[12:16] == b'IHDR')
            w, h = struct.unpack('>II', raw[16:24])
            pixels += w*h
            check(0 < max(w, h) <= 8192 and pixels <= 100_000_000)
            dest = folder / name
            dest.parent.mkdir(parents=True, exist_ok=True)
            with dest.open('xb') as out:
                out.write(raw)
        j = json.loads(z.read('input.json'))
        options = json.loads(z.read('options.json'))
    # No client-provided filesystem roots, project paths, output paths or CLI arguments.
    j['skeleton']['images'] = './images/'
    j['skeleton']['audio'] = './audio/'
    for skin in j['skins']:
        for group in skin.get('attachments', {}).values():
            for key, att in group.items():
                relative(att.get('path') or att.get('name') or key)
                check(0 <= att.get('sequence', {}).get('count', 0) <= 4096)
    for event in j.get('events', {}).values():
        if event.get('audio'):
            relative(event['audio'])
    (folder/'Effect.json').write_text(json.dumps(j, ensure_ascii=False, allow_nan=False))
    return options


def settings(o):
    def num(k, lo, hi):
        n = o[k]
        check(type(n) is int and lo <= n <= hi)
        return n
    binary = o['binary'] is True
    cfg = {'class': 'export-binary' if binary else 'export-json',
           'extension': '.skel' if binary else '.json',
           'nonessential': bool(o['extra']), 'cleanUp': bool(o['cleanup'])}
    if not o['pack']:
        return cfg
    scale = o['scale']
    check(type(scale) in (int, float) and .05 <= scale <= 8)
    check(o['packing'] in ('rectangles', 'polygons'))
    pack = {k: bool(o[k]) for k in ('alias', 'rotation', 'ignoreBlankImages', 'stripWhitespaceX',
                                    'stripWhitespaceY', 'premultiplyAlpha', 'edgePadding')}
    for dim in ('Width', 'Height'):
        pack['min'+dim] = num('min'+dim, 1, 8192)
        pack['max'+dim] = num('max'+dim, pack['min'+dim], 8192)
    filt = 'Linear' if o['smooth'] else 'Nearest'
    pack.update(pot=False, scale=[scale], outputFormat='png', packing=o['packing'],
                paddingX=num('paddingX', 0, 64), paddingY=num('paddingY', 0, 64),
                alphaThreshold=num('alphaThreshold', 0, 254), filterMin=filt, filterMag=filt,
                useIndexes=False, limitMemory=True)
    cfg['packAtlas'] = pack
    return cfg


def archive(out, cfg, project=None):
    # Spine uses both Effect2.png and Effect_2.png. Only ship pages
    # referenced by this atlas and fail the whole export if one is missing.
    names = ['Effect'+cfg['extension']]
    if 'packAtlas' in cfg:
        names.append('Effect.atlas')
        atlas = out/names[-1]
        check(atlas.is_file() and not atlas.is_symlink())
        for page in re.split(r'\n[ \t]*\n+', atlas.read_text(encoding='utf-8-sig').strip()):
            name = page.split('\n', 1)[0].strip()
            check(re.fullmatch(r'Effect(?:_?\d+)?\.png', name) and name not in names)
            names.append(name)
    buf = io.BytesIO()
    with zipfile.ZipFile(buf, 'w') as z:
        if project is not None:
            check(project.is_file() and not project.is_symlink() and 0 < project.stat().st_size <= LIMIT)
            z.write(project, 'Effect.spine')
        for name in names:
            f = out/name
            check(f.is_file() and not f.is_symlink() and f.stat().st_size > 0)
            check(buf.tell()+f.stat().st_size <= LIMIT*2)
            z.write(f, name)
    return buf.getvalue()


def convert(data):
    with tempfile.TemporaryDirectory(prefix='customvfx-') as temp:
        root = Path(temp).resolve()
        o = inputs(data, root)
        cfg = settings(o)
        (root/'export.json').write_text(json.dumps(cfg))
        args = [str(SPINE), '-u', VERSIONS[o['version']], '-i', str(root/'Effect.json'),
                '-o', str(root/'Effect.spine'), '-r', 'Effect', '-i', str(root/'Effect.spine'),
                '-o', str(root/'out'), '-e', str(root/'export.json')]
        result = subprocess.run(args, cwd=root, timeout=180, stdin=subprocess.DEVNULL,
                                stdout=subprocess.PIPE, stderr=subprocess.STDOUT)
        log = result.stdout
        if result.returncode or b'ERROR:' in log:
            raise ValueError('pack' if b'packing' in log.lower() else 'spine')
        project = root/'Effect.spine' if o.get('project') is True else None
        return archive(root/'out', cfg, project), log.count(b'WARNING:')


def handle(h, post=False):
    origin = '127.0.0.1:%s' % h.server.server_port
    if (h.server.server_address[0] != '127.0.0.1' or h.client_address[0] != '127.0.0.1'
            or h.headers.get('Host') != origin or h.path != '/api/spine'
            or post and (h.headers.get('Origin') != 'http://'+origin or
                         h.headers.get('Content-Type') != 'application/zip' or
                         h.headers.get('X-CustomVFX') != '1')):
        h.send_error(403)
        return
    if not SPINE.is_file():
        h.send_error(503)
        return
    if not post:
        h.send_response(204)
        h.send_header('X-CustomVFX', '1')
        h.end_headers()
        return
    if not LOCK.acquire(False):
        h.send_error(409)
        return
    try:
        n = int(h.headers.get('Content-Length', 0))
        if not 0 < n <= LIMIT:
            h.send_error(413)
            return
        h.connection.settimeout(30)
        data, warnings = convert(h.rfile.read(n))
    except subprocess.TimeoutExpired:
        h.send_error(504)
        return
    except Exception as exc:
        h.send_error(422, 'pack' if str(exc) == 'pack' else 'conversion')
        return
    finally:
        LOCK.release()
    h.send_response(200)
    h.send_header('Content-Type', 'application/zip')
    h.send_header('Content-Length', str(len(data)))
    h.send_header('X-Spine-Warnings', str(warnings))
    h.send_header('Cache-Control', 'no-store')
    h.end_headers()
    h.wfile.write(data)
