import hashlib
import importlib.util
import json
from pathlib import Path
import subprocess
import sys
import tempfile
import unittest
from pipelines.corpus_intelligence import analyze, rank, runs, gate, manifest_rows
SOURCE="FradSer/OpenSubtitles-en-zh-cn-20m"
def sha(path): return hashlib.sha256(Path(path).read_bytes()).hexdigest()
def local_manifest(shard, **changes):
    """A manifest as D38 allows it: analysis approved, publication not approved."""
    m=dict(source=SOURCE,revision="41f084d8b7e481d376ecfede6b4ab815272e62ac",expected_rows=3,
        files={shard.name:sha(shard)},permission_evidence_sha256="a"*64,tokenizer_dictionary_sha256="b"*64,
        review_date="2026-12-07",reviewer="owner",analysis_approved=True,aggregate_publication_approved=False)
    m.update(changes)
    return {k:v for k,v in m.items() if v is not None}
class CorpusTests(unittest.TestCase):
    def test_counts(self):
        r=analyze(["我爱你。","我爱你","我爱茶","hello",None],list)
        self.assertEqual(r["records"],5)
        self.assertEqual(r["excluded_no_han"],2)
        self.assertEqual(r["characters"][0]["count"],3)
        self.assertEqual(r["coverage"][-1]["han_total"],9)
        self.assertEqual(r["coverage"][-1]["fully_han_covered_records"],3)
        self.assertEqual(r["coverage"][-1]["word_tokens_total"],9)
    def test_words_not_characters(self):
        r=analyze(["学校学生","学校"],lambda s:[s[i:i+2] for i in range(0,len(s),2)])
        self.assertEqual(r["words"][0]["word"],"学校")
        self.assertEqual(r["words"][0]["count"],2)
        self.assertEqual(r["words"][0]["row_count"],2)
        self.assertEqual(r["coverage"][-1]["eligible_word_types"],2)
    def test_no_join_across_punctuation(self):
        self.assertEqual(runs("我 ABC 你， 好"),["我","你","好"])
    def test_rank_tie(self):
        self.assertEqual(rank({"乙":1,"甲":1}),sorted(["乙","甲"]))
    def test_token_loss_rejected(self):
        with self.assertRaises(ValueError): analyze(["学校"],lambda s:["学"])
    def test_permission_gate(self):
        with self.assertRaises(ValueError): gate({"source":"FradSer/OpenSubtitles-en-zh-cn-20m"},[])
    def test_gate_runs_on_analysis_approval_alone(self):
        # D39: local analysis needs analysis approval; publication approval is recorded, not required.
        with tempfile.TemporaryDirectory() as d:
            shard=Path(d,"shard.parquet");shard.write_bytes(b"x")
            gate(local_manifest(shard),[shard])
            gate(local_manifest(shard,aggregate_publication_approved=None),[shard])
            for value in (None,False,"true",1):
                with self.assertRaises(ValueError): gate(local_manifest(shard,analysis_approved=value),[shard])
    def test_gate_keeps_review_and_integrity_checks(self):
        with tempfile.TemporaryDirectory() as d:
            shard=Path(d,"shard.parquet");shard.write_bytes(b"x")
            for change in (dict(reviewer=" "),dict(review_date=None),dict(permission_evidence_sha256="A"*64),
                           dict(tokenizer_dictionary_sha256="b"*63),dict(source="other"),dict(files={shard.name:"0"*64}),
                           dict(expected_rows=None)):
                with self.subTest(change=change), self.assertRaises(ValueError): gate(local_manifest(shard,**change),[shard])
            other=Path(d,"other.parquet");other.write_bytes(b"y")
            with self.assertRaises(ValueError): gate(local_manifest(shard),[shard,other])
    def test_manifest_rows(self):
        self.assertEqual(manifest_rows({"expected_rows":5}),5)
        self.assertEqual(manifest_rows({"rows":5}),5)
        self.assertEqual(manifest_rows({"expected_rows":5,"rows":5}),5)
        for bad in ({},{"rows":0},{"rows":-1},{"rows":"5"},{"rows":True},{"expected_rows":5,"rows":6},{"expected_rows":1,"rows":True}):
            with self.subTest(manifest=bad), self.assertRaises(ValueError): manifest_rows(bad)
    def test_existing_out_folder_refused_before_reading_inputs(self):
        # The manifest and shard do not exist: the run must stop on --out before it opens either.
        with tempfile.TemporaryDirectory() as d:
            cmd=[sys.executable,"pipelines/corpus_intelligence.py","--manifest",str(Path(d,"absent.json")),
                 "--dictionary",str(Path(d,"absent.txt")),"--out",d,str(Path(d,"absent.parquet"))]
            run=subprocess.run(cmd,cwd=Path(__file__).resolve().parents[1],capture_output=True,text=True)
            self.assertEqual(run.returncode,2,run.stderr)
            self.assertIn("already exists",run.stderr)
    @unittest.skipUnless(importlib.util.find_spec("pyarrow") and importlib.util.find_spec("jieba"),
                         "needs requirements-corpus.txt")
    def test_local_run_records_publication_not_approved(self):
        import pyarrow as pa, pyarrow.parquet as pq
        with tempfile.TemporaryDirectory() as d:
            shard=Path(d,"shard.parquet");pq.write_table(pa.table({"target":["我爱你。","学校","hello"]}),shard)
            dictionary=Path(d,"dict.txt");dictionary.write_text("学校 10 n\n我 10 r\n",encoding="utf-8")
            manifest=Path(d,"manifest.json")
            manifest.write_text(json.dumps(local_manifest(shard,tokenizer_dictionary_sha256=sha(dictionary))),encoding="utf-8")
            out=Path(d,"out")
            cmd=[sys.executable,"pipelines/corpus_intelligence.py","--manifest",str(manifest),"--dictionary",str(dictionary),
                 "--out",str(out),str(shard)]
            run=subprocess.run(cmd,cwd=Path(__file__).resolve().parents[1],capture_output=True,text=True)
            self.assertEqual(run.returncode,0,run.stderr)
            written=json.loads((out/"corpus_manifest.json").read_text(encoding="utf-8"))
            self.assertIs(written["publication_approved"],False)
            self.assertEqual(written["status"],"measured_local_snapshot_not_release_approved")
            self.assertEqual(written["records"],3)
    def test_coverage_monotonic(self):
        r=analyze(["甲甲乙","乙丙","丁"],list)
        cov=r["coverage"]
        for field in ["han_covered","word_tokens_covered","fully_han_covered_records","eligible_word_types"]:
            self.assertEqual([x[field] for x in cov],sorted(x[field] for x in cov))
if __name__=="__main__": unittest.main()
