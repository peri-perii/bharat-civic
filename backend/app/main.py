"""
Bharat Civic AI — FastAPI Application Entry Point

Startup sequence:
  1. Initialise Firebase Admin SDK (graceful mock fallback if no credentials)
  2. Seed Firestore `departments` collection (idempotent)
  3. Mount all routers under /api prefix
  4. Serve static uploads for FIREBASE_MOCK local image preview

Rate limits (slowapi, in-memory per-process):
  POST /api/analyze → 20 / hour / IP
  POST /api/issues  → 50 / hour / IP
  Note: counters reset on --reload. Acceptable for hackathon scope.
"""

import os
from contextlib import asynccontextmanager

from fastapi import FastAPI, Request
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse
from fastapi.staticfiles import StaticFiles
from slowapi import Limiter, _rate_limit_exceeded_handler
from slowapi.errors import RateLimitExceeded
from slowapi.util import get_remote_address

from app.config.settings import settings
from app.firebase.firestore import init_firebase, seed_departments
from app.routes import analyze, dashboard, issues
from app.routes import map as map_route
from app.utils.logger import get_logger

logger = get_logger(__name__)

# ── Rate limiter ─────────────────────────────────────────────────────────────
limiter = Limiter(key_func=get_remote_address)


# ── Lifespan: startup / shutdown ─────────────────────────────────────────────
@asynccontextmanager
async def lifespan(app: FastAPI):
    logger.info("=" * 60)
    logger.info("  Bharat Civic AI — FastAPI Backend starting up")
    logger.info(f"  ENV: {settings.APP_ENV} | DEMO: {settings.ENABLE_DEMO_MODE} | MOCK: {settings.FIREBASE_MOCK}")
    logger.info("=" * 60)

    init_firebase()
    seed_departments()

    logger.info("Server ready. Listening for requests.")
    yield
    logger.info("Bharat Civic AI — shutting down.")


# ── App factory ───────────────────────────────────────────────────────────────
app = FastAPI(
    title="Bharat Civic AI API",
    description=(
        "GovTech backend for citizen civic issue reporting. "
        "Photo → Gemini Vision → Department Routing → Firestore."
    ),
    version="1.0.0",
    docs_url="/docs",
    redoc_url="/redoc",
    lifespan=lifespan,
)

# Rate limiter state + 429 handler
app.state.limiter = limiter
app.add_exception_handler(RateLimitExceeded, _rate_limit_exceeded_handler)

# ── CORS ─────────────────────────────────────────────────────────────────────
app.add_middleware(
    CORSMiddleware,
    allow_origins=[
        "http://localhost:3000",   # Vite dev (Express)
        "http://localhost:5173",   # Vite direct
        "http://127.0.0.1:3000",
        "http://127.0.0.1:5173",
    ],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# ── Routers ───────────────────────────────────────────────────────────────────
app.include_router(analyze.router, prefix="/api")
app.include_router(issues.router, prefix="/api")
app.include_router(dashboard.router, prefix="/api")
app.include_router(map_route.router, prefix="/api")

# ── Static file serving for local-mock uploaded images ───────────────────────
_uploads_dir = os.path.join(os.path.dirname(__file__), "../uploads")
os.makedirs(_uploads_dir, exist_ok=True)
app.mount("/uploads", StaticFiles(directory=_uploads_dir), name="uploads")


# ── Health check ─────────────────────────────────────────────────────────────
@app.get("/health", tags=["Health"])
async def health_check():
    return {
        "status": "ok",
        "service": "Bharat Civic AI",
        "version": "1.0.0",
        "demoMode": settings.ENABLE_DEMO_MODE,
        "firebaseMock": settings.FIREBASE_MOCK,
    }


# ── Global exception handler ─────────────────────────────────────────────────
@app.exception_handler(Exception)
async def global_exception_handler(request: Request, exc: Exception):
    logger.error(f"Unhandled exception on {request.url}: {exc}")
    return JSONResponse(
        status_code=500,
        content={"detail": "Internal server error. Please try again."},
    )
