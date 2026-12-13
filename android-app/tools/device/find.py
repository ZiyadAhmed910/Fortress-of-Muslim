"""Prints the centre of the first on-screen node whose text or description matches.

Usage: find.py ui.xml "Evening" [contains|regex]
Exact match first; with "contains", the first node whose text contains the words.
"""
import re
import sys
import xml.etree.ElementTree as ET

path, want = sys.argv[1], sys.argv[2]
mode = sys.argv[3] if len(sys.argv) > 3 else ""
contains = mode == "contains"
try:
    root = ET.parse(path).getroot()
except Exception:
    sys.exit(1)
nodes = []
for n in root.iter("node"):
    m = re.match(r"\[(\d+),(\d+)\]\[(\d+),(\d+)\]", n.get("bounds") or "")
    if not m:
        continue
    x1, y1, x2, y2 = map(int, m.groups())
    if x2 <= x1 or y2 <= y1:
        continue
    # A node can carry both: its text, and a description that names what it does.
    for label in (n.get("text") or "", n.get("content-desc") or ""):
        if label:
            nodes.append((label.strip(), (x1 + x2) // 2, (y1 + y2) // 2))
for label, x, y in nodes:
    if label == want:
        print(x, y)
        sys.exit(0)
if mode == "regex":
    for label, x, y in nodes:
        if re.search(want, label):
            print(x, y)
            sys.exit(0)
if contains:
    for label, x, y in nodes:
        if want.lower() in label.lower():
            print(x, y)
            sys.exit(0)
sys.exit(1)
