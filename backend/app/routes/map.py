"""GET /api/map/issues"""

from fastapi import APIRouter
from app.services.analytics_service import get_map_issues
from app.utils.logger import get_logger

logger = get_logger(__name__)
router = APIRouter()


@router.get(
    "/map/issues",
    summary="Get all issues with GPS coordinates for map rendering",
    tags=["Map"],
)
async def map_issues():
    """
    Returns a lean list of all issues with latitude/longitude for Leaflet map pins.
    Only includes fields needed by the map to keep the payload small.
    """
    logger.info("Map issues requested.")
    return get_map_issues()
