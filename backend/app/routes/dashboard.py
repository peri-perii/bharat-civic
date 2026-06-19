"""GET /api/dashboard/stats"""

from fastapi import APIRouter
from app.services.analytics_service import get_dashboard_stats
from app.utils.logger import get_logger

logger = get_logger(__name__)
router = APIRouter()


@router.get(
    "/dashboard/stats",
    summary="Get aggregate dashboard statistics",
    tags=["Dashboard"],
)
async def dashboard_stats():
    """
    Returns aggregated issue counts by status, severity, and category.
    Used to populate the Command Center stats cards.
    """
    logger.info("Dashboard stats requested.")
    return get_dashboard_stats()
