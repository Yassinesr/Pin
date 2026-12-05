"""Local research-only Mandarin character and segmented-word census.

No raw subtitles or ranked results are shipped with Pīn. Results can include rare names and segmentation artifacts. Input must be a local
Parquet snapshot the operator is permitted to analyze. No network access.
"""
from collections import Counter
from pathlib import Path
import argparse, csv, hashlib, json, re, sqlite3, tempfile, unicodedata
from importlib.metadata import version

HAN_RANGES=((0x3400,0x4DBF),(0x4E00,0x9FFF),(0xF900,0xFAFF),(0x20000,0x2A6DF),(0x2A700,0x2B73F),(0x2B740,0x2B81F),(0x2B820,0x2CEAF),(0x2CEB0,0x2EBEF),(0x2EBF0,0x2EE5F),(0x2F800,0x2FA1F),(0x30000,0x3134F),(0x31350,0x323AF))
def han(c):
    n=ord(c)
    return 0x4E00<=n<=0x9FFF or (n>=0x3400 and any(a<=n<=b for a,b in HAN_RANGES))
def normalize(s):
    return " ".join(unicodedata.normalize("NFC",s).split())
def runs(s):
    out=[]
    current=[]
    for c in s:
        if han(c):
            current.append(c)
        elif current:
            out.append("".join(current)); current=[]
    if current: out.append("".join(current))
    return out
def fragments(s):
    return [p.strip() for p in re.split(r"[。！？!?；;]+",s) if any(han(c) for c in p)]
def mixed(s):
    return any(not han(c) and unicodedata.category(c)[0] in ("L","N") for c in s)
def order(counter):
    return sorted(counter,key=lambda x:(-counter[x],x))
def ratio(n,d):
    return n/d if d else None
