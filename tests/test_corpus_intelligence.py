import unittest
from pipelines.corpus_intelligence import analyze, rank, runs, gate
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
    def test_coverage_monotonic(self):
        r=analyze(["甲甲乙","乙丙","丁"],list)
        cov=r["coverage"]
        for field in ["han_covered","word_tokens_covered","fully_han_covered_records","eligible_word_types"]:
            self.assertEqual([x[field] for x in cov],sorted(x[field] for x in cov))
if __name__=="__main__": unittest.main()
