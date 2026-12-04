import unittest
from pipelines.coverage import Document, split, analyze, fixture_report


def doc(id, tokens, family=None, stratum="s"):
    return Document(id, family or id, stratum, tuple(tokens))


class CoverageTests(unittest.TestCase):
    def test_exact_counts_and_minimum(self):
        a = [doc("a", ["甲", "甲", "乙", "乙", "丙", None])]
        b = [doc("b", ["丙", "丁", None])]
        r = analyze(a, b)
        self.assertEqual([x["lexeme"] for x in r["ranked"]], ["乙", "甲", "丙"])
        self.assertEqual(r["development_minimum"], {"80": 3, "90": None, "95": None, "98": None, "99": None})
        self.assertEqual(r["heldout_curve"][-1], {"k": 3, "covered": 1, "total": 3})
        self.assertEqual((r["heldout_oov"], r["heldout_unresolved"]), (1, 1))

    def test_exact_threshold(self):
        r = analyze([doc("a", ["甲"]*99+[None])], [doc("b", ["甲"])])
        self.assertEqual(r["development_minimum"]["99"], 1)

    def test_holdout_cannot_change_ranks(self):
        a = [doc("a", ["甲", "甲", "乙"])]
        b = analyze(a, [doc("b", ["乙"]*100)])
        c = analyze(a, [doc("c", ["甲"]*100)])
        self.assertEqual(b["ranked"], c["ranked"])
        self.assertEqual(b["development_minimum"], c["development_minimum"])

    def test_dispersion(self):
        r = analyze([doc("a", ["甲", "甲"]), doc("b", ["甲", "乙"])], [doc("c", ["乙"])])
        self.assertEqual(r["ranked"][0], {"lexeme": "甲", "count": 3, "documents": 2})

    def test_grouped_split_reproducible(self):
        ds = [doc("a", ["甲"], "f1"), doc("b", ["乙"], "f1"), doc("c", ["丙"], "f2"), doc("d", ["丁"], "f3")]
        dev, hold = split(ds)
        self.assertEqual((dev, hold), split(reversed(ds)))
        self.assertFalse({d.family for d in dev} & {d.family for d in hold})

    def test_duplicate_and_mixed_strata_rejected(self):
        for ds in ([doc("a", ["甲"]), doc("b", ["甲"])], [doc("a", ["甲"], "f", "s1"), doc("b", ["乙"], "f", "s2")]):
            with self.assertRaises(ValueError):
                split(ds)

    def test_single_family_rejected(self):
        with self.assertRaises(ValueError):
            split([doc("a", ["甲"])])

    def test_leakage_rejected(self):
        with self.assertRaises(ValueError):
            analyze([doc("a", ["甲"], "f")], [doc("b", ["乙"], "f")])

    def test_empty_partition_rejected(self):
        with self.assertRaises(ValueError):
            analyze([], [doc("b", ["甲"])])

    def test_all_unresolved(self):
        r = analyze([doc("a", [None, None])], [doc("b", [None])])
        self.assertTrue(all(x is None for x in r["development_minimum"].values()))

    def test_fixture_never_claims_production(self):
        r = fixture_report()
        self.assertEqual(r["status"], "synthetic_fixture_only")
        self.assertIsNone(r["production_coverage"])
        self.assertEqual(r, fixture_report())


if __name__ == "__main__":
    unittest.main()
