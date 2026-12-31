#!/usr/bin/env python3
"""First-pass audit of the FileSure filings JSON.

Usage: python3 audit_json.py filings.json

Prints structure, field coverage, duplicates, suspicious numbers,
date-like values and very long strings, so hidden data problems are
found from evidence before any page is built. Read-only.
"""
import json
import sys
from collections import Counter

def walk(node, path="$", out=None):
    out = out if out is not None else []
    if isinstance(node, dict):
        for k, v in node.items():
            walk(v, f"{path}.{k}", out)
    elif isinstance(node, list):
        for i, v in enumerate(node):
            walk(v, f"{path}[{i}]", out)
    else:
        out.append((path, node))
    return out

def main():
    if len(sys.argv) != 2:
        sys.exit(__doc__)
    with open(sys.argv[1], encoding="utf-8") as f:
        data = json.load(f)

    print("Top level type:", type(data).__name__)
    if isinstance(data, dict):
        print("Top level keys:", list(data.keys()))
        for k, v in data.items():
            print(f"  {k}: {type(v).__name__}" + (f" len={len(v)}" if hasattr(v, '__len__') else f" = {v!r}"))
    elif isinstance(data, list):
        print("Records:", len(data))
        keys = Counter()
        for rec in data:
            if isinstance(rec, dict):
                keys.update(rec.keys())
        print("Record keys (count present):")
        for k, c in keys.most_common():
            print(f"  {k}: {c}/{len(data)}")

    leaves = walk(data)
    print("\nLeaf values:", len(leaves))
    print("Nulls:", sum(1 for _, v in leaves if v is None))
    print("Empty strings:", sum(1 for _, v in leaves if v == ""))

    numbers = [(p, v) for p, v in leaves if isinstance(v, (int, float)) and not isinstance(v, bool)]
    print("\nNumbers:", len(numbers))
    for p, v in numbers:
        if v <= 0:
            print(f"  ZERO/NEGATIVE {p} = {v}")

    strings = [(p, v) for p, v in leaves if isinstance(v, str)]
    print("\nVery long strings (>120 chars):")
    for p, v in strings:
        if len(v) > 120:
            print(f"  {p}: {len(v)} chars: {v[:80]!r}...")

    # Duplicate records (exact JSON match)
    if isinstance(data, list):
        seen = Counter(json.dumps(r, sort_keys=True, default=str) for r in data)
        dups = [s for s, c in seen.items() if c > 1]
        print("\nExact duplicate records:", len(dups))

    # Numeric-looking strings (possible unit/format traps)
    print("\nNumeric-looking strings:")
    for p, v in strings:
        cleaned = v.replace(",", "").replace("₹", "").strip()
        try:
            float(cleaned)
            print(f"  {p} = {v!r}")
        except ValueError:
            pass

if __name__ == "__main__":
    main()
