"""
Category → Department routing table.
Never hardcoded in routes — always imported from here.
"""

_ROUTING_TABLE: dict[str, str] = {
    "Pothole": "PWD",
    "Garbage": "Municipal Corporation",
    "Illegal Dumping": "Municipal Corporation",
    "Broken Streetlight": "Electricity Department",
    "Water Leakage": "Water Department",
    "Drain Blockage": "Water Department",
}

# Confidence threshold rules:
#   0–69   → needsReview = True   (flagged for manual review on dashboard)
#   70–100 → needsReview = False  (accepted automatically or with warning)
# NOTE: needsReview=True NEVER blocks routing — issues are always forwarded.
_REVIEW_THRESHOLD = 70


def get_department(category: str) -> str:
    """
    Return the responsible department for a given issue category.
    Falls back to 'Municipal Corporation' for unknown categories.
    """
    return _ROUTING_TABLE.get(category, "Municipal Corporation")


def get_needs_review(confidence: int) -> bool:
    """
    Return True if confidence is below the review threshold (< 70).
    A True value flags the issue on the dashboard but does NOT block
    automatic department routing.
    """
    return confidence < _REVIEW_THRESHOLD
