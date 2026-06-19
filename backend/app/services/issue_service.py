"""
Issue CRUD service — Firestore persistence layer.

Key design decisions:
  - create_issue and update_issue_status both use Firestore batch() writes
    so the issue document and its issue_logs entry are atomic. Either both
    commit or neither does.
  - In FIREBASE_MOCK mode, issues are stored in an in-memory dict so the
    full flow (analyze → review → submit → dashboard) works without Firebase.
  - Firestore timestamps are serialised to ISO-8601 strings for JSON transport.
"""

import uuid
from datetime import datetime, timezone
from typing import Optional

from fastapi import HTTPException

from app.config.settings import settings
from app.firebase.firestore import get_db
from app.schemas.issue import IssueCreate, IssueResponse, PaginatedIssuesResponse
from app.utils.logger import get_logger

logger = get_logger(__name__)

# ── In-memory store (FIREBASE_MOCK mode) ────────────────────────────────────
_mock_store: dict[str, dict] = {}


def _now_iso() -> str:
    return datetime.now(timezone.utc).isoformat()


def _firestore_doc_to_response(doc_id: str, data: dict) -> IssueResponse:
    """Convert a Firestore document dict to IssueResponse, handling timestamps."""

    def _ts(val) -> str:
        if val is None:
            return _now_iso()
        if hasattr(val, "isoformat"):
            return val.isoformat()
        if hasattr(val, "_seconds"):
            # google.cloud.firestore DatetimeWithNanoseconds
            return datetime.fromtimestamp(val._seconds, tz=timezone.utc).isoformat()
        return str(val)

    return IssueResponse(
        id=doc_id,
        imageUrl=data.get("imageUrl", ""),
        category=data.get("category", ""),
        severity=data.get("severity", "Low"),
        confidence=data.get("confidence", 0),
        title=data.get("title", ""),
        description=data.get("description", ""),
        department=data.get("department", ""),
        latitude=data.get("latitude", 0.0),
        longitude=data.get("longitude", 0.0),
        status=data.get("status", "Pending"),
        needsReview=data.get("needsReview", False),
        createdAt=_ts(data.get("createdAt")),
        updatedAt=_ts(data.get("updatedAt")),
        upvotes=data.get("upvotes", 0),
    )


# ── Create ───────────────────────────────────────────────────────────────────

def create_issue(data: IssueCreate) -> IssueResponse:
    """
    Persist a new issue + its initial issue_log in a single Firestore batch.
    Falls back to in-memory store in FIREBASE_MOCK mode.
    """
    issue_id = str(uuid.uuid4())
    now_iso = _now_iso()

    issue_data = {
        **data.model_dump(),
        "id": issue_id,
        "status": "Pending",
        "upvotes": 0,
        "createdAt": now_iso,
        "updatedAt": now_iso,
    }

    log_data = {
        "issueId": issue_id,
        "oldStatus": None,
        "newStatus": "Pending",
        "updatedAt": now_iso,
    }

    if settings.FIREBASE_MOCK:
        _mock_store[issue_id] = issue_data
        logger.info(f"[MOCK] Issue created: {issue_id}")
        return _firestore_doc_to_response(issue_id, issue_data)

    db = get_db()
    if db is None:
        raise HTTPException(status_code=503, detail="Database unavailable.")

    try:
        issue_ref = db.collection("issues").document(issue_id)
        log_ref = db.collection("issue_logs").document()

        # ── Atomic batch write ──
        batch = db.batch()
        batch.set(issue_ref, issue_data)
        batch.set(log_ref, log_data)
        batch.commit()

        logger.info(f"Issue + log written atomically to Firestore: {issue_id}")
    except Exception as exc:
        logger.error(f"Firestore batch write failed: {exc}")
        raise HTTPException(status_code=500, detail="Failed to save issue.")

    return _firestore_doc_to_response(issue_id, issue_data)


# ── Read single ──────────────────────────────────────────────────────────────

def get_issue(issue_id: str) -> IssueResponse:
    """Fetch a single issue by ID."""
    if settings.FIREBASE_MOCK:
        if issue_id not in _mock_store:
            raise HTTPException(status_code=404, detail="Issue not found.")
        return _firestore_doc_to_response(issue_id, _mock_store[issue_id])

    db = get_db()
    if db is None:
        raise HTTPException(status_code=503, detail="Database unavailable.")

    doc = db.collection("issues").document(issue_id).get()
    if not doc.exists:
        raise HTTPException(status_code=404, detail="Issue not found.")

    return _firestore_doc_to_response(doc.id, doc.to_dict())


