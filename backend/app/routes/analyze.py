"""
POST /api/analyze

Accepts a multipart image upload. Uploads to Firebase Storage, runs Gemini
Vision analysis, validates through Pydantic, applies routing logic, and
returns a structured preview.

DOES NOT save to Firestore — that happens only in POST /api/issues.

Rate limit: 20 requests / hour / IP
"""

from fastapi import APIRouter, File, Form, Request, UploadFile
from fastapi.responses import JSONResponse

from app.firebase.storage import upload_image
from app.schemas.gemini import AnalyzeResponse
from app.services.gemini_service import analyze_image
from app.services.routing_service import get_department, get_needs_review
from app.utils.image_validator import validate_image
from app.utils.logger import get_logger

logger = get_logger(__name__)
router = APIRouter()


@router.post(
    "/analyze",
    response_model=AnalyzeResponse,
    summary="Analyze a civic issue image with Gemini Vision",
    tags=["Analysis"],
)
async def analyze_issue(
    request: Request,
    file: UploadFile = File(..., description="Image file (jpg, jpeg, png, webp, max 10 MB)"),
    latitude: float = Form(default=12.9716),
    longitude: float = Form(default=77.5946),
    categoryHint: str = Form(default=""),
):
    """
    Upload an image → Gemini Vision analysis → structured complaint preview.
    Returns the analysis result WITHOUT persisting to Firestore.
    """
    logger.info(
        f"Analyze request received | IP: {request.client.host} | "
        f"filename: {file.filename} | lat: {latitude}, lng: {longitude}"
    )

    # Read + validate image
    file_bytes = await file.read()
    extension = validate_image(file, file_bytes)

    # Upload to Firebase Storage (or local mock)
    logger.info("Uploading image to storage...")
    image_url = upload_image(file_bytes, file.content_type or "image/jpeg", extension)
    logger.info(f"Image stored at: {image_url}")

    # Gemini analysis (with retry + demo mode)
    logger.info("Sending image to Gemini Vision API...")
    analysis, is_demo = analyze_image(
        image_bytes=file_bytes,
        content_type=file.content_type or "image/jpeg",
        category_hint=categoryHint or None,
    )
    logger.info(
        f"Gemini result: category={analysis.category}, severity={analysis.severity}, "
        f"confidence={analysis.confidence}, demo={is_demo}"
    )

    # Apply routing + review flag
    department = get_department(analysis.category)
    needs_review = get_needs_review(analysis.confidence)

    return AnalyzeResponse(
        category=analysis.category,
        severity=analysis.severity,
        confidence=analysis.confidence,
        title=analysis.title,
        description=analysis.description,
        department=department,
        needsReview=needs_review,
        imageUrl=image_url,
        demoMode=is_demo,
    )