def census(rows, tokenize, k=3000, fragment_sink=None):
    """rows yields (normalized unique Chinese row, original multiplicity).
    Counts both observed occurrences and normalized exact-row-adjusted counts.
    Never call an exact-row adjustment a film-level holdout.
    """
    cf,cu,wf,wu,df=Counter(),Counter(),Counter(),Counter(),Counter()
    row_hist_raw,row_hist_unique,frag_hist_raw,frag_hist_unique=Counter(),Counter(),Counter(),Counter()
    raw_rows=unique_rows=raw_fragments=unique_row_fragments=0
    pure_rows=Counter(); pure_fragments=Counter()
    # Store compact sets of chars per row in second pass via caller's SQLite spool.
    for s,n in rows():
        if not isinstance(s,str) or not isinstance(n,int) or n<1: raise ValueError("Invalid row")
        c=Counter(c for c in s if han(c))
        if not c: continue
        raw_rows+=n; unique_rows+=1
        cf.update({x:v*n for x,v in c.items()});cu.update(c)
        words=[]
        for run in runs(s):
            tokens=list(tokenize(run))
            if not tokens or any(not t or not all(map(han,t)) for t in tokens) or "".join(tokens)!=run:
                raise ValueError("Tokenizer did not conserve Han characters")
            words.extend(tokens)
        w=Counter(words);wf.update({x:v*n for x,v in w.items()});wu.update(w);df.update(w.keys())
    if not cf: raise ValueError("No Han-containing rows")
    rank=order(cf);top=rank[:k];ranks={c:i+1 for i,c in enumerate(rank)}
    adjusted=order(cu);adjusted_ranks={c:i+1 for i,c in enumerate(adjusted)}
    top_set=set(top)
    word_rank=order(wf)
    word_ranks={w:i+1 for i,w in enumerate(word_rank)}
    adjusted_word_rank={w:i+1 for i,w in enumerate(order(wu))}
    eligible=[w for w in word_rank if all(c in top_set for c in w)]
    for s,n in rows():
        chars=[c for c in s if han(c)]
        if not chars: continue
        need=max(ranks[c] for c in chars)
        row_hist_raw[need]+=n;row_hist_unique[need]+=1
        if not mixed(s): pure_rows[need]+=n
        for f in fragments(s):
            fneed=max(ranks[c] for c in f if han(c))
            raw_fragments+=n;unique_row_fragments+=1
            frag_hist_raw[fneed]+=n;frag_hist_unique[fneed]+=1
            if not mixed(f): pure_fragments[fneed]+=n
            if fragment_sink is not None: fragment_sink(f,fneed)
    def covered(h,k):return sum(v for i,v in h.items() if i<=k)
    nchar=sum(cf.values());nword=sum(wf.values())
    curve=[]
    for x in sorted(set([min(k,len(rank))]+[i for i in [100,250,500,1000,1500,2000,2500,3000] if i<=k and i<=len(rank)])):
        selected=set(rank[:x]); e=[w for w in word_rank if all(c in selected for c in w)]
        curve.append(dict(characters=x,han_token_coverage=ratio(sum(cf[c] for c in selected),nchar),adjusted_han_token_coverage=ratio(sum(cu[c] for c in selected),sum(cu.values())),word_types=len(e),word_token_coverage=ratio(sum(wf[w] for w in e),nword),adjusted_word_token_coverage=ratio(sum(wu[w] for w in e),sum(wu.values())),han_covered_rows=covered(row_hist_raw,x),row_coverage=ratio(covered(row_hist_raw,x),raw_rows),covered_unique_rows=covered(row_hist_unique,x),unique_row_coverage=ratio(covered(row_hist_unique,x),unique_rows),han_only_covered_rows=covered(pure_rows,x),covered_fragments=covered(frag_hist_raw,x),fragment_coverage=ratio(covered(frag_hist_raw,x),raw_fragments),covered_unique_row_fragments=covered(frag_hist_unique,x),han_only_covered_fragments=covered(pure_fragments,x)))
    return dict(summary=dict(status="research_descriptive_not_release_approved",target_characters=k,observed_characters=len(rank),selected_characters=len(top),raw_han_rows=raw_rows,unique_normalized_han_rows=unique_rows,raw_han_tokens=nchar,adjusted_han_tokens=sum(cu.values()),raw_segmented_han_word_tokens=nword,adjusted_segmented_han_word_tokens=sum(wu.values()),observed_segmented_word_types=len(wf),raw_fragments=raw_fragments,unique_row_fragments=unique_row_fragments,eligible_observed_word_types=len(eligible),eligible_word_frequency_bands=[dict(min_raw_count=n,min_unique_rows=m,types=sum(wf[w]>=n and df[w]>=m for w in eligible),word_token_coverage=ratio(sum(wf[w] for w in eligible if wf[w]>=n and df[w]>=m),nword)) for n,m in [(1,1),(5,3),(10,5),(100,20),(1000,100)]],top_character_overlap_raw_adjusted=len(top_set&set(adjusted[:k])),scope="Han runs only; mixed letters/digits not counted as Han word tokens; row/fragment coverage ignores non-Han unless explicitly Han-only. Fragments are punctuation-split within rows, not verified complete sentences. Exact normalized Chinese row dedup, no work IDs or independent holdout.",curve=curve),characters=[dict(rank=i+1,hanzi=c,raw_count=cf[c],unique_row_count=cu[c],unique_row_rank=adjusted_ranks[c]) for i,c in enumerate(top)],words=[dict(rank_within_inventory=i+1,overall_rank=word_ranks[w],word=w,raw_count=wf[w],unique_row_count=wu[w],unique_row_dispersion=df[w],overall_unique_row_rank=adjusted_word_rank[w],characters=len(w)) for i,w in enumerate(eligible)],all_word_counts=wf)
def write_csv(path,rows,fields=None):
    with path.open("w",encoding="utf-8-sig",newline="") as f:
        cols=fields or (list(rows[0]) if rows else [])
        w=csv.DictWriter(f,fieldnames=cols);w.writeheader();w.writerows(rows)
