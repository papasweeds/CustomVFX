#!/usr/bin/env python3
"""Builds sounds/library.json from the files in sounds/.

Each sound sits in sounds/<category folder>/<file>. The script reads length, channels and sample rate with ffprobe
and a small waveform (96 peaks) with ffmpeg, and keeps what is already in library.json: names, categories, their order
and anything set by hand. A new folder becomes a new category named after the folder; a file outside folders goes to "Прочее".

    python3 tools/build_sounds.py            # from the repository root
"""
import base64, json, os, re, subprocess, sys
from array import array

ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "sounds")
EXT = {".wav", ".ogg", ".mp3", ".flac", ".m4a", ".aif", ".aiff", ".opus"}
PEAKS = 96


def slug(s):
    s = re.sub(r"[^\w]+", "_", s.lower(), flags=re.U).strip("_")
    return s or "x"


def probe(path):
    out = subprocess.run(["ffprobe", "-v", "error", "-select_streams", "a:0", "-show_entries",
                          "stream=channels,sample_rate:format=duration", "-of", "json", path],
                         capture_output=True, text=True, check=True).stdout
    d = json.loads(out)
    st = (d.get("streams") or [{}])[0]
    return round(float(d["format"]["duration"]), 3), int(st.get("channels", 1)), int(st.get("sample_rate", 0))


def peaks(path, ch):
    raw = subprocess.run(["ffmpeg", "-v", "error", "-i", path, "-f", "f32le", "-acodec", "pcm_f32le", "-"],
                         capture_output=True, check=True).stdout
    a = array("f")
    a.frombytes(raw[: len(raw) // 4 * 4])
    if sys.byteorder != "little":
        a.byteswap()
    n = len(a) // max(1, ch)
    out = bytearray(PEAKS)
    for k in range(PEAKS):
        lo, hi = k * n // PEAKS, max(k * n // PEAKS + 1, (k + 1) * n // PEAKS)
        m = 0.0
        for i in range(lo * ch, min(len(a), hi * ch)):
            v = abs(a[i])
            if v > m:
                m = v
        out[k] = min(255, round(m * 255))
    return base64.b64encode(bytes(out)).decode()


def main():
    lib_path = os.path.join(ROOT, "library.json")
    lib = json.load(open(lib_path, encoding="utf-8")) if os.path.exists(lib_path) else {"version": 1, "cats": [], "items": []}
    cats = lib.get("cats", [])
    old = {i["file"]: i for i in lib.get("items", [])}
    cat_ids = {c["id"] for c in cats}
    folder_cat = {}
    items, used = [], set()
    for dp, dns, fns in os.walk(ROOT):
        dns.sort()
        for fn in sorted(fns):
            if os.path.splitext(fn)[1].lower() not in EXT:
                continue
            full = os.path.join(dp, fn)
            rel = os.path.relpath(full, ROOT).replace(os.sep, "/")
            folder = rel.split("/")[0] if "/" in rel else ""
            it = dict(old.get(rel, {}))
            if "cat" not in it:
                if not folder:
                    it["cat"] = "other"
                else:
                    if folder not in folder_cat:
                        cid = slug(folder)
                        folder_cat[folder] = cid
                        if cid not in cat_ids:
                            cats.append({"id": cid, "name": folder, "group": ""})
                            cat_ids.add(cid)
                    it["cat"] = folder_cat[folder]
            if "id" not in it:
                base = slug(os.path.splitext(rel)[0].replace("/", "_"))
                cid, k = base, 1
                while cid in used:
                    k += 1
                    cid = f"{base}_{k}"
                it["id"] = cid
            used.add(it["id"])
            it.setdefault("name", re.sub(r"[_]+", " ", os.path.splitext(fn)[0]).strip())
            it["file"] = rel
            it["dur"], it["ch"], it["sr"] = probe(full)
            it["peaks"] = peaks(full, it["ch"])
            items.append(it)
    order = {c["id"]: n for n, c in enumerate(cats)}
    items.sort(key=lambda i: (order.get(i["cat"], 1e9), i["name"].lower()))
    lib["cats"], lib["items"] = cats, items
    with open(lib_path, "w", encoding="utf-8") as f:
        json.dump(lib, f, ensure_ascii=False, indent=1)
        f.write("\n")
    print(f"{len(items)} sounds, {len(cats)} categories")


if __name__ == "__main__":
    main()
