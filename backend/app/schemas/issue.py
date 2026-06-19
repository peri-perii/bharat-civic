from pydantic import BaseModel, Field
from typing import Literal, Optional


class IssueCreate(BaseModel):
    """Body for POST /api/issues — the confirmed, user-approved issue to persist."""

    imageUrl: str
    category: Literal[
        "Pothole",
        "Garbage",
        "Broken Streetlight",
        "Water Leakage",
        "Illegal Dumping",
        "Drain Blockage",
    ]
    severity: Literal["Low", "Medium", "High", "Critical"]
    confidence: int = Field(ge=0, le=100)
    title: str = Field(min_length=5, max_length=200)
    description: str
    department: str
    latitude: float = Field(ge=-90.0, le=90.0)
    longitude: float = Field(ge=-180.0, le=180.0)
    needsReview: bool = False


class IssueResponse(BaseModel):
    """Full document shape returned by all issue endpoints."""

    id: str
    imageUrl: str
    category: str
    severity: str
    confidence: int
    title: str
    description: str
    department: str
    latitude: float
    longitude: float
    status: Literal["Pending", "In Progress", "Resolved"] = "Pending"
    needsReview: bool = False
    createdAt: str
    updatedAt: str
    upvotes: int = 0


class IssueStatusUpdate(BaseModel):
    """Body for PATCH /api/issues/{id}"""

    status: Literal["Pending", "In Progress", "Resolved"]


class PaginatedIssuesResponse(BaseModel):
    """Wrapper for paginated GET /api/issues"""

    issues: list[IssueResponse]
    total: int
    page: int
    limit: int
    pages: int
