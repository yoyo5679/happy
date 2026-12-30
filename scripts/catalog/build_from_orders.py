"""Curate the shared product range from an order workbook, without publishing customer data.

python scripts/catalog/build_from_orders.py orders.xlsx current-mall.json products.json
The workbook supplies model names and purchase/rental classifications, not current prices.
Use a current verified mall snapshot; amounts, stock, images and links are never inferred.
"""
import argparse
import collections
import copy
import json
from pathlib import Path

from build_from_ledger import ALIASES
from history_products import normalize
from stock_overrides import apply_stock_overrides, load_stock_overrides

ROOT = Path(__file__).resolve().parents[2]
ORDER_ALIASES = {
    **ALIASES,
    # Exact model identifier plus a category description in the public mall title.
    "CS06BHB01D": "CS06BHB01D (배회감지기-태그형)",
    # Colour options of the same mall model (idx=1350), not a different model number.
    "실버카단비(오션블루, 버건디)": "실버카 단비",
    # The public pages keep these exact model identifiers and add product descriptions.
    "YH-801(남성용)": "YH-801",
    "PN-L4152101D 뉴클리어 (신형 원터치)": "PN-L4152101D",
}
LISTING_KINDS = {"구입": ("buy",), "대여": ("rent",), "구입 또는 대여": ("buy", "rent")}
NON_SALES = {"회수", "반품", "취소", "주문취소"}
PRODUCT_FIELDS = ("id", "code", "name", "category", "img", "buy", "rent")


def order_lines(sheet):
    """Read merged order layouts without propagating people, memos or order quantities.

    품목수량 can be merged over several products: do not assign it to every model.
    Blank merged dates/people are irrelevant; product cells are read individually.
    """
    iterator = sheet.iter_rows(values_only=True)
    headers = next(iterator)
    if not {"품목명", "구분", "배송상태"}.issubset(headers):
        raise ValueError("Unexpected order workbook headers")
    model_at, kind_at, status_at = (headers.index(k) for k in ("품목명", "구분", "배송상태"))
    for number, row in enumerate(iterator, 2):
        name = row[model_at]
        if not name:
            continue
        status = str(row[status_at] or "").strip()
        if status in NON_SALES:
            continue
        kind = str(row[kind_at] or "").strip()
        if not isinstance(name, str) or kind not in LISTING_KINDS:
            raise ValueError(f"Review product/classification at workbook row {number}")
        yield {"model": name.strip(), "kind": kind}


def select_orders(lines, mall, overrides=None):
    counts = collections.Counter((row["model"], row["kind"]) for row in lines)
    if not counts:
        raise ValueError("No product lines in the order workbook")
    selected, model_counts, report = {}, collections.Counter(), []
    for (name, kind), occurrences in counts.most_common():
        if kind not in LISTING_KINDS:
            raise ValueError("Unknown purchase/rental classification")
        key = normalize(ORDER_ALIASES.get(name, name))
        hits = [p for p in mall if normalize(p["name"]) == key and not p.get("needsConfirmation")]
        if len(hits) > 1:
            raise ValueError("Ambiguous mall model; verify its identifier before importing")
        item = {"orderModel": name, "kind": kind, "occurrences": occurrences, "status": "not_matched"}
        if hits:
            p = hits[0]
            kinds = [k for k in LISTING_KINDS[kind] if p.get(k)]
            if kinds:
                item.update(id=p["id"], mallName=p["name"], status="matched")
                selected.setdefault(p["id"], {k: copy.deepcopy(p[k]) for k in PRODUCT_FIELDS if k in p})
                model_counts[p["id"]] += occurrences
            else:
                item["status"] = "listing_type_mismatch"
        report.append(item)
    ids = sorted(selected, key=lambda key: -model_counts[key])
    # History selects model membership; current mall stock decides whether it is recommendable.
    products = [apply_stock_overrides(selected[key], overrides or {}) for key in ids]
    return products, ids, report


def main():
    import openpyxl
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("orders")
    parser.add_argument("mall")
    parser.add_argument("output")
    parser.add_argument("--report", help="Internal product-only report, outside the public repository")
    args = parser.parse_args()
    report_path = Path(args.report).resolve() if args.report else None
    if report_path and report_path.is_relative_to(ROOT):
        raise ValueError("Do not publish transaction counts in the public repository")
    book = openpyxl.load_workbook(args.orders, read_only=True, data_only=True)
    try:
        products, ids, report = select_orders(order_lines(book.worksheets[0]), json.loads(Path(args.mall).read_text()), load_stock_overrides())
    finally:
        book.close()
    if not products:
        raise ValueError("No verified mall models matched; output left unchanged")
    Path(args.output).write_text("[\n" + ",\n".join(json.dumps(p, ensure_ascii=False) for p in products) + "\n]\n")
    (ROOT / "src/data/primary-product-ids.json").write_text(json.dumps(ids, ensure_ascii=False, indent=2) + "\n")
    if report_path:
        report_path.write_text(json.dumps(report, ensure_ascii=False, indent=2) + "\n")
    print(f"Selected {len(products)} mall-linked models; {sum(r['status'] != 'matched' for r in report)} names need confirmation")


if __name__ == "__main__":
    main()
