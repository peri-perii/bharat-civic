from fastapi import HTTPException, UploadFile

ALLOWED_CONTENT_TYPES = {
    "image/jpeg",
    "image/jpg",
    "image/png",
    "image/webp",
}

ALLOWED_EXTENSIONS = {".jpg", ".jpeg", ".png", ".webp"}

MAX_SIZE_BYTES = 10 * 1024 * 1024  # 10 MB


def validate_image(file: UploadFile, file_bytes: bytes) -> str:
    """
    Validate uploaded image file.
    Returns the file extension on success.
    Raises HTTPException 400 on failure.
    """
    # Content-type check
    content_type = (file.content_type or "").lower()
    if content_type not in ALLOWED_CONTENT_TYPES:
        raise HTTPException(
            status_code=400,
            detail=f"Unsupported file type '{content_type}'. Allowed: jpg, jpeg, png, webp.",
        )

    # Size check
    if len(file_bytes) > MAX_SIZE_BYTES:
        raise HTTPException(
            status_code=400,
            detail=f"File too large ({len(file_bytes) // (1024*1024)} MB). Maximum allowed size is 10 MB.",
        )

    # Derive extension from content type
    ext_map = {
        "image/jpeg": ".jpg",
        "image/jpg": ".jpg",
        "image/png": ".png",
        "image/webp": ".webp",
    }
    return ext_map.get(content_type, ".jpg")
