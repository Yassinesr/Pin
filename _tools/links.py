#!/usr/bin/env python3
"""ICM workspace link validator"""
import sys
from pathlib import Path

def check_links(root="."):
    root = Path(root)
    broken = []
    for md in root.rglob("*.md"):
        with open(md, encoding='utf-8') as f:
            for i, line in enumerate(f, 1):
                # Check markdown links [text](path)
                import re
                for match in re.finditer(r'\[([^\]]+)\]\(([^)]+)\)', line):
                    target = match.group(2)
                    if target.startswith(('http:', 'https:', '#')):
                        continue
                    link_path = (md.parent / target).resolve()
                    if not link_path.exists():
                        broken.append(f"{md}:{i} -> {target}")

    if broken:
        print("Broken links found:")
        for b in broken:
            print(f"  {b}")
        return 1
    print("All links valid")
    return 0

if __name__ == "__main__":
    sys.exit(check_links())
