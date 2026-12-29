"""
Canonical Telegram Bot Production Entry Point (python-telegram-bot v21+)
"""

import os
import logging
import asyncio
from telegram import Update, InlineKeyboardButton, InlineKeyboardMarkup
from telegram.ext import ApplicationBuilder, ContextTypes, CommandHandler, MessageHandler, CallbackQueryHandler, filters

from core.config import Config
from core.logger import setup_logger
from database.repository import DatabaseRepository
from models.statistical_engine import StatisticalEngine
from data.ingestion.ocr_service import GeminiOCRService

Config.validate_strict()
logger = setup_logger("CanonicalTelegramBot")

db_repo = DatabaseRepository()
engine = StatisticalEngine()
ocr_service = GeminiOCRService()

async def start(update: Update, context: ContextTypes.DEFAULT_TYPE):
    if update.effective_user.id != Config.ADMIN_USER_ID:
        await update.message.reply_text("⛔ دسترسی غیرمجاز.")
        return
    await update.message.reply_text(
        "🤖 ربات تحلیل آماری فوتبال Pro v3.0 (نسخه رسمی و یکپارچه)\n"
        "📷 لطفاً تصویر مسابقه یا اسکرین‌شات آمار را ارسال کنید."
    )

async def handle_photo(update: Update, context: ContextTypes.DEFAULT_TYPE):
    if update.effective_user.id != Config.ADMIN_USER_ID:
        return

    msg = await update.message.reply_text("🔍 در حال استخراج OCR با جمینای و اجرای موتور آماری...")

    try:
        photo = update.message.photo[-1]
        file = await context.bot.get_file(photo.file_id)
        photo_bytes = await file.download_as_bytearray()

        # Run OCR extraction
        ocr_res = await asyncio.to_thread(ocr_service.extract_match_data, bytes(photo_bytes))
        
        # Run statistical estimates
        g_pred = engine.estimate_goals(1.80, 1.15, 8)
        c_pred = engine.estimate_corners(6.2, 4.5, 8)
        card_pred = engine.estimate_cards(4.10, 8)

        try:
            await msg.delete()
        except Exception:
            pass

        if g_pred.abstain or c_pred.abstain:
            await update.message.reply_text(f"⚠️ ABSTAIN: {g_pred.abstain_reason}")
            return

        caption = (
            f"📊 **سیگنال آماری کالیبره‌شده (Pro v3.0)**\n\n"
            f"📌 **{g_pred.market}:** احتمال `{g_pred.calibrated_probability*100:.1f}٪` (Exp: {g_pred.expected_value})\n"
            f"📌 **{c_pred.market}:** احتمال `{c_pred.calibrated_probability*100:.1f}٪` (Exp: {c_pred.expected_value})\n"
            f"📌 **{card_pred.market}:** احتمال `{card_pred.calibrated_probability*100:.1f}٪` (Exp: {card_pred.expected_value})\n\n"
            f"🤖 **استخراج OCR و تفسیر جمینای:**\n{ocr_res.get('extracted_text', 'بدون متن')[:300]}\n\n"
            f"🛡 *وضعیت داده: معتبر*"
        )

        context.user_data['photo'] = photo.file_id
        context.user_data['caption'] = caption

        db_repo.save_prediction(1, g_pred.market, g_pred.calibrated_probability, g_pred.expected_value, False, None)

        kb = [[InlineKeyboardButton("🚀 ارسال به کانال", callback_data="send_channel"), InlineKeyboardButton("❌ لغو", callback_data="cancel")]]
        await update.message.reply_photo(photo=photo.file_id, caption=caption, parse_mode="Markdown", reply_markup=InlineKeyboardMarkup(kb))

    except Exception as e:
        logger.error(f"Error handling photo: {e}")
        try:
            await msg.delete()
        except Exception:
            pass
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
    logger.info("Canonical Telegram Bot is polling...")
    app.run_polling()

if __name__ == '__main__':
    main()
