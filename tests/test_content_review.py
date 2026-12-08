import csv,json,re,unittest,pathlib
P=pathlib.Path(__file__).resolve().parents[1]
class ReviewMaterial(unittest.TestCase):
 def test_starter_review_all_draft(self):
  with (P/'content/starter_review.tsv').open(encoding='utf8') as f:rows=list(csv.DictReader(f,delimiter='\t'))
  self.assertEqual(len(rows),80);self.assertEqual(len({x['candidate_id'] for x in rows}),80)
  self.assertTrue(all(x['review_status']=='draft' and x['pair_eligibility']=='pending_review' and x['hanzi'] in x['example_draft'] and not x['reviewer'] for x in rows))
 def test_benchmark_draft_only(self):
  with (P/'content/audio_benchmark.tsv').open(encoding='utf8') as f:rows=list(csv.DictReader(f,delimiter='\t'))
  self.assertEqual(len(rows),50);self.assertEqual(len({x['sample_id'] for x in rows}),50)
  self.assertTrue(all(x['status']=='draft' and not x['recording_sha256'] and not x['verdict'] for x in rows))
 def test_shell_paths_exist_after_build(self):
  text=(P/'apps/web/sw.js').read_text();paths=re.findall(r"'([^']+)'",text.split('const files=')[1].split(';')[0]);self.assertTrue(paths)
  for path in paths:self.assertTrue((P/'apps/web'/path).exists(),path)
if __name__=='__main__':unittest.main()
