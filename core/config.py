"""
Core Configuration & Encrypted Credential Management
"""

import os
import sys
from typing import Optional

try:
    from dotenv import load_dotenv
    load_dotenv()
except ImportError:
    pass

class Config:
    TELEGRAM_BOT_TOKEN: str = os.getenv("TELEGRAM_BOT_TOKEN", "")
    TELEGRAM_CHANNEL_ID: str = os.getenv("TELEGRAM_CHANNEL_ID", "@FootballSignalsChannel")
    ADMIN_USER_ID: int = int(os.getenv("ADMIN_USER_ID", "0") or "0")
    GEMINI_API_KEY: str = os.getenv("GEMINI_API_KEY", "")
    FOOTBALL_API_KEY: str = os.getenv("FOOTBALL_API_KEY", "")
    DATABASE_URL: str = os.getenv("DATABASE_URL", "sqlite:///football_analytics.db")
    TIMEZONE: str = os.getenv("TIMEZONE", "UTC")
    LANGUAGE: str = os.getenv("LANGUAGE", "fa")

    @classmethod
    def validate_strict(cls) -> bool:
        return bool(cls.TELEGRAM_BOT_TOKEN and cls.ADMIN_USER_ID and cls.GEMINI_API_KEY)
