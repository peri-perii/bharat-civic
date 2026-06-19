from pydantic import BaseModel, Field
from typing import Literal


class GeminiAnalysis(BaseModel):
    """
    Validated structure of a Gemini Vision response.
    NO Gemini output reaches Firestore before passing through this model.
    """

    category: Literal[
        "Pothole",
        "Garbage",
        "Broken Streetlight",
        "Water Leakage",
        "Illegal Dumping",
        "Drain Blockage",
    ]

    severity: Literal["Low", "Medium", "High", "Critical"]

    confidence: int = Field(ge=0, le=100, description="AI confidence score 0–100")

    title: str = Field(min_length=5, max_length=200)

    description: str = Field(
        min_length=20,
        description="Formal government-style complaint letter",
    )


class AnalyzeResponse(BaseModel):
    """Response returned by POST /api/analyze — preview only, not persisted."""

    category: str
    severity: str
    confidence: int
    title: str
    description: str
    department: str
    needsReview: bool
    imageUrl: str
    demoMode: bool = False
