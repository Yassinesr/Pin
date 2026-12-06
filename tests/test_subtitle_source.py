import unittest
import re
from pipelines.subtitle_source import normalize
class NormalizeTests(unittest.TestCase):
    def test_boundaries_and_excluded_count(self):
        # ASCII-range fixture uses injected matcher; real Unicode regex is in adapter.
        row = normalize("你好 A我。你！", list, re.compile("[\u4e00-\u9fff]+"))
        self.assertEqual(row, {"spans": [[["你","好"],["我"]],[["你"]]], "nonHan":4})
    def test_empty_and_lossless(self):
        pattern = re.compile("[\u4e00-\u9fff]+")
        self.assertEqual(normalize(None, list, pattern), {"spans":[],"nonHan":0})
        self.assertEqual(normalize("abc", list, pattern), {"spans":[],"nonHan":3})
        with self.assertRaises(ValueError):
            normalize("你好", lambda s:["你"], pattern)
if __name__ == "__main__":
    unittest.main()