def main():
    p=argparse.ArgumentParser(description=__doc__)
    p.add_argument("parquet",type=Path);p.add_argument("--out",type=Path,default=Path("build/corpus-research"))
    p.add_argument("--characters",type=int,default=3000)
    p.add_argument("--max-rows",type=int,default=None,help="optional prefix smoke test, not representative")
    p.add_argument("--local-research-authorized",action="store_true",help="confirm permission for this local analysis; not release clearance")
    a=p.parse_args()
    if not a.local_research_authorized:p.error("Confirm you are authorized to perform local research on this file")
    if a.characters<1 or (a.max_rows is not None and a.max_rows<1):p.error("Positive limits required")
    import pyarrow.parquet as pq
    import jieba
    tokenizer=jieba.Tokenizer();tokenizer.initialize()
    file=pq.ParquetFile(a.parquet)
    if "target" not in file.schema_arrow.names:p.error("Expected target column")
    a.out.mkdir(parents=True,exist_ok=True)
    digest=hashlib.sha256()
    with a.parquet.open("rb") as f:
        for chunk in iter(lambda:f.read(1024*1024),b""):digest.update(chunk)
    scanned=excluded=0
    # Disk-backed exact-row dedup; private temporary data removed at exit.
    with tempfile.TemporaryDirectory(prefix="pin-census-") as tmp:
        with sqlite3.connect(Path(tmp)/"rows.sqlite") as db:
            db.execute("CREATE TABLE rows (text TEXT PRIMARY KEY, n INTEGER NOT NULL) WITHOUT ROWID")
            for batch in file.iter_batches(batch_size=32768,columns=["target"]):
                counts=Counter()
                for s in batch.column(0).to_pylist():
                    if a.max_rows is not None and scanned>=a.max_rows:break
                    scanned+=1
                    if not isinstance(s,str) or not any(map(han,s)):excluded+=1;continue
                    counts[normalize(s)]+=1
                db.executemany("INSERT INTO rows VALUES(?,?) ON CONFLICT(text) DO UPDATE SET n=n+excluded.n",counts.items());db.commit()
                if scanned%327680==0:print(f"Scanned {scanned:,} rows",flush=True)
                if a.max_rows is not None and scanned>=a.max_rows:break
            def rows():return db.execute("SELECT text,n FROM rows ORDER BY text")
            db.execute('CREATE TABLE fragments (text TEXT PRIMARY KEY, need INTEGER NOT NULL) WITHOUT ROWID')
            pending={}
            def flush_fragments():
                db.executemany('INSERT OR IGNORE INTO fragments VALUES (?,?)',pending.items())
                pending.clear()
            def fragment_sink(text,need):
                pending[text]=need
                if len(pending)>=32768:flush_fragments()
            result=census(rows,lambda s:tokenizer.cut(s,HMM=False),a.characters,fragment_sink)
            flush_fragments()
            distinct_hist=dict(db.execute('SELECT need,COUNT(*) FROM fragments GROUP BY need'))
            result['summary']['distinct_normalized_fragments']=sum(distinct_hist.values())
            for row in result['summary']['curve']:
                row['covered_distinct_fragments']=sum(n for rank,n in distinct_hist.items() if rank<=row['characters'])
                row['distinct_fragment_coverage']=ratio(row['covered_distinct_fragments'],sum(distinct_hist.values()))
    summary=result["summary"]
    summary.update(source_file=a.parquet.name,source_sha256=digest.hexdigest(),dataset_rows=file.metadata.num_rows,scanned_rows=scanned,excluded_no_han_rows=excluded,complete_file_scan=scanned==file.metadata.num_rows,tokenizer="jieba default dictionary HMM=False; research segmentation, not gold annotation",jieba_version=version("jieba"),pyarrow_version=version("pyarrow"),unicode_version=unicodedata.unidata_version,release_eligible=False)
    write_csv(a.out/"characters_ranked.csv",result["characters"])
    write_csv(a.out/"words_ranked.csv",result["words"],["rank_within_inventory","overall_rank","word","raw_count","unique_row_count","unique_row_dispersion","overall_unique_row_rank","characters"])
    write_csv(a.out/"coverage_curve.csv",summary["curve"])
    # Existing starter inventory comparison; exact segmented word surface, not sense frequency.
    starter=Path(__file__).resolve().parents[1]/"content/starter_candidates.tsv"
    counts=result["all_word_counts"];overall={w:i+1 for i,w in enumerate(order(counts))}
    with starter.open(encoding="utf-8",newline="") as f:
        candidates=list(csv.DictReader(f,delimiter="\t"))
    within={w["word"]:w["rank_within_inventory"] for w in result["words"]}
    comparison=[dict(word=x["word"],raw_count=counts.get(x["word"],0),overall_rank=overall.get(x["word"]),inventory_rank=within.get(x["word"])) for x in candidates]
    write_csv(a.out/"starter_comparison.csv",sorted(comparison,key=lambda x:(-x["raw_count"],x["word"])))
    (a.out/"summary.json").write_text(json.dumps(summary,ensure_ascii=False,indent=2)+"\n",encoding="utf-8")
    print(json.dumps(summary,ensure_ascii=False,indent=2))
if __name__=="__main__":main()
