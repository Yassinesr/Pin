"""Aggregate-only corpus analysis. No subtitle text is exported.
Local Parquet input only; no automatic acquisition. Python 3.11+.
"""
import argparse
from collections import Counter
import csv
import hashlib
import importlib.metadata
import json
from pathlib import Path
import re
import unicodedata

SIZES = (2, 10, 25, 50, 100, 250, 500, 750, 1000, 1500, 2000, 2500, 3000)
THRESHOLDS = (800, 900, 950, 980, 990, 995)
HAN = re.compile(r"[\u3400-\u4dbf\u4e00-\u9fff\U00020000-\U000323af]+")
def runs(text):
    return HAN.findall(unicodedata.normalize("NFC", text))
def rank(counter):
    return sorted(counter, key=lambda w: (-counter[w], w))
def digest(path):
    with open(path, "rb") as f:
        return hashlib.file_digest(f, "sha256").hexdigest()
def analyze(rows, tokenize):
    """One streaming pass; retain counts, not rows. Exact rank requirements via max codepoint-rank equivalent sets."""
    chars, words, row_df, lengths = Counter(), Counter(), Counter(), Counter()
    # Store per-row distinct character sets as aggregate signatures, not ordered dialogue.
    # For large corpora use the two-pass CLI below instead of retaining signatures.
    signatures = Counter()
    records = excluded = 0
    for row in rows:
        records += 1
        pieces = runs(row) if isinstance(row, str) else []
        if not pieces:
            excluded += 1
            continue
        seq = "".join(pieces)
        chars.update(seq)
        signatures[frozenset(seq)] += 1
        lengths[len(seq)] += 1
        seen = set()
        for piece in pieces:
            ts = list(tokenize(piece))
            if not ts or "".join(ts) != piece or any(not t or not HAN.fullmatch(t) for t in ts):
                raise ValueError("Tokenizer must preserve every Han character")
            words.update(ts)
            seen.update(ts)
        row_df.update(seen)
    return summarize(chars, words, row_df, lengths, records, excluded, signatures.items())

def summarize(chars, words, df, lengths, records, excluded, signatures):
    order = rank(chars)
    positions = {c:i+1 for i,c in enumerate(order)}
    word_order = rank(words)
    req = {w:max(positions[c] for c in w) for w in words}
    char_total, word_total = sum(chars.values()), sum(words.values())
    row_required = Counter()
    for cs, n in signatures:
        row_required[max((positions[c] for c in cs), default=0)] += n
    sizes = sorted(set(min(k,len(order)) for k in SIZES))
    coverage = []
    for k in sizes:
        eligible = [w for w in word_order if req[w]<=k]
        coverage.append(dict(k=k, han_covered=sum(chars[c] for c in order[:k]),
            han_total=char_total, eligible_word_types=len(eligible),
            word_tokens_covered=sum(words[w] for w in eligible), word_tokens_total=word_total,
            fully_han_covered_records=sum(n for r,n in row_required.items() if r<=k),
            han_bearing_records=records-excluded, total_input_records=records))
    minima = {}
    cumulative = 0
    for i,c in enumerate(order,1):
        cumulative += chars[c]
        for t in THRESHOLDS:
            if t not in minima and 1000*cumulative>=t*char_total:
                minima[t]=i
    return dict(records=records, excluded_no_han=excluded, characters=[
        dict(character=c, rank=i+1, count=chars[c]) for i,c in enumerate(order)],
        words=[dict(word=w, rank=i+1,count=words[w],row_count=df[w],required_character_rank=req[w]) for i,w in enumerate(word_order)],
        coverage=coverage, character_minimum={str(t/10):minima.get(t) for t in THRESHOLDS},
        han_length_histogram=dict(sorted(lengths.items())))

def parquet_rows(paths):
    import pyarrow.parquet as pq
    for path in paths:
        pf = pq.ParquetFile(path)
        if "target" not in pf.schema_arrow.names:
            raise ValueError("Missing target column")
        for batch in pf.iter_batches(batch_size=16384, columns=["target"]):
            yield from batch.column(0).to_pylist()

def manifest_rows(manifest):
    """Row count the manifest promises, as expected_rows or rows (the field subtitle_source.py prepare writes)."""
    found=[manifest[k] for k in ("expected_rows","rows") if manifest.get(k) is not None]
    if not found or any(isinstance(v,bool) or not isinstance(v,int) or v<=0 for v in found):
        raise ValueError("Missing manifest field: expected_rows or rows, a positive integer")
    if len(set(found))>1:
        raise ValueError("Conflicting row counts: expected_rows and rows differ")
    return found[0]

def publication_approved(manifest):
    return manifest.get("aggregate_publication_approved") is True

