"""Pinned local statistical source; never writes subtitle text to product outputs."""
import argparse
import hashlib
import importlib.metadata
import json
import pathlib
import re
import sys
import unicodedata

ROOT = pathlib.Path(__file__).resolve().parents[1]
SOURCE = "FradSer/OpenSubtitles-en-zh-cn-20m"
REVISION = "41f084d8b7e481d376ecfede6b4ab815272e62ac"
FILE = "OpenSubtitles-en-zh-cn-20m-v1.parquet"
EXPECTED_ROWS = 19628420
RAW = ROOT / "raw-corpora" / "opensubtitles-v2024"
MANIFEST = RAW / "source.json"
VERSIONS = {"huggingface_hub": "0.33.4", "pyarrow": "20.0.0", "jieba": "0.42.1", "regex": "2024.11.6"}

def digest(path):
    h = hashlib.sha256()
    with path.open("rb") as f:
        for block in iter(lambda: f.read(1024 * 1024), b""):
            h.update(block)
    return h.hexdigest()

def authorization(path):
    path = pathlib.Path(path).resolve()
    a = json.loads(path.read_text(encoding="utf-8-sig"))
    if a.get("source") != SOURCE or a.get("revision") != REVISION or a.get("analysisApproved") is not True:
        raise ValueError("Local statistical processing permission is not documented; see docs/19_CORPUS_SOURCE_REGISTER.md")
    if not all(isinstance(a.get(k), str) and a[k].strip() for k in ("reviewer", "basis", "evidenceFile", "evidenceSha256")):
        raise ValueError("Reviewer, rights basis and evidence file/hash required")
    evidence = (path.parent / a["evidenceFile"]).resolve()
    if not evidence.is_file() or digest(evidence) != a["evidenceSha256"].lower():
        raise ValueError("Rights evidence missing or checksum mismatch")
    return a

def dependencies():
    for name, expected in VERSIONS.items():
        if importlib.metadata.version(name) != expected:
            raise ValueError("Unpinned dependency: " + name)

def tokenizer_dictionary_sha(tokenizer):
    with tokenizer.get_dict_file() as dictionary:
        return hashlib.sha256(dictionary.read()).hexdigest()

def prepare(auth):
    authorization(auth)
    dependencies()
    from huggingface_hub import hf_hub_download
    import pyarrow.parquet as pq
    import jieba
    dictionary_hash = tokenizer_dictionary_sha(jieba.Tokenizer())
    RAW.mkdir(parents=True, exist_ok=True)
    for filename in (FILE, "README.md"):
        hf_hub_download(repo_id=SOURCE, repo_type="dataset", revision=REVISION, filename=filename, local_dir=RAW, token=False)
    path = RAW / FILE
    pqf = pq.ParquetFile(path)
    if "target" not in pqf.schema_arrow.names or pqf.metadata.num_rows != EXPECTED_ROWS:
        raise ValueError("Unexpected source schema or row count")
    data = {"source": SOURCE, "revision": REVISION, "file": FILE, "sha256": digest(path),
            "cardSha256": digest(RAW / "README.md"), "rows": EXPECTED_ROWS,
            "versions": VERSIONS, "python": sys.version.split()[0], "dictionarySha256": dictionary_hash,
            "authorizationSha256": digest(pathlib.Path(auth)), "purpose": "local_aggregate_analysis_only"}
    tmp = MANIFEST.with_suffix(".tmp")
    tmp.write_text(json.dumps(data, indent=2) + "\n", encoding="utf-8")
    tmp.replace(MANIFEST)
    print("Pinned local snapshot prepared:", path, file=sys.stderr)

def normalize(text, cut, han_pattern):
    if text is None:
        return {"spans": [], "nonHan": 0}
    if not isinstance(text, str):
        raise ValueError("Non-string target")
    text = unicodedata.normalize("NFC", text)
    spans, han_count = [], 0
    for part in re.split(r"[。！？!?…\r\n]+", text):
        runs = []
        for match in han_pattern.finditer(part):
            run = match.group()
            tokens = list(cut(run))
            if not tokens or any(not t for t in tokens) or "".join(tokens) != run:
                raise ValueError("Tokenizer failed lossless Han coverage")
            han_count += len(run)
            runs.append(tokens)
        if runs:
            spans.append(runs)
    return {"spans": spans, "nonHan": len(text) - han_count}

def stream(auth):
    authorization(auth)
    dependencies()
    import jieba
    import regex
    import pyarrow.parquet as pq
    m = json.loads(MANIFEST.read_text(encoding="utf-8"))
    path = RAW / FILE
    if (m.get("source"), m.get("revision"), m.get("file"), m.get("rows"), m.get("versions"), m.get("authorizationSha256")) != (SOURCE, REVISION, FILE, EXPECTED_ROWS, VERSIONS, digest(pathlib.Path(auth))):
        raise ValueError("Source manifest mismatch; prepare again")
    if digest(path) != m["sha256"] or digest(RAW / "README.md") != m["cardSha256"]:
        raise ValueError("Snapshot checksum mismatch")
    tokenizer = jieba.Tokenizer()
    tokenizer.initialize()
    dictionary_hash = tokenizer_dictionary_sha(tokenizer)
    if m.get('dictionarySha256') != dictionary_hash or m.get('python') != sys.version.split()[0]:
        raise ValueError('Tokenizer dictionary or interpreter changed; prepare again')
    print("Tokenizer dictionary SHA256: " + dictionary_hash, file=sys.stderr)
    han = regex.compile(r"[\p{Unified_Ideograph}〇]+")
    cut = lambda s: tokenizer.cut(s, HMM=False)
    count = 0
    sys.stdout.reconfigure(encoding="utf-8", newline="\n")
    pqf = pq.ParquetFile(path)
    for batch in pqf.iter_batches(batch_size=8192, columns=["target"]):
        for value in batch.column(0).to_pylist():
            print(json.dumps(normalize(value, cut, han), ensure_ascii=False, separators=(",", ":")))
            count += 1
        if count % (8192 * 100) == 0:
            print(f"Rows streamed: {count:,}", file=sys.stderr)
    if count != EXPECTED_ROWS:
        raise ValueError("Incomplete source stream")
    print("Complete:", count, file=sys.stderr)

if __name__ == "__main__":
    p = argparse.ArgumentParser()
    p.add_argument("action", choices=["prepare", "stream"])
    p.add_argument("--authorization", required=True)
    args = p.parse_args()
    {"prepare": prepare, "stream": stream}[args.action](args.authorization)
