import unittest
from pipelines.subtitle_census import census,normalize,runs,fragments
class CensusTests(unittest.TestCase):
    def test_weighted_counts_and_coverage(self):
        rows=[("我喝茶。",3),("我喝水！",1),("茶。茶。",1),("我123。",1)]
        out=census(lambda:iter(rows),list,2)
        s=out["summary"]
        self.assertEqual(s["raw_han_rows"],6)
        self.assertEqual(s["unique_normalized_han_rows"],4)
        self.assertEqual(s["raw_han_tokens"],15)
        self.assertEqual(s["raw_fragments"],7)
        self.assertEqual(s["selected_characters"],2)
        self.assertEqual(s["eligible_observed_word_types"],2)
        self.assertEqual(s["curve"][-1]["han_covered_rows"],2)
        self.assertEqual(s["curve"][-1]["han_only_covered_rows"],1)
    def test_word_not_character(self):
        out=census(lambda:iter([("学校学校。",2),("学生。",1)]),lambda s:[s[i:i+2] for i in range(0,len(s),2)],2)
        self.assertEqual(out["summary"]["eligible_observed_word_types"],1)
        self.assertEqual(out["words"][0]["word"],"学校")
        self.assertEqual(out["words"][0]["raw_count"],4)
    def test_distinct_fragment_callback_and_frequency_bands(self):
        seen={}
        out=census(lambda:iter([('我。茶。',3),('茶。',1)]),list,1,lambda s,r:seen.update({s:r}))
        self.assertEqual(len(seen),2)
        self.assertEqual(out['summary']['raw_fragments'],7)
        self.assertEqual(out['summary']['eligible_word_frequency_bands'][0]['types'],1)
        self.assertEqual(out['summary']['eligible_word_frequency_bands'][1]['types'],0)
    def test_token_conservation(self):
        with self.assertRaises(ValueError):
            census(lambda:iter([("学校",1)]),lambda s:["学"])
    def test_fragments_and_mixed(self):
        self.assertEqual(normalize("  我\n 喝茶 "),"我 喝茶")
        self.assertEqual(runs("我abc喝茶"),["我","喝茶"])
        self.assertEqual(fragments("我喝茶。你呢？ABC"),["我喝茶","你呢"])
if __name__=="__main__":unittest.main()
