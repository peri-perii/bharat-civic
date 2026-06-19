"""
Firebase Storage upload service.

Uploads image bytes to Firebase Storage under:
  issues/YYYY/MM/<uuid>.<ext>

Falls back to local uploads/ directory when FIREBASE_MOCK=true
or when the Firebase upload fails.
"""

import uuid
import os
from datetime import datetime

from app.config.settings import settings
from app.utils.logger import get_logger

logger = get_logger(__name__)

# Resolve uploads dir relative to this file → backend/uploads/
_UPLOADS_DIR = os.path.join(os.path.dirname(__file__), "../../uploads")


def upload_image(file_bytes: bytes, content_type: str, extension: str) -> str:
    """
    Upload image bytes and return a publicly accessible URL.

    Args:
        file_bytes:   Raw image bytes.
        content_type: MIME type (e.g. 'image/jpeg').
        extension:    File extension including dot (e.g. '.jpg').

    Returns:
        Public URL string pointing to the stored image.
    """
    if settings.FIREBASE_MOCK:
        return _save_locally(file_bytes, extension)

    try:
        return _upload_to_firebase(file_bytes, content_type, extension)
    except Exception as exc:
        logger.error(f"Firebase Storage upload failed: {exc}. Falling back to local storage.")
        return _save_locally(file_bytes, extension)


def _upload_to_firebase(file_bytes: bytes, content_type: str, extension: str) -> str:
    """Upload to Firebase Storage and return the public URL."""
    from firebase_admin import storage

    date_path = datetime.now().strftime("%Y/%m")
    file_name = f"issues/{date_path}/{uuid.uuid4().hex}{extension}"

    bucket = storage.bucket()
    blob = bucket.blob(file_name)
    blob.upload_from_string(file_bytes, content_type=content_type)
    blob.make_public()

    logger.info(f"Image uploaded to Firebase Storage: {file_name}")
    return blob.public_url


def _save_locally(file_bytes: bytes, extension: str) -> str:
    """Save image to local uploads/ directory and return a relative URL path."""
    os.makedirs(_UPLOADS_DIR, exist_ok=True)
    filename = f"{uuid.uuid4().hex}{extension}"
    filepath = os.path.join(_UPLOADS_DIR, filename)

    with open(filepath, "wb") as f:
        f.write(file_bytes)

    logger.info(f"Image saved locally (mock mode): {filepath}")
    # Return a path that the FastAPI static file mount will serve
    return f"/uploads/{filename}"
