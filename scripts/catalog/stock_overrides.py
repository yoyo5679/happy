"""Owner-confirmed stock corrections: values are soldOut flags, not quantities.

Only change existing listing stock; never create a model, price or purchase link.
Remove an override when the owner changes availability or mall data becomes authoritative.
"""
import copy
import json
from pathlib import Path


def load_stock_overrides():
    return json.loads((Path(__file__).resolve().parents[2] / "src/data/stock-overrides.json").read_text())


def apply_stock_overrides(product, overrides):
    result = copy.deepcopy(product)
    for kind, sold_out in overrides.get(product["id"], {}).items():
        if kind not in ("buy", "rent") or not isinstance(sold_out, bool):
            raise ValueError("Invalid owner-confirmed stock correction")
        if result.get(kind):
            result[kind]["soldOut"] = sold_out
    return result
