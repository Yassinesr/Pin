"""Fixture-only lexical coverage kernel. No source text acquisition or tokenizer."""
from collections import Counter, defaultdict
from dataclasses import dataclass
from hashlib import sha256
from math import ceil
import json

TARGETS = (80, 90, 95, 98, 99)


@dataclass(frozen=True)
class Document:
    id: str
    family: str
    stratum: str
    tokens: tuple[str | None, ...]


def split(docs, seed="pin-v1"):
    """Group by family, stratify; refuse duplicate token sequences and mixed strata."""
    groups, seen_ids, seen_tokens = defaultdict(list), set(), set()
    for d in docs:
        if not all(isinstance(v, str) and v.strip() for v in (d.id, d.family, d.stratum)):
            raise ValueError("Missing document metadata")
        if not d.tokens or any(t is not None and (not isinstance(t, str) or not t.strip()) for t in d.tokens):
            raise ValueError("Invalid tokens; use None for unresolved tokens")
        if d.id in seen_ids or d.tokens in seen_tokens:
            raise ValueError("Duplicate document or token sequence; deduplicate upstream")
        seen_ids.add(d.id)
        seen_tokens.add(d.tokens)
        groups[d.family].append(d)
    strata = defaultdict(list)
    for family, members in groups.items():
        labels = {d.stratum for d in members}
        if len(labels) != 1:
            raise ValueError("Family spans strata; reconcile upstream")
        strata[next(iter(labels))].append(family)
    dev, hold = [], []
    for label, families in sorted(strata.items()):
        if len(families) < 2:
            raise ValueError(f"Insufficient independent families in {label}")
        ranked = sorted(families, key=lambda f: (sha256(json.dumps([seed, label, f], ensure_ascii=False).encode()).hexdigest(), f))
        n = min(len(ranked)-1, ceil(len(ranked)/5))
        for i, f in enumerate(ranked):
            (hold if i < n else dev).extend(groups[f])
    if not dev or not hold:
        raise ValueError("Both partitions required")
    return tuple(sorted(dev, key=lambda d: d.id)), tuple(sorted(hold, key=lambda d: d.id))


def counts(docs):
    tokens, dispersion, total = Counter(), Counter(), 0
    for d in docs:
        eligible = [t for t in d.tokens if t is not None]
        tokens.update(eligible)
        dispersion.update(set(eligible))
        total += len(d.tokens)
    return tokens, dispersion, total


def curve(order, frequencies, total):
    if total <= 0:
        raise ValueError("Empty partition")
    covered = 0
    rows = [{"k": 0, "covered": 0, "total": total}]
    for k, word in enumerate(order, 1):
        covered += frequencies.get(word, 0)
        rows.append({"k": k, "covered": covered, "total": total})
    return rows


def analyze(dev, hold):
    """Freeze order on development only; every unknown token remains in denominator."""
    dev, hold = tuple(dev), tuple(hold)
    if {d.family for d in dev} & {d.family for d in hold} or {d.id for d in dev} & {d.id for d in hold} or {d.tokens for d in dev} & {d.tokens for d in hold}:
        raise ValueError("Partition leakage")
    f, df, n = counts(dev)
    h, _, hn = counts(hold)
    order = sorted(f, key=lambda w: (-f[w], w))
    train = curve(order, f, n)
    held = curve(order, h, hn)
    minima = {str(t): next((r["k"] for r in train if 100*r["covered"] >= t*n), None) for t in TARGETS}
    return {"ranked": [{"lexeme": w, "count": f[w], "documents": df[w]} for w in order],
            "development_curve": train, "heldout_curve": held, "development_minimum": minima,
            "development_unresolved": n-sum(f.values()), "heldout_unresolved": hn-sum(h.values()),
            "heldout_oov": sum(v for w, v in h.items() if w not in f)}


def fixture_report():
    docs = (Document("a", "f1", "fixture", ("甲", "甲", "乙", None)),
            Document("b", "f2", "fixture", ("乙", "甲", "丙")),
            Document("c", "f3", "fixture", ("甲", "丁", None)),
            Document("d", "f4", "fixture", ("乙", "丁")),
            Document("e", "f5", "fixture", ("丙", "丙", "戊")))
    dev, hold = split(docs)
    return {"status": "synthetic_fixture_only", "production_coverage": None,
            "development_ids": [d.id for d in dev], "heldout_ids": [d.id for d in hold],
            "fixture": analyze(dev, hold)}


if __name__ == "__main__":
    # No external input mode until rights, normalization and tokenizer gates exist.
    import sys
    if len(sys.argv) != 1:
        raise SystemExit("Fixture-only: external corpus processing is disabled")
    print(json.dumps(fixture_report(), ensure_ascii=False, indent=2, sort_keys=True))
