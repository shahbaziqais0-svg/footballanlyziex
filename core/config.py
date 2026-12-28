"""
Core Configuration & Environment Validation
"""

import os
import sys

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
    def validate(cls):
        missing = []
        if not cls.TELEGRAM_BOT_TOKEN:
            missing.append("TELEGRAM_BOT_TOKEN")
        if not cls.ADMIN_USER_ID:
            missing.append("ADMIN_USER_ID")
        if not cls.GEMINI_API_KEY:
            missing.append("GEMINI_API_KEY")

        if missing:
            print(f"[ERROR] Missing critical environment variables in .env: {', '.join(missing)}")
            print("[INFO] Please run ./install.sh or configure your .env file properly.")
            sys.exit(1)
