"""Select every handled model from a product ledger; never publish transaction records.

python scripts/catalog/build_from_ledger.py ledger.xlsx mall-products.json out.json
Optional --report writes an internal model reconciliation report (keep outside the repo).
Prices, listing types, links, images and identifiers come from mall-products.json.
The ledger's dates and repeated rental entries are not units sold.
"""
import argparse
import collections
import copy
import json
from pathlib import Path

from stock_overrides import apply_stock_overrides, load_stock_overrides
from history_products import history_product, normalize

ROOT = Path(__file__).resolve().parents[2]
CATEGORIES = {
    "전동침대": ["electricBed"], "수동휠체어": ["wheelchair"],
    "미끄럼 방지용품": ["antiSlipMat", "antiSlipSocks"],
    "안전손잡이": ["safetyHandle"], "요실금팬티": ["incontinence"],
    "이동변기": ["portableToilet"], "욕창예방 매트리스": ["pressureMattress"],
    "욕창예방방석": ["pressureCushion"], "목욕의자": ["bathChair"],
    "지팡이": ["cane"], "성인용보행기": ["walker"], "경사로(실외용)": ["ramp"],
    "간이변기": ["simpleToilet"], "이동욕조": ["bathtub"],
}
# Verified against the title of mall listing idx=1289 on 2026-12-04.
# Additional alias explicitly confirmed by the owner on 2026-12-04.
# Other similar-looking model numbers remain distinct.
ALIASES = {
    "편안한덧신양말(공용)": "편안한 덧신양말",
    "천연BED ST-3": "천년BED ST-30",
}


def select(rows, mall, stock_overrides=None):
    counts = collections.Counter()
    for row in rows:
        name, category = row.get("제품명"), row.get("품목명")
        if not name:
            continue
        if not isinstance(name, str) or category not in CATEGORIES:
            raise ValueError("Unknown ledger model/category; review before publishing")
        counts[(category, name.strip())] += 1
    if not counts:
        raise ValueError("Empty ledger")
    selected, report = {}, []
    model_counts = collections.Counter()
    for (category, name), occurrences in counts.most_common():
        key = normalize(ALIASES.get(name, name))
        matches = [p for p in mall if p["category"] in CATEGORIES[category] and normalize(p["name"]) == key]
        if len(matches) > 1:
            raise ValueError("Ambiguous mall match: " + name)
        item = {"ledgerName": name, "occurrences": occurrences, "status": "not_matched"}
        if matches:
            p = copy.deepcopy(matches[0])
            item.update(id=p["id"], mallName=p["name"], status="matched")
        else:
            if len(CATEGORIES[category]) != 1:
                raise ValueError("Unmatched model needs an explicit category review: " + name)
            p = history_product(CATEGORIES[category][0], ALIASES.get(name, name))
        selected.setdefault(p["id"], p)
        model_counts[p["id"]] += occurrences
        report.append(item)
    # Several confirmed ledger names can refer to one model. Rank their combined
    # frequency rather than whichever spelling was seen first; do not publish counts.
    selected = dict(sorted(selected.items(), key=lambda pair: -model_counts[pair[0]]))
    products = [apply_stock_overrides(p, stock_overrides or {}) for p in selected.values()]
    return products, list(selected), report


def main():
    import openpyxl  # Virtual selection checks need only the standard library.
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("ledger")
    parser.add_argument("mall")
    parser.add_argument("output")
    parser.add_argument("--report", help="Internal report path, outside the public repository")
    args = parser.parse_args()
    report_path = Path(args.report).resolve() if args.report else None
    if report_path and report_path.is_relative_to(ROOT):
        raise ValueError("Keep the transaction-frequency report outside the public repository")
    ws = openpyxl.load_workbook(args.ledger, read_only=True, data_only=True).worksheets[0]
    iterator = ws.iter_rows(values_only=True)
    headers = next(iterator)
    if not {"품목명", "제품명", "일자", "단가"}.issubset(headers):
        raise ValueError("Unexpected ledger columns")
    rows = [dict(zip(headers, row)) for row in iterator]
    available, ids, report = select(rows, json.loads(Path(args.mall).read_text()), load_stock_overrides())
    if not available:
        raise ValueError("No handled models; output left unchanged")
    Path(args.output).write_text("[\n" + ",\n".join(json.dumps(p, ensure_ascii=False) for p in available) + "\n]\n")
    (ROOT / "src/data/primary-product-ids.json").write_text(json.dumps(ids, ensure_ascii=False, indent=2) + "\n")
    if report_path:
        report_path.write_text(json.dumps(report, ensure_ascii=False, indent=2) + "\n")
    print(f"{len(report)} ledger names → {len(available)} handled models; {sum(r['status'] == 'not_matched' for r in report)} need listing confirmation")


if __name__ == "__main__":
    main()