# ── List paginated ────────────────────────────────────────────────────────────

def list_issues(
    page: int = 1,
    limit: int = 20,
    status: Optional[str] = None,
    category: Optional[str] = None,
    severity: Optional[str] = None,
    department: Optional[str] = None,
) -> PaginatedIssuesResponse:
    """
    Return a paginated, optionally filtered list of issues ordered by createdAt desc.
    """
    if page < 1:
        raise HTTPException(status_code=400, detail="page must be >= 1.")
    if limit < 1 or limit > 100:
        raise HTTPException(status_code=400, detail="limit must be between 1 and 100.")

    offset = (page - 1) * limit

    if settings.FIREBASE_MOCK:
        all_issues = list(_mock_store.values())
    else:
        db = get_db()
        if db is None:
            raise HTTPException(status_code=503, detail="Database unavailable.")

        query = db.collection("issues").order_by(
            "createdAt", direction="DESCENDING"
        )
        if status:
            query = query.where("status", "==", status)
        if category:
            query = query.where("category", "==", category)
        if severity:
            query = query.where("severity", "==", severity)
        if department:
            query = query.where("department", "==", department)

        all_issues = [doc.to_dict() | {"id": doc.id} for doc in query.stream()]

    # Apply filters in memory for mock mode
    if settings.FIREBASE_MOCK:
        if status:
            all_issues = [i for i in all_issues if i.get("status") == status]
        if category:
            all_issues = [i for i in all_issues if i.get("category") == category]
        if severity:
            all_issues = [i for i in all_issues if i.get("severity") == severity]
        if department:
            all_issues = [i for i in all_issues if i.get("department") == department]
        all_issues.sort(key=lambda i: i.get("createdAt", ""), reverse=True)

    total = len(all_issues)
    page_issues = all_issues[offset : offset + limit]
    pages = max(1, (total + limit - 1) // limit)

    responses = [
        _firestore_doc_to_response(i.get("id", ""), i) for i in page_issues
    ]

    return PaginatedIssuesResponse(
        issues=responses,
        total=total,
        page=page,
        limit=limit,
        pages=pages,
    )


# ── Update status ─────────────────────────────────────────────────────────────

def update_issue_status(issue_id: str, new_status: str) -> IssueResponse:
    """
    Update an issue's status + write a log entry in a single Firestore batch.
    Atomic: either both writes succeed or neither does.
    """
    now_iso = _now_iso()

    if settings.FIREBASE_MOCK:
        if issue_id not in _mock_store:
            raise HTTPException(status_code=404, detail="Issue not found.")
        old_status = _mock_store[issue_id].get("status", "Pending")
        _mock_store[issue_id]["status"] = new_status
        _mock_store[issue_id]["updatedAt"] = now_iso
        logger.info(f"[MOCK] Issue {issue_id} status: {old_status} -> {new_status}")
        return _firestore_doc_to_response(issue_id, _mock_store[issue_id])

    db = get_db()
    if db is None:
        raise HTTPException(status_code=503, detail="Database unavailable.")

    issue_ref = db.collection("issues").document(issue_id)
    issue_doc = issue_ref.get()
    if not issue_doc.exists:
        raise HTTPException(status_code=404, detail="Issue not found.")

    old_status = issue_doc.to_dict().get("status", "Pending")

    log_data = {
        "issueId": issue_id,
        "oldStatus": old_status,
        "newStatus": new_status,
        "updatedAt": now_iso,
    }

    try:
        log_ref = db.collection("issue_logs").document()

        # ── Atomic batch write ──
        batch = db.batch()
        batch.update(issue_ref, {"status": new_status, "updatedAt": now_iso})
        batch.set(log_ref, log_data)
        batch.commit()

        logger.info(f"Issue {issue_id} status updated: {old_status} -> {new_status}")
    except Exception as exc:
        logger.error(f"Status update batch failed: {exc}")
        raise HTTPException(status_code=500, detail="Failed to update issue status.")

    updated_doc = issue_ref.get()
    return _firestore_doc_to_response(updated_doc.id, updated_doc.to_dict())
