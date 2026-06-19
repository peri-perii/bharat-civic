"""
Firebase Admin SDK initialisation + Firestore client singleton.

Design:
- init_firebase() is called once during FastAPI lifespan startup.
- If credentials file is missing or invalid, FIREBASE_MOCK is set to True
  so the rest of the app degrades gracefully (in-memory store).
- seed_departments() is idempotent — safe to call on every startup.
"""

import os
import firebase_admin
from firebase_admin import credentials, firestore as firebase_firestore

from app.config.settings import settings
from app.utils.logger import get_logger

logger = get_logger(__name__)

_db = None  # Singleton Firestore client


def init_firebase() -> None:
    """Initialise Firebase Admin SDK from service account credentials."""
    global _db

    if firebase_admin._apps:
        logger.info("Firebase already initialised — skipping.")
        _db = firebase_firestore.client()
        return

    cred_path = settings.FIREBASE_CREDENTIALS_PATH
    # Resolve relative to the backend/ working directory
    if not os.path.isabs(cred_path):
        cred_path = os.path.join(os.getcwd(), cred_path)

    if not os.path.exists(cred_path):
        logger.warning(
            f"Firebase credentials not found at '{cred_path}'. "
            "Enabling FIREBASE_MOCK mode — images stored locally, issues in memory."
        )
        settings.FIREBASE_MOCK = True
        return

    try:
        cred = credentials.Certificate(cred_path)
        firebase_admin.initialize_app(
            cred,
            {"storageBucket": settings.FIREBASE_STORAGE_BUCKET},
        )
        _db = firebase_firestore.client()
        logger.info("Firebase Admin SDK initialised successfully.")
    except Exception as exc:
        logger.error(f"Firebase initialisation failed: {exc}. Enabling FIREBASE_MOCK.")
        settings.FIREBASE_MOCK = True


def get_db():
    """Return the Firestore client singleton (None in mock mode)."""
    return _db


def seed_departments() -> None:
    """
    Seed the `departments` collection on startup.
    Idempotent — only creates docs that don't already exist.
    """
    if settings.FIREBASE_MOCK or _db is None:
        logger.info("FIREBASE_MOCK enabled — skipping department seed.")
        return

    departments = [
        {"name": "PWD", "description": "Public Works Department"},
        {"name": "Municipal Corporation", "description": "Municipal Corporation"},
        {"name": "Electricity Department", "description": "State Electricity Department"},
        {"name": "Water Department", "description": "Water Supply and Sewerage Board"},
    ]

    try:
        depts_ref = _db.collection("departments")
        for dept in departments:
            doc_ref = depts_ref.document(dept["name"])
            if not doc_ref.get().exists:
                doc_ref.set(dept)
                logger.info(f"Seeded department: {dept['name']}")
            else:
                logger.debug(f"Department already exists: {dept['name']}")
    except Exception as exc:
        logger.error(f"Department seeding failed: {exc}")
