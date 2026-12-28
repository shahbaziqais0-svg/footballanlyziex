"""
Telegram Bot Engine
"""
import os
import logging
import asyncio
from telegram import Update, InlineKeyboardButton, InlineKeyboardMarkup
from telegram.ext import ApplicationBuilder, ContextTypes, CommandHandler, MessageHandler, CallbackQueryHandler, filters
from google import genai
from google.genai import types
from models.statistical_engine import StatisticalEngine

logging.basicConfig(format='%(asctime)s - %(levelname)s - %(message)s', level=logging.INFO)
logger = logging.getLogger(__name__)

GEMINI_API_KEY = os.getenv("GEMINI_API_KEY", "")
ai_client = genai.Client(api_key=GEMINI_API_KEY) if GEMINI_API_KEY else None
CHANNEL_ID = os.getenv("TELEGRAM_CHANNEL_ID", "@FootballSignalsChannel")
ADMIN_USER_ID = int(os.getenv("ADMIN_USER_ID", "6757681583"))
engine = StatisticalEngine()

async def start(update: Update, context: ContextTypes.DEFAULT_TYPE):
    if update.effective_user.id != ADMIN_USER_ID: return
    await update.message.reply_text("🤖 ربات تحلیل آماری فوتبال آماده‌ست! عکس بفرستید.")

def call_gemini_sync(photo_bytes: bytes) -> str:
    if not ai_client: return "کلید جمینای تنظیم نشده است."
    try:
        res = ai_client.models.generate_content(
            model='gemini-2.5-flash',
            contents=["تحلیل کیفی کوتاه درباره فشار بازی:", types.Part.from_bytes(data=photo_bytes, mime_type='image/jpeg')]
        )
        return res.text or "بدون پاسخ."
    except Exception as e:
        return f"خطای جمینای: {e}"

async def handle_photo(update: Update, context: ContextTypes.DEFAULT_TYPE):
    if update.effective_user.id != ADMIN_USER_ID: return
    msg = await update.message.reply_text("🔍 در حال پردازش...")
    try:
        photo = update.message.photo[-1]
        file = await context.bot.get_file(photo.file_id)
        photo_bytes = await file.download_as_bytearray()

        state = await asyncio.to_thread(engine.fetch_latest_snapshot_from_db, 1)
        if not state:
            from models.statistical_engine import MatchState
            state = MatchState(1, 1.75, 1.20, 6.0, 4.0, 4.2, 2, 2, 0, 0, False, 4)

        c_out = engine.estimate_corners(state)
        g_out = engine.estimate_goals(state)
        interp = await asyncio.to_thread(call_gemini_sync, bytes(photo_bytes))
        await msg.delete()

        if c_out.abstain or g_out.abstain:
            await update.message.reply_text(f"⚠️ ABSTAIN: {c_out.abstain_reason}")
            return

        caption = f"📊 سیگنال تایید شد\\n{g_out.market}: {g_out.calibrated_probability*100:.1f}٪\\n{c_out.market}: {c_out.calibrated_probability*100:.1f}٪\\n\\n{interp}"
        context.user_data['last_photo'] = photo.file_id
        context.user_data['last_caption'] = caption

        kb = [[InlineKeyboardButton("🚀 ارسال به کانال", callback_data="broadcast")]]
        await update.message.reply_photo(photo=photo.file_id, caption=caption, reply_markup=InlineKeyboardMarkup(kb))
    except Exception as e:
        try: await msg.delete() except: pass
        await update.message.reply_text(f"❌ خطا: {e}")

async def button_callback(update: Update, context: ContextTypes.DEFAULT_TYPE):
    query = update.callback_query
    await query.answer()
    if query.data == "broadcast":
        await context.bot.send_photo(chat_id=CHANNEL_ID, photo=context.user_data.get('last_photo'), caption=context.user_data.get('last_caption'))
        await query.edit_message_caption(caption="✅ ارسال شد!")

def main():
    token = os.getenv("TELEGRAM_BOT_TOKEN", "YOUR_BOT_TOKEN")
    app = ApplicationBuilder().token(token).build()
    app.add_handler(CommandHandler("start", start))
    app.add_handler(MessageHandler(filters.PHOTO & ~filters.COMMAND, handle_photo))
    app.add_handler(CallbackQueryHandler(button_callback))
    print("Native Python Bot running...")
    app.run_polling()

if __name__ == '__main__': main()
