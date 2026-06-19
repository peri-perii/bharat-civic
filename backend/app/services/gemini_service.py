"""
Gemini Vision API service.

Flow:
  1. If ENABLE_DEMO_MODE=true → load from fixtures/ JSON (guaranteed demo success).
  2. Otherwise → call Gemini 1.5 Flash with retry logic.
  3. Parse + validate response through GeminiAnalysis Pydantic model.
  4. If all retries fail → raise structured AI_ANALYSIS_FAILED error.

Retry strategy (per spec):
  Attempt 1: immediate
  Retry 1:   after 1 second
  Retry 2:   after 2 seconds
  If still failing → propagate exception to caller.
"""

import json
import os
import random
import time
from pathlib import Path

from app.config.settings import settings
from app.schemas.gemini import GeminiAnalysis
from app.utils.logger import get_logger

logger = get_logger(__name__)

# Fixtures directory (backend/fixtures/)
_FIXTURES_DIR = Path(__file__).parent.parent.parent / "fixtures"

_FIXTURE_FILES = [
    _FIXTURES_DIR / "pothole.json",
    _FIXTURES_DIR / "garbage.json",
    _FIXTURES_DIR / "streetlight.json",
    _FIXTURES_DIR / "water_leakage.json",
    _FIXTURES_DIR / "illegal_dumping.json",
    _FIXTURES_DIR / "drain_blockage.json",
]

_GEMINI_PROMPT = """
You are a civic infrastructure AI assistant analyzing citizen-reported urban issues in India.
Carefully inspect the image provided and identify the primary civic defect or violation.

Generate a formal, professional government-style complaint in English.

Return ONLY a valid JSON object with these exact fields — no markdown, no code fences:
{
  "category": <exactly one of: "Pothole", "Garbage", "Broken Streetlight", "Water Leakage", "Illegal Dumping", "Drain Blockage">,
  "severity": <exactly one of: "Low", "Medium", "High", "Critical">,
  "confidence": <integer between 0 and 100>,
  "title": <short professional title, max 100 characters>,
  "description": <detailed formal complaint letter addressed to the responsible department head, including a subject line, detailed description of the problem, and a clear call for remedial action>
}

Severity guide:
- Critical: Immediate threat to human life (fatal accident risk, structural collapse risk)
- High:     Significant hazard, large-scale contamination, or major infrastructure damage
- Medium:   Moderate inconvenience or gradual degradation
- Low:      Minor issue, non-urgent

Rules:
- If the image does not show a clear civic issue, choose the closest category with Low severity and confidence < 50.
- description must be at least 3 sentences and written in formal government English.
"""


def _load_demo_fixture(category_hint: str | None = None) -> GeminiAnalysis:
    """Load a fixture file for demo mode. Uses hint if provided, else random."""
    hint_map = {
        "Pothole": "pothole.json",
        "Garbage": "garbage.json",
        "Broken Streetlight": "streetlight.json",
        "Water Leakage": "water_leakage.json",
        "Illegal Dumping": "illegal_dumping.json",
        "Drain Blockage": "drain_blockage.json",
    }

    filename = hint_map.get(category_hint or "", "") if category_hint else ""
    fixture_path = _FIXTURES_DIR / filename if filename else None

    # Fall back to a random fixture if hint doesn't match or no hint given
    if not fixture_path or not fixture_path.exists():
        available = [f for f in _FIXTURE_FILES if f.exists()]
        if not available:
            raise RuntimeError("No fixture files found in fixtures/ directory.")
        fixture_path = random.choice(available)

    with open(fixture_path, "r", encoding="utf-8") as f:
        data = json.load(f)

    logger.info(f"Demo mode: loaded fixture {fixture_path.name}")
    return GeminiAnalysis(**data)


def _call_gemini_api(image_bytes: bytes, content_type: str) -> GeminiAnalysis:
    """
    Call Gemini 1.5 Flash Vision API with retry logic.
    Retries: up to 2 additional attempts with 1s then 2s delays.
    """
    import google.generativeai as genai
    import PIL.Image
    import io

    if not settings.GEMINI_API_KEY:
        raise ValueError("GEMINI_API_KEY is not configured.")

    genai.configure(api_key=settings.GEMINI_API_KEY)
    model = genai.GenerativeModel("gemini-1.5-flash")

    image = PIL.Image.open(io.BytesIO(image_bytes))

    delays = [0, 1, 2]  # First attempt is immediate; retries wait 1s, then 2s
    last_exc: Exception | None = None

    for attempt, delay in enumerate(delays, start=1):
        if delay > 0:
            logger.warning(f"Gemini retry {attempt - 1} — waiting {delay}s...")
            time.sleep(delay)

        try:
            logger.info(f"Calling Gemini Vision API (attempt {attempt}/3)...")
            response = model.generate_content(
                [image, _GEMINI_PROMPT],
                generation_config={"response_mime_type": "application/json"},
            )

            raw_text = (response.text or "").strip()
            logger.info(f"Gemini response received ({len(raw_text)} chars).")

            # Strip accidental markdown fences
            if raw_text.startswith("```"):
                raw_text = raw_text.split("```")[1]
                if raw_text.startswith("json"):
                    raw_text = raw_text[4:]
                raw_text = raw_text.strip()

            data = json.loads(raw_text)
            validated = GeminiAnalysis(**data)
            logger.info(
                f"Gemini analysis validated: category={validated.category}, "
                f"severity={validated.severity}, confidence={validated.confidence}"
            )
            return validated

        except Exception as exc:
            last_exc = exc
            logger.error(f"Gemini attempt {attempt} failed: {exc}")

    raise RuntimeError(f"Gemini API failed after 3 attempts. Last error: {last_exc}")


def analyze_image(
    image_bytes: bytes,
    content_type: str,
    category_hint: str | None = None,
) -> tuple[GeminiAnalysis, bool]:
    """
    Main entry point for image analysis.

    Returns:
        (GeminiAnalysis, is_demo_mode)
    """
    if settings.ENABLE_DEMO_MODE:
        logger.info("DEMO MODE active — bypassing Gemini API.")
        result = _load_demo_fixture(category_hint)
        return result, True

    result = _call_gemini_api(image_bytes, content_type)
    return result, False
