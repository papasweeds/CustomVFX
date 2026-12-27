#!/usr/bin/env python3
"""Adds a folder of numbered PNG frames to the library as a ready Spine effect (effects/spine/<id>/).

A .spine project cannot be read, so its PNG sequences are taken straight from the project's images folder.

    python3 tools/add_sequence.py <folder with PNG> <id> "<name>" [--group combat|orb|ui] [--cat <section id>]
                                  [--fps 30] [--max 512] [--loop]

--group  section in the editor's gallery
--cat    section in the "Библиотека эффектов" tab (ids are in effects/library.json, "cats")
--max    longest side of a frame in pixels; bigger frames are scaled down
Needs Pillow. Afterwards: python3 tools/bump.py, then commit.
"""
import argparse, json, os, re, shutil, sys
from PIL import Image

ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), "..")
a = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
a.add_argument("src"); a.add_argument("id"); a.add_argument("name")
a.add_argument("--group", default="combat", choices=["combat", "orb", "ui"]); a.add_argument("--cat")
a.add_argument("--fps", type=float, default=30); a.add_argument("--max", type=int, default=512)
a.add_argument("--loop", action="store_true"); a.add_argument("--replace", action="store_true", help="overwrite an effect with the same id")
o = a.parse_args()
if not re.fullmatch(r"[a-z0-9_]+", o.id):
    sys.exit("id: lowercase latin letters, digits and _ only")
if o.fps <= 0 or o.max < 1:
    sys.exit("--fps and --max must be above zero")


def load(p):
    with open(os.path.join(ROOT, p), encoding="utf-8") as f:
        return json.load(f)


def save(p, d):
    with open(os.path.join(ROOT, p), "w", encoding="utf-8") as f:
        json.dump(d, f, ensure_ascii=False, indent=1)


man, lib = load("effects/manifest.json"), load("effects/library.json")
if o.cat and o.cat not in [c["id"] for c in lib["cats"]]:
    sys.exit("No such section: " + o.cat + ". Sections: " + ", ".join(c["id"] for c in lib["cats"]))
out = os.path.join(ROOT, "effects", "spine", o.id)
if (os.path.exists(out) or any(m["id"] == o.id for m in man["spine"])) and not o.replace:
    sys.exit(o.id + " already exists, use --replace to overwrite it")
key = lambda s: [int(x) if x.isdigit() else x.lower() for x in re.split(r"(\d+)", s)]
names = sorted((f for f in os.listdir(o.src) if f.lower().endswith(".png") and not f.startswith(".")), key=key)
if not names:
    sys.exit("No PNG files in " + o.src)

ims = [Image.open(os.path.join(o.src, f)).convert("RGBA") for f in names]
W, H = ims[0].size
if any(i.size != (W, H) for i in ims):
    sys.exit("Frames have different sizes, export them untrimmed")
k = min(1, o.max / max(W, H)); w, h = max(1, round(W * k)), max(1, round(H * k))
shutil.rmtree(out, ignore_errors=True); os.makedirs(os.path.join(out, "images", "seq"))
att, keys, size = {}, [], 0
for i, im in enumerate(ims):
    n = "seq/f%03d" % i; p = os.path.join(out, "images", n + ".png")
    (im.resize((w, h), Image.LANCZOS) if k < 1 else im).save(p, optimize=True)
    att[n] = {"width": w, "height": h}; size += os.path.getsize(p)
    keys.append({"time": round(i / o.fps, 4), "name": n} if i else {"name": n})
keys.append({"time": round(len(ims) / o.fps, 4), "name": "seq/f000" if o.loop else None})
skel = {"skeleton": {"hash": o.id, "spine": "4.2.00", "x": -w / 2, "y": -h / 2, "width": w, "height": h, "images": "./images/", "fps": o.fps},
        "bones": [{"name": "root"}], "slots": [{"name": "seq", "bone": "root", "attachment": "seq/f000"}],
        "skins": [{"name": "default", "attachments": {"seq": att}}],
        "animations": {"loop" if o.loop else "animation": {"slots": {"seq": {"attachment": keys}}}}}
with open(os.path.join(out, "skeleton.json"), "w", encoding="utf-8") as f:
    json.dump(skel, f, separators=(",", ":"))

# poster: the fullest frame
best = max(ims, key=lambda im: sum(im.getchannel("A").resize((32, 32)).tobytes()))
s = min(220 / W, 220 / H); b = best.resize((max(1, round(W * s)), max(1, round(H * s))), Image.LANCZOS)
poster = Image.new("RGBA", (256, 256), (0, 0, 0, 0)); poster.paste(b, ((256 - b.width) // 2, (256 - b.height) // 2)); poster.save(os.path.join(out, "poster.png"))

entry = {"id": o.id, "name": o.name, "duration": round(len(ims) / o.fps, 3), "group": o.group}
at = next((i for i, m in enumerate(man["spine"]) if m["id"] == o.id), None)
if at is None:
    man["spine"].append(entry)
else:
    man["spine"][at] = entry
save("effects/manifest.json", man)
if o.cat:
    lib["fx"]["s_" + o.id] = o.cat; save("effects/library.json", lib)
print(o.id, "·", len(ims), "frames", (W, H), "->", (w, h), "· %.1f MB" % (size / 1e6))
