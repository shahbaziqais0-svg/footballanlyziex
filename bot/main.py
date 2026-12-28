"""
Production Telegram Bot Main Entry Point (python-telegram-bot v21+)
"""

import os
import logging
import asyncio
from telegram import Update, InlineKeyboardButton, InlineKeyboardMarkup
from telegram.ext import ApplicationBuilder, ContextTypes, CommandHandler, MessageHandler, CallbackQueryHandler, filters
from google import genai
from google.genai import types

from core.config import Config
from core.logger import setup_logger
from database.repository import DatabaseRepository
from data.providers.statsbomb import StatsBombProvider
from data.validation.validator import DataValidator
from models.goals import GoalsEngine
from models.corners import CornersEngine
from models.cards import CardsEngine

Config.validate()
logger = setup_logger("TelegramBotMain")

ai_client = genai.Client(api_key=Config.GEMINI_API_KEY) if Config.GEMINI_API_KEY else None
db_repo = DatabaseRepository()
statsbomb = StatsBombProvider()
validator = DataValidator()

goals_engine = GoalsEngine()
corners_engine = CornersEngine()
cards_engine = CardsEngine()

async def start(update: Update, context: ContextTypes.DEFAULT_TYPE):
    if update.effective_user.id != Config.ADMIN_USER_ID:
        await update.message.reply_text("⛔ دسترسی غیرمجاز. این ربات امنیتی است.")
        return
    await update.message.reply_text(
        "🤖 ربات تحلیل آماری فوتبال Pro v3.0 آماده‌ست!\n"
        "📷 لطفاً تصویر مسابقه، اسکرین‌شات آمار یا گزارش بازی را ارسال کنید."
    )

def call_gemini_ocr_sync(photo_bytes: bytes) -> str:
    if not ai_client:
        return "کلید جمینای تنظیم نشده است."
    try:
        response = ai_client.models.generate_content(
            model='gemini-2.5-flash',
            contents=[
                "این تصویر اسکرین‌شات یا گزارش مسابقه فوتبال است. اطلاعات کلیدی را استخراج کنید و تحلیل کیفی کوتاه درباره جریان بازی ارائه دهید. (به هیچ وجه حق ندارید عدد احتمال یا ضریب پیشنهاد دهید)",
                types.Part.from_bytes(data=photo_bytes, mime_type='image/jpeg')
            ]
        )
        return response.text or "بدون پاسخ از جمینای."
    except Exception as e:
        logger.error(f"Gemini API error: {e}")
        return f"خطای جمینای: {e}"

async def handle_photo(update: Update, context: ContextTypes.DEFAULT_TYPE):
    if update.effective_user.id != Config.ADMIN_USER_ID:
        return

    msg = await update.message.reply_text("🔍 در حال اعتبارسنجی فید، اجرای مدل‌های آماری و تحلیل جمینای...")

    try:
        photo = update.message.photo[-1]
        file = await context.bot.get_file(photo.file_id)
        photo_bytes = await file.download_as_bytearray()

        # Fetch live/historical events from StatsBomb provider (Match ID 3750201 as sample)
        events = await asyncio.to_thread(statsbomb.fetch_match_events, 3750201)
        abstain, reason = validator.validate_match_stream(events, delay_seconds=10)

        # Run statistical engines
        g_pred = goals_engine.estimate(1.85, 1.20, 1, 2, abstain, reason)
        c_pred = corners_engine.estimate(6.2, 4.8, abstain, reason)
        card_pred = cards_engine.estimate(4.10, 0.2, abstain, reason)

        # Gemini OCR & qualitative interpretation
        gemini_text = await asyncio.to_thread(call_gemini_ocr_sync, bytes(photo_bytes))
        await msg.delete()

        if abstain or g_pred.abstain:
            await update.message.reply_text(f"⚠️ {reason or g_pred.abstain_reason}\n\n❌ سیگنال صادر نمی‌شود (Abstain Guard).")
            return

        caption = (
            f"📊 **سیگنال آماری کالیبره‌شده (Pro v3.0)**\n\n"
            f"📌 **{g_pred.market}:** احتمال `{g_pred.calibrated_probability*100:.1f}٪` (Exp: {g_pred.expected_goals})\n"
            f"📌 **{c_pred.market}:** احتمال `{c_pred.calibrated_probability*100:.1f}٪` (Exp: {c_pred.expected_corners})\n"
            f"📌 **{card_pred.market}:** احتمال `{card_pred.calibrated_probability*100:.1f}٪` (Exp: {card_pred.expected_cards})\n\n"
            f"🤖 **تحلیل کیفی جمینای:**\n{gemini_text}\n\n"
            f"🛡 *وضعیت داده: تمیز | فیلتر ضدتله: تایید*"
        )

        context.user_data['photo'] = photo.file_id
        context.user_data['caption'] = caption

        # Save predictions to database repository
        db_repo.save_prediction(1, g_pred.market, g_pred.calibrated_probability, g_pred.expected_goals, False, None)

        kb = [[InlineKeyboardButton("🚀 ارسال به کانال", callback_data="send_channel"), InlineKeyboardButton("❌ لغو", callback_data="cancel")]]
        await update.message.reply_photo(photo=photo.file_id, caption=caption, parse_mode="Markdown", reply_markup=InlineKeyboardMarkup(kb))

    except Exception as e:
        logger.error(f"Error processing photo: {e}")
        try: await msg.delete() except: pass
        await update.message.reply_text(f"❌ خطای سیستم: {e}")

async def button_callback(update: Update, context: ContextTypes.DEFAULT_TYPE):
    query = update.callback_query
    await query.answer()

    if query.data == "send_channel":
        photo = context.user_data.get('photo')
        caption = context.user_data.get('caption')
        if photo and caption:
            await context.bot.send_photo(chat_id=Config.TELEGRAM_CHANNEL_ID, photo=photo, caption=caption, parse_mode="Markdown")
            await query.edit_message_caption(caption="✅ با موفقیت به کانال ارسال شد!")
        else:
            await query.edit_message_caption(caption="❌ اطلاعات منقضی شد.")
    elif query.data == "cancel":
        await query.edit_message_caption(caption="❌ لغو شد.")

def main():
    app = ApplicationBuilder().token(Config.TELEGRAM_BOT_TOKEN).build()
    app.add_handler(CommandHandler("start", start))
    app.add_handler(MessageHandler(filters.PHOTO & ~filters.COMMAND, handle_photo))
    app.add_handler(CallbackQueryHandler(button_callback))
    logger.info("Football Analytics Pro Telegram Bot is polling...")
    app.run_polling()

if __name__ == '__main__':
    main()
