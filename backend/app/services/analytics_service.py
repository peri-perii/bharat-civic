"""
Analytics aggregation service for dashboard and map endpoints.
Aggregates by fetching all issues and computing stats in Python —
efficient for hackathon-scale datasets (<10k issues).
"""

from app.config.settings import settings
from app.firebase.firestore import get_db
from app.services.issue_service import _mock_store
from app.utils.logger import get_logger

logger = get_logger(__name__)


def get_dashboard_stats() -> dict:
    """
    Return aggregate stats for the dashboard.
    Response shape matches the spec exactly.
    """
    all_issues = _fetch_all_issues()

    total = len(all_issues)
    pending = sum(1 for i in all_issues if i.get("status") == "Pending")
    in_progress = sum(1 for i in all_issues if i.get("status") == "In Progress")
    resolved = sum(1 for i in all_issues if i.get("status") == "Resolved")
    critical = sum(1 for i in all_issues if i.get("severity") == "Critical")

    category_breakdown: dict[str, int] = {}
    for issue in all_issues:
        cat = issue.get("category", "Unknown")
        category_breakdown[cat] = category_breakdown.get(cat, 0) + 1

    return {
        "totalIssues": total,
        "pending": pending,
        "inProgress": in_progress,
        "resolved": resolved,
        "critical": critical,
        "categoryBreakdown": category_breakdown,
    }


def get_map_issues() -> list[dict]:
    """
    Return all issues with coordinates for map rendering.
    Only includes fields needed by the map — keeps payload lean.
    """
    all_issues = _fetch_all_issues()

    return [
        {
            "id": i.get("id", ""),
            "title": i.get("title", ""),
            "category": i.get("category", ""),
            "severity": i.get("severity", ""),
            "status": i.get("status", "Pending"),
            "department": i.get("department", ""),
            "latitude": i.get("latitude", 0.0),
            "longitude": i.get("longitude", 0.0),
            "confidence": i.get("confidence", 0),
            "imageUrl": i.get("imageUrl", ""),
            "createdAt": str(i.get("createdAt", "")),
        }
        for i in all_issues
        if i.get("latitude") and i.get("longitude")
    ]


def _fetch_all_issues() -> list[dict]:
    """Internal: fetch all issues from Firestore or mock store."""
    if settings.FIREBASE_MOCK:
        return list(_mock_store.values())

    db = get_db()
    if db is None:
        logger.error("Database unavailable — returning empty issue list for analytics.")
        return []

    try:
        docs = db.collection("issues").stream()
        return [doc.to_dict() | {"id": doc.id} for doc in docs]
    except Exception as exc:
        logger.error(f"Analytics fetch failed: {exc}")
        return []
