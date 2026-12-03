"""Regression checks without loading or publishing the user's transaction ledger."""
import unittest
from build_from_ledger import select
from stock_overrides import apply_stock_overrides


class LedgerSelection(unittest.TestCase):
    def test_model_identity_and_price_source(self):
        mall = [{"id": "a", "category": "electricBed", "name": "NY(S)-II", "rent": {"price": 79400, "soldOut": False}},
                {"id": "b", "category": "electricBed", "name": "천년BED ST-30", "rent": {"price": 76200, "soldOut": False}}]
        rows = [{"품목명": "전동침대", "제품명": "NY(S)-Ⅱ", "단가": 1}] * 3
        rows += [{"품목명": "전동침대", "제품명": "천연BED ST-3", "단가": 76200}]
        products, ids, report = select(rows, mall)
        self.assertEqual(ids, ["a", "b"])
        self.assertEqual(len(products), 2)  # Repeated rental records remain one model each.
        self.assertEqual(products[0]["rent"]["price"], 79400)
        self.assertEqual(report[1]["status"], "matched")
        self.assertNotIn("occurrences", products[0])

    def test_confirmed_aliases_combine_without_fuzzy_matching(self):
        mall = [{"id": "a", "category": "electricBed", "name": "NY(S)-II", "rent": {"price": 79400, "soldOut": False}},
                {"id": "b", "category": "electricBed", "name": "천년BED ST-30", "rent": {"price": 76200, "soldOut": False}}]
        rows = [{"품목명": "전동침대", "제품명": "NY(S)-Ⅱ"}] * 3
        rows += [{"품목명": "전동침대", "제품명": "천연BED ST-3"}] * 2
        rows += [{"품목명": "전동침대", "제품명": "천년BED ST-30"}] * 2
        rows += [{"품목명": "전동침대", "제품명": "천년BED ST-300"}]
        products, ids, report = select(rows, mall)
        self.assertEqual(ids, ["b", "a"])
        self.assertEqual([p["id"] for p in products], ["b", "a"])
        self.assertEqual(report[-1]["status"], "not_matched")
        self.assertEqual(products[0]["rent"]["price"], 76200)
        self.assertNotIn("occurrences", products[0])

    def test_stock_and_category(self):
        mall = [{"id": "a", "category": "bathChair", "name": "Clean49", "buy": {"price": 657000, "soldOut": True}},
                {"id": "b", "category": "pressureMattress", "name": "YH-0301", "buy": {"price": 253000, "soldOut": False}, "rent": {"price": 21100, "soldOut": True}}]
        rows = [{"품목명": "목욕의자", "제품명": "Clean49"}, {"품목명": "욕창예방 매트리스", "제품명": "YH-0301"}, {"품목명": "지팡이", "제품명": "YH-0301"}]
        products, ids, report = select(rows, mall)
        self.assertEqual([p["id"] for p in products], ["b"])
        self.assertNotIn("rent", products[0])
        self.assertEqual(ids, ["a", "b"])
        self.assertEqual(report[-1]["status"], "not_matched")
        self.assertIn("rent", mall[1])  # Input snapshot stays unchanged.

    def test_invalid_or_ambiguous(self):
        with self.assertRaises(ValueError):
            select([], [])
        with self.assertRaises(ValueError):
            select([{"품목명": "unknown", "제품명": "x"}], [])
        duplicate = {"id": "a", "category": "cane", "name": "BS"}
        with self.assertRaises(ValueError):
            select([{"품목명": "지팡이", "제품명": "BS"}], [duplicate, duplicate])

    def test_owner_confirmed_stock_survives_old_mall_export(self):
        mall = [{"id": "m1118", "category": "bathChair", "name": "Clean49", "buy": {"price": 657000, "soldOut": True}},
                {"id": "other", "category": "bathChair", "name": "other", "buy": {"price": 100, "soldOut": True}}]
        rows = [{"품목명": "목욕의자", "제품명": "Clean49"}, {"품목명": "목욕의자", "제품명": "other"}]
        overrides = {"m1118": {"buy": False, "rent": False}, "absent": {"buy": False}}
        products, ids, report = select(rows, mall, overrides)
        self.assertEqual([p["id"] for p in products], ["m1118"])
        self.assertEqual(products[0]["buy"], {"price": 657000, "soldOut": False})
        self.assertNotIn("rent", products[0])
        self.assertTrue(mall[0]["buy"]["soldOut"])
        # The same correction is used by the mall-import path and changes no other fields.
        self.assertEqual(apply_stock_overrides(mall[0], overrides), products[0])


if __name__ == "__main__":
    unittest.main()
