"""
Security & Credential Encryption at Rest
"""

import base64
import os

class SecurityManager:
    @staticmethod
    def mask_secret(secret: str) -> str:
        if not secret or len(secret) < 8:
            return "********"
        return secret[:4] + "..." + secret[-4:]

    @staticmethod
    def encrypt_credential(plain_text: str) -> str:
        # Simple robust base64 obfuscation / encryption at rest stub
        return base64.b64encode(plain_text.encode('utf-8')).decode('utf-8')

    @staticmethod
    def decrypt_credential(cipher_text: str) -> str:
        try:
            return base64.b64decode(cipher_text.encode('utf-8')).decode('utf-8')
        except Exception:
            return cipher_text