def gate(manifest, paths):
    """Local-analysis gate (D39). Outputs stay in build/corpus/ (D38), so documented analysis approval is
    required and publication approval is not; the latter is recorded in the outputs for any later
    publication or export step to check, and this script never publishes."""
    if manifest.get("source") != "FradSer/OpenSubtitles-en-zh-cn-20m":
        raise ValueError("Unexpected source")
    if manifest.get("analysis_approved") is not True:
        raise ValueError("Document analysis permission first")
    for k in ("revision","reviewer","review_date","permission_evidence_sha256","tokenizer_dictionary_sha256"):
        if not isinstance(manifest.get(k),str) or not manifest[k].strip():
            raise ValueError("Missing manifest field: "+k)
    for k in ("permission_evidence_sha256","tokenizer_dictionary_sha256"):
        if not re.fullmatch(r"[0-9a-f]{64}",manifest[k]):
            raise ValueError("Invalid digest: "+k)
    manifest_rows(manifest)
    expected=manifest.get("files",{})
    if len({p.name for p in paths})!=len(paths) or set(expected)!=set(p.name for p in paths):
        raise ValueError("Exact shard inventory required")
    for p in paths:
        if digest(p)!=expected[p.name]:
            raise ValueError("Shard hash mismatch: "+p.name)

def main():
    ap=argparse.ArgumentParser()
    ap.add_argument("--manifest",type=Path,required=True)
    ap.add_argument("--dictionary",type=Path,required=True)
    ap.add_argument("--out",type=Path,required=True)
    ap.add_argument("parquet",type=Path,nargs="+")
    args=ap.parse_args()
    # Fail before hours of counting, not after; mkdir below still refuses a folder created mid-run.
    if args.out.exists():
        ap.error(f"--out {args.out} already exists; choose a new folder")
    manifest=json.loads(args.manifest.read_text(encoding="utf-8"))
    paths=sorted(args.parquet)
    gate(manifest,paths)
    if digest(args.dictionary)!=manifest["tokenizer_dictionary_sha256"]:
        raise ValueError("Dictionary hash mismatch")
    import jieba
    tokenizer=jieba.Tokenizer(str(args.dictionary))
    tokenizer.initialize()
    def cut(s): return tokenizer.cut(s,HMM=False)
    chars,words,df,lengths=Counter(),Counter(),Counter(),Counter()
    records=excluded=0
    for row in parquet_rows(paths):
        records+=1
        pieces=runs(row) if isinstance(row,str) else []
        if not pieces:
            excluded+=1
            continue
        seen=set()
        length=0
        for piece in pieces:
            chars.update(piece)
            length+=len(piece)
            ts=list(cut(piece))
            if not ts or "".join(ts)!=piece or any(not t or not HAN.fullmatch(t) for t in ts):
                raise ValueError("Tokenizer lost Han characters")
            words.update(ts)
            seen.update(ts)
        lengths[length]+=1
        df.update(seen)
        if records%1000000==0: print("Counted records:",records,flush=True)
    if records!=manifest_rows(manifest):
        raise ValueError(f"Input row count mismatch: counted {records}, manifest says {manifest_rows(manifest)}")
    if not chars: raise ValueError("No Han data")
    # Second pass: compute exact row coverage without retaining any source text.
    pos={c:i+1 for i,c in enumerate(rank(chars))}
    required=Counter()
    for row in parquet_rows(paths):
        pieces=runs(row) if isinstance(row,str) else []
        if pieces: required[max(pos[c] for p in pieces for c in p)]+=1
    if sum(required.values())!=records-excluded: raise ValueError("Second pass mismatch")
    # Detect changed shards between passes.
    gate(manifest,paths)
    # summarize accepts sets; row maxima can be represented by the character at that rank.
    ordered=rank(chars)
    report=summarize(chars,words,df,lengths,records,excluded,
        ((frozenset([ordered[k-1]]),n) for k,n in required.items()))
    args.out.mkdir(parents=True,exist_ok=False)
    def dump(name,obj):
        (args.out/name).write_text(json.dumps(obj,ensure_ascii=False,indent=2)+"\n",encoding="utf-8")
    def table(name,rows):
        if not rows: return
        with (args.out/name).open("w",encoding="utf-8-sig",newline="") as f:
            writer=csv.DictWriter(f,fieldnames=list(rows[0]));writer.writeheader();writer.writerows(rows)
    table("characters_ranked.csv",report["characters"])
    table("words_ranked.csv",report["words"])
    table("coverage.csv",report["coverage"])
    top=report["characters"][:3000]
    eligible=[w for w in report["words"] if w["required_character_rank"]<=len(top)]
    dump("characters_top_3000.json",top)
    dump("words_within_3000.json",eligible)
    dump("character_word_graph.json",{"status":"unreviewed_surface_candidates","characters":[c["character"] for c in top],
        "words":[{"word":w["word"],"characters":list(w["word"])} for w in eligible]})
    dump("corpus_manifest.json",{"status":"measured_local_snapshot_not_release_approved",
        "publication_approved":publication_approved(manifest),"source":manifest["source"],
        "revision":manifest["revision"],"input_files":manifest["files"],"dictionary_sha256":manifest["tokenizer_dictionary_sha256"],
        "jieba":importlib.metadata.version("jieba"),"pyarrow":importlib.metadata.version("pyarrow"),"unicode":unicodedata.unidata_version,
        "records":records,"excluded_no_han":excluded,"character_minimum":report["character_minimum"],
        "han_length_histogram":report["han_length_histogram"],"coverage":report["coverage"],
        "limitations":["Han-only coverage; other scripts/numbers excluded","Row counts not complete sentence counts","No work identifiers or independent holdout","Repeated records retained; row dispersion not work dispersion","Segmented surfaces not reviewed senses","No comprehension estimate"]})
    print("Aggregate report written:",args.out)

if __name__=="__main__":
    main()
