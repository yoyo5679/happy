"""Keep handled models visible without guessing current stock, prices or listing URLs."""
import copy
import hashlib
import re
import unicodedata


def normalize(value):
    return re.sub(r"[^a-z0-9가-힣]", "", unicodedata.normalize("NFKC", value).lower())


def history_product(category, name):
    digest = hashlib.sha256(f"{category}:{normalize(name)}".encode()).hexdigest()[:16]
    return {"id": f"history-{digest}", "name": name, "category": category,
            "img": "", "needsConfirmation": True}


def retain_primary(mall, selected_ids, previous):
    """Preserve selected models across mall refreshes, including unavailable listings.

    A model absent from the new mall export loses its old price/URL. Its identity
    remains visible for consultation; a stale price must not enter budget plans.
    """
    current = {p["id"]: p for p in mall}
    old = {p["id"]: p for p in previous}
    result = []
    for product_id in selected_ids:
        if product_id in current:
            result.append(copy.deepcopy(current[product_id]))
        elif product_id in old:
            p = old[product_id]
            result.append({"id": p["id"], "category": p["category"], "name": p["name"],
                           "img": p.get("img", ""), "needsConfirmation": True})
        else:
            raise ValueError("Selected model identity is missing; review before publishing")
    return result
