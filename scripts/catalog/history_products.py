"""Select mall-linked handled models without guessing current listings."""
import copy
import re
import unicodedata


def normalize(value):
    return re.sub(r"[^a-z0-9가-힣]", "", unicodedata.normalize("NFKC", value).lower())


def retain_primary(mall, selected_ids):
    """Keep selected models present in the current mall export; omit missing models."""
    current = {p["id"]: p for p in mall}
    result = []
    for product_id in selected_ids:
        p = current.get(product_id)
        if p and not p.get("needsConfirmation") and (p.get("buy") or p.get("rent")):
            result.append(copy.deepcopy(p))
    return result
