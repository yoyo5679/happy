"""Regression checks without loading or publishing the user's transaction ledger."""
import unittest
from build_from_ledger import select
from stock_overrides import apply_stock_overrides
from history_products import normalize, retain_primary
from build_from_orders import order_lines, select_orders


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
        self.assertEqual([p["id"] for p in products[:2]], ["a", "b"])
        self.assertTrue(products[0]["buy"]["soldOut"])
        self.assertTrue(products[1]["rent"]["soldOut"])
        self.assertEqual(len(products), 2)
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
        self.assertEqual([p["id"] for p in products], ["m1118", "other"])
        self.assertEqual(products[0]["buy"], {"price": 657000, "soldOut": False})
        self.assertNotIn("rent", products[0])
        self.assertTrue(mall[0]["buy"]["soldOut"])
        # The same correction is used by the mall-import path and changes no other fields.
        self.assertEqual(apply_stock_overrides(mall[0], overrides), products[0])

    def test_one_record_is_enough_and_unhandled_models_are_excluded(self):
        mall = [{"id": "never", "category": "cane", "name": "Never handled"},
                {"id": "ramp", "category": "ramp", "name": "VIRTUAL-RAMP", "buy": {"price": 100, "soldOut": False}}]
        rows = [{"품목명": "경사로(실외용)", "제품명": "VIRTUAL-RAMP"},
                {"품목명": "이동욕조", "제품명": "VIRTUAL-BATH"}]
        products, ids, report = select(rows, mall)
        self.assertEqual(len(products), 1)
        self.assertEqual(ids, ["ramp"])
        self.assertNotIn("never", ids)
        self.assertEqual(report[-1]["status"], "not_matched")
        self.assertFalse(any(p.get("needsConfirmation") for p in products))

    def test_history_identity_is_stable_without_fuzzy_merging(self):
        self.assertEqual(normalize("VIRTUAL-300"), normalize("virtual 300"))
        self.assertNotEqual(normalize("VIRTUAL-300"), normalize("VIRTUAL-3000"))
        products, ids, report = select([{"품목명": "미끄럼 방지용품", "제품명": "VIRTUAL-UNKNOWN"}], [])
        self.assertEqual((products, ids), ([], []))
        self.assertEqual(report[0]["status"], "not_matched")

    def test_mall_refresh_omits_unlinked_and_missing_models(self):
        history = {"id": "history", "category": "ramp", "name": "VIRTUAL-RAMP", "needsConfirmation": True}
        old = {"id": "old", "name": "VIRTUAL-OLD", "category": "cane",
               "buy": {"price": 100, "url": "old-url", "soldOut": False}}
        sold = {"id": "sold", "name": "VIRTUAL-SOLD", "category": "cane",
                "buy": {"price": 200, "soldOut": True}}
        ids = [history["id"], "old", "sold"]
        result = retain_primary([sold, history], ids)
        self.assertEqual([p["id"] for p in result], ["sold"])
        self.assertEqual(result[0], sold)
        self.assertIn("buy", old)
        self.assertEqual(retain_primary([], ["missing"]), [])

    def test_order_workbook_whitelists_product_fields_and_excludes_returns(self):
        headers = ["일자", "대상", "품목명", "품목수량", "보호자성함", "구분", "메모", "배송상태"]
        rows = [headers,
                ["private-date", "PRIVATE CUSTOMER", "VIRTUAL-1", 7, "PRIVATE GUARDIAN", "구입", "PRIVATE NOTE", "배송대기"],
                [None, None, "VIRTUAL-2", None, None, "구입", None, None],
                [None, None, "RETURN-ONLY", 1, None, "대여", None, "회수"],
                [None, None, "CANCELLED", 1, None, "구입", None, "취소"]]
        class Sheet:
            def iter_rows(self, **kwargs):
                return iter(rows)
        lines = list(order_lines(Sheet()))
        self.assertEqual(lines, [{"model": "VIRTUAL-1", "kind": "구입"}, {"model": "VIRTUAL-2", "kind": "구입"}])
        self.assertNotIn("PRIVATE", str(lines))
        self.assertFalse(any("quantity" in line for line in lines))

    def test_annual_orders_combine_confirmed_names_and_keep_mall_prices(self):
        mall = [{"id": "bed", "name": "천년BED ST-30", "category": "electricBed", "img": "bed.webp",
                 "rent": {"price": 76200, "soldOut": False}, "customer": "PRIVATE CUSTOMER"},
                {"id": "one", "name": "VIRTUAL-1", "category": "cane", "buy": {"price": 100, "soldOut": True}},
                {"id": "unhandled", "name": "VIRTUAL-10", "category": "cane", "buy": {"price": 100, "soldOut": False}}]
        lines = [{"model": "VIRTUAL-1", "kind": "구입"}]*3
        lines += [{"model": "천연BED ST-3", "kind": "대여"}]*2
        lines += [{"model": "천년BED ST-30", "kind": "대여"}]*2
        lines += [{"model": "VIRTUAL-100", "kind": "구입"}]
        products, ids, report = select_orders(lines, mall)
        self.assertEqual(ids, ["bed", "one"])
        self.assertEqual(products[0]["rent"]["price"], 76200)
        self.assertTrue(products[1]["buy"]["soldOut"])
        self.assertEqual(report[-1]["status"], "not_matched")
        self.assertNotIn("customer", products[0])
        self.assertNotIn("occurrences", products[0])
        self.assertNotIn("unhandled", ids)

    def test_annual_orders_require_correct_listing_type_and_unambiguous_identity(self):
        bed = {"id": "b", "name": "VIRTUAL-BED", "category": "electricBed", "rent": {"price": 100, "soldOut": False}}
        products, ids, report = select_orders([{"model": "VIRTUAL-BED", "kind": "구입"}], [bed])
        self.assertEqual(products, [])
        self.assertEqual(report[0]["status"], "listing_type_mismatch")
        with self.assertRaises(ValueError):
            select_orders([{"model": "VIRTUAL-BED", "kind": "대여"}], [bed, bed])
        with self.assertRaises(ValueError):
            select_orders([], [bed])


if __name__ == "__main__":
    unittest.main()
