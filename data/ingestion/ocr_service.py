"""
Gemini Vision OCR Extraction & Qualitative Interpretation Service
"""

from typing import Dict, Any, Optional
from google import genai
from google.genai import types
from core.config import Config
from core.logger import setup_logger

logger = setup_logger("OCRService")

class GeminiOCRService:
    def __init__(self):
        self.client = genai.Client(api_key=Config.GEMINI_API_KEY) if Config.GEMINI_API_KEY else None

    def extract_match_data(self, photo_bytes: bytes) -> Dict[str, Any]:
        if not self.client:
            return {"error": "Gemini API key not configured", "success": False}
        
        try:
            prompt = """
            You are a football OCR extraction assistant. Extract readable statistics from this image:
            - Teams playing
            - Score
            - Match minute
            - Possession (%)
            - Shots / Shots on target
            - Corners
            - Yellow/Red cards
            Provide the extraction in a structured format with confidence score (0-100). Do NOT invent probabilities.
            """.strip()

            response = self.client.models.generate_content(
                model='gemini-2.5-flash',
                contents=[
                    prompt,
                    types.Part.from_bytes(data=photo_bytes, mime_type='image/jpeg')
                ]
            )
            return {
                "success": True,
                "extracted_text": response.text or "",
                "confidence": 85
            }
        except Exception as e:
            logger.error(f"Gemini OCR extraction error: {e}")
            return {"success": False, "error": str(e)}
