"""Convert the official MDBG CC-CEDICT gzip download to Pín's reading data."""

import gzip
import hashlib
import json
from pathlib import Path
import re
import sys
import unicodedata


HAN = re.compile(r"[\u3400-\u9fff\uf900-\ufaff\U00020000-\U000323af]{1,32}")
LINE = re.compile(r"^(\S+) (\S+) \[\[?([^\]]+)\]\]? /(.+)/$")
SYLLABLE = re.compile(r"([a-züê]+)([0-5])", re.IGNORECASE)
TONES = {"1": "\u0304", "2": "\u0301", "3": "\u030c", "4": "\u0300"}


def apply_tone(match):
    syllable, tone = match.groups()
    mark = TONES.get(tone)
    if not mark:
        return syllable
    lower = syllable.lower()
    preferred = next((lower.index(char) for char in "ae" if char in lower), -1)
    if preferred < 0 and "ou" in lower:
        preferred = lower.index("ou")
    if preferred < 0:
        preferred = max((i for i, char in enumerate(lower) if char in "iouüê"), default=0)
    return unicodedata.normalize("NFC", syllable[:preferred + 1] + mark + syllable[preferred + 1:])


def convert(source):
    entries = {}
    alias_candidates = {}
    release = ""
    with gzip.open(source, "rt", encoding="utf-8-sig") as lines:
        for line in lines:
            if line.startswith("#! date="):
                release = line.split("=", 1)[1].strip()
            match = LINE.match(line.rstrip())
            if not match:
                continue
            traditional, simplified, raw_pinyin, definitions = match.groups()
            if not HAN.fullmatch(simplified) or not HAN.fullmatch(traditional):
                continue
            senses = [sense.strip() for sense in definitions.split("/")
                      if sense.strip() and not sense.strip().startswith("CL:")]
            if not senses:
                continue
            primary = senses[0]
            gloss = "; ".join(senses[:2]) if len("; ".join(senses[:2])) < 110 else primary
            pinyin = SYLLABLE.sub(apply_tone, raw_pinyin.replace("u:", "ü").replace("U:", "Ü"))
            lower = primary.lower()
            # Prefer substantive common senses over cross-references and surname-only entries.
            score = (lower.startswith(("variant of", "old variant of", "archaic variant of", "surname ")),
                     raw_pinyin[:1].isupper())
            if simplified not in entries or score < entries[simplified][0]:
                entries[simplified] = (score, pinyin, gloss)
            if traditional != simplified:
                alias_candidates.setdefault(traditional, set()).add(simplified)
    aliases = [[trad, next(iter(forms))] for trad, forms in sorted(alias_candidates.items())
               if len(forms) == 1 and trad not in entries]
    rows = [[word, data[1], data[2]] for word, data in sorted(entries.items())]
    return {"sourceRelease": release, "sourceSha256": hashlib.sha256(source.read_bytes()).hexdigest(),
            "words": rows, "aliases": aliases}


if __name__ == "__main__":
    source, target = map(Path, sys.argv[1:])
    data = convert(source)
    target.parent.mkdir(parents=True, exist_ok=True)
    target.write_text(json.dumps(data, ensure_ascii=False, separators=(",", ":")) + "\n", encoding="utf-8")
    print(f"{len(data['words']):,} entries and {len(data['aliases']):,} traditional aliases")
