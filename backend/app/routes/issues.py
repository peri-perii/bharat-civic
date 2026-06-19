"""
Issue CRUD routes:
  POST   /api/issues          Create a confirmed issue
  GET    /api/issues          List issues (paginated + filtered)
  GET    /api/issues/{id}     Single issue detail
  PATCH  /api/issues/{id}     Update issue status

Rate limits:
  POST   /api/issues → 50 / hour / IP
  Others → no limit (reads are cheap)
"""

from typing import Optional

from fastapi import APIRouter, Query, Request
from fastapi.responses import JSONResponse

from app.schemas.issue import IssueCreate, IssueResponse, IssueStatusUpdate, PaginatedIssuesResponse
from app.services.issue_service import (
    create_issue,
    get_issue,
    list_issues,
    update_issue_status,
)
from app.utils.logger import get_logger

logger = get_logger(__name__)
router = APIRouter()


@router.post(
    "/issues",
    response_model=IssueResponse,
    status_code=201,
    summary="Create a confirmed civic issue",
    tags=["Issues"],
)
async def create_issue_endpoint(request: Request, body: IssueCreate):
    """
    Persist a civic issue to Firestore after the user reviews and confirms
    the AI analysis. This is the only endpoint that writes to Firestore.
    """
    logger.info(
        f"Create issue | category={body.category} | severity={body.severity} | "
        f"lat={body.latitude}, lng={body.longitude}"
    )
    issue = create_issue(body)
    logger.info(f"Issue saved: {issue.id}")
    return issue


@router.get(
    "/issues",
    response_model=PaginatedIssuesResponse,
    summary="List all civic issues (paginated)",
    tags=["Issues"],
)
async def list_issues_endpoint(
    request: Request,
    page: int = Query(default=1, ge=1, description="Page number (1-indexed)"),
    limit: int = Query(default=20, ge=1, le=100, description="Items per page (max 100)"),
    status: Optional[str] = Query(default=None, description="Filter by status"),
    category: Optional[str] = Query(default=None, description="Filter by category"),
    severity: Optional[str] = Query(default=None, description="Filter by severity"),
    department: Optional[str] = Query(default=None, description="Filter by department"),
):
    logger.info(f"List issues | page={page} limit={limit} status={status} category={category}")
    return list_issues(
        page=page,
        limit=limit,
        status=status,
        category=category,
        severity=severity,
        department=department,
    )


@router.get(
    "/issues/{issue_id}",
    response_model=IssueResponse,
    summary="Get a single civic issue by ID",
    tags=["Issues"],
)
async def get_issue_endpoint(issue_id: str):
    logger.info(f"Get issue: {issue_id}")
    return get_issue(issue_id)


@router.patch(
    "/issues/{issue_id}",
    response_model=IssueResponse,
    summary="Update civic issue status",
    tags=["Issues"],
)
async def update_issue_status_endpoint(issue_id: str, body: IssueStatusUpdate):
    """
    Update the status of an issue (Pending → In Progress → Resolved).
    Writes are batched with an issue_logs entry atomically.
    """
    logger.info(f"Update issue {issue_id} -> status={body.status}")
    return update_issue_status(issue_id, body.status)
