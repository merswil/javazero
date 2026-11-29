#!/usr/bin/env python3
"""Replace the sample output shown in an exercise's task with the verified real output.

Use only after reviewing the difference reported by build.py.
    python3 tools/sync_samples.py m10 08 15 18
"""
import json
import re
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
mod, ids = sys.argv[1], sys.argv[2:]
path = ROOT / "content" / "exercises" / f"{mod}.txt"
expected = json.loads((ROOT / "content" / "expected" / f"{mod}.json").read_text())
text = path.read_text(encoding="utf-8")
chunks = re.split(r"(?m)^(?=### [0-9a-z][0-9a-z-]*[ \t]*$)", text)
for i, chunk in enumerate(chunks):
    m = re.match(r"### (\S+)", chunk)
    if not m or m.group(1) not in ids:
        continue
    real = expected[m.group(1)]
    chunks[i] = re.sub(r"```text\n.*?\n```", lambda _: "```text\n" + real + "\n```", chunk, count=1, flags=re.S)
    print("synced", mod, m.group(1))
path.write_text("".join(chunks), encoding="utf-8")
