#!/usr/bin/env python3
"""Puts a new version stamp on every script, style and data link, so browsers load the changed files.

Run it before each commit that changes code, styles or data:

    python3 tools/bump.py            # stamp from the current time, MMDDHHMM
    python3 tools/bump.py 12271630   # stamp given by hand
"""
import os, re, sys, time

ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), "..")
LINKS = ["index.html", "editor/index.html", "editor/js/boot.js", "editor/js/config.js", "bonegyre/index.html"]
CONSTS = ["bonegyre/index.html", "bonegyre/bgfx.js"]

stamp = sys.argv[1] if len(sys.argv) > 1 else time.strftime("%m%d%H%M")
if not stamp.isdigit():
    sys.exit("The stamp must be digits only")
total = 0
for path, pat, rep in [(p, r"\?v=\d+", "?v=" + stamp) for p in LINKS] + [(p, r'\bV="\d+"', 'V="%s"' % stamp) for p in CONSTS]:
    full = os.path.join(ROOT, path)
    with open(full, encoding="utf-8", newline="") as f:
        text = f.read()
    text, n = re.subn(pat, rep, text)
    if not n:
        sys.exit("No stamp found in " + path + ": the pattern changed, fix this script")
    with open(full, "w", encoding="utf-8", newline="") as f:
        f.write(text)
    total += n
    print(path, n)
print("stamp", stamp, "· links", total)
