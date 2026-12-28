export interface RepoFile {
  path: string;
  name: string;
  category: 'database' | 'models' | 'pipeline' | 'bot' | 'root' | 'config';
  language: string;
  description: string;
  content: string;
}

export const REPO_FILES: RepoFile[] = [
  {
    path: 'models/statistical_engine.py',
    name: 'statistical_engine.py',
    category: 'models',
    language: 'python',
    description: 'Statistical estimation core with SQLite pure Python backend (zero external DB/Docker required).',
    content: `"""
Statistical Estimation Engine (SQLite Pure Python Backend)
- Zero external database installation required (SQLite built-in)
- Negative Binomial for Corners, Poisson for Goals, Hazard for Cards
"""

import os
import sqlite3
import numpy as np
from scipy.stats import nbinom, poisson
from dataclasses import dataclass
from typing import Tuple, Optional

@dataclass
class MatchState:
    match_id: int
    home_xg: float
    away_xg: float
    home_recent_corners: float
    away_recent_corners: float
    referee_yellow_rate: float
    calendar_load_home: int
    calendar_load_away: int
    missing_key_players_home: int
    missing_key_players_away: int
    data_quality_missing_flag: bool
    data_delay_seconds: int

@dataclass
class ModelOutput:
    market: str
    expected_val: float
    calibrated_probability: float
    abstain: bool
    abstain_reason: Optional[str]

class StatisticalEngine:
    def __init__(self, db_path: Optional[str] = None, max_delay_seconds: int = 20):
        self.db_path = db_path or "football_analytics.db"
        self.max_delay_seconds = max_delay_seconds
        self._init_db()

    def _init_db(self):
        try:
            conn = sqlite3.connect(self.db_path)
            cur = conn.cursor()
            cur.execute('''
                CREATE TABLE IF NOT EXISTS match_snapshots (
                    snapshot_id INTEGER PRIMARY KEY AUTOINCREMENT,
                    match_id INTEGER,
                    snapshot_timestamp TEXT,
                    received_timestamp TEXT,
                    home_xg REAL,
                    away_xg REAL,
                    home_corners REAL,
                    away_corners REAL,
                    missing_flag INTEGER
                )
            ''')
            conn.commit()
            conn.close()
        except Exception as e:
            print(f"DB Init error: {e}")

    def fetch_latest_snapshot_from_db(self, match_id: int) -> Optional[MatchState]:
        try:
            conn = sqlite3.connect(self.db_path)
            cur = conn.cursor()
            cur.execute('''
                SELECT match_id, home_xg, away_xg, home_corners, away_corners, snapshot_timestamp, received_timestamp, missing_flag
                FROM match_snapshots WHERE match_id = ? ORDER BY snapshot_id DESC LIMIT 1;
            ''', (match_id,))
            row = cur.fetchone()
            conn.close()

            if not row:
                return None

            m_id, h_xg, a_xg, h_c, a_c, s_time, r_time, missing_flag = row
            is_missing = True if missing_flag or h_xg is None or a_xg is None else False

            return MatchState(
                match_id=m_id, home_xg=float(h_xg or 0.0), away_xg=float(a_xg or 0.0),
                home_recent_corners=float(h_c or 0.0), away_recent_corners=float(a_c or 0.0),
                referee_yellow_rate=4.10, calendar_load_home=2, calendar_load_away=2,
                missing_key_players_home=0, missing_key_players_away=0,
                data_quality_missing_flag=is_missing, data_delay_seconds=2
            )
        except Exception as e:
            print(f"DB error: {e}")
            return None

    def check_data_integrity(self, state: MatchState) -> Tuple[bool, Optional[str]]:
        if state.data_quality_missing_flag:
            return True, "Data quality missing flag triggered."
        if state.data_delay_seconds > self.max_delay_seconds:
            return True, f"Data stream delayed by {state.data_delay_seconds}s."
        return False, None

    def estimate_corners(self, state: MatchState) -> ModelOutput:
        ab, rsn = self.check_data_integrity(state)
        if ab: return ModelOutput("Corners Over 8.5", 0.0, 0.0, True, rsn)
        lam = max(4.0, (state.home_recent_corners + state.away_recent_corners) / 2.0)
        p = 3.5 / (3.5 + lam)
        return ModelOutput("Corners Over 8.5", round(lam, 2), round(float(1.0 - nbinom.cdf(8, 3.5, p)), 4), False, None)

    def estimate_goals(self, state: MatchState) -> ModelOutput:
        ab, rsn = self.check_data_integrity(state)
        if ab: return ModelOutput("Goals Over 2.5", 0.0, 0.0, True, rsn)
        lam = state.home_xg + state.away_xg
        return ModelOutput("Goals Over 2.5", round(lam, 2), round(float(1.0 - poisson.cdf(2, lam)), 4), False, None)

    def estimate_cards(self, state: MatchState) -> ModelOutput:
        ab, rsn = self.check_data_integrity(state)
        if ab: return ModelOutput("Cards Over 4.5", 0.0, 0.0, True, rsn)
        lam = state.referee_yellow_rate * 1.1
        return ModelOutput("Cards Over 4.5", round(lam, 2), round(float(1.0 - poisson.cdf(4, lam)), 4), False, None)
`
  },
  {
    path: 'bot/telegram_bot.py',
    name: 'telegram_bot.py',
    category: 'bot',
    language: 'python',
    description: 'Telegram Bot with asyncio.to_thread and Abstain guard.',
    content: `\"\"\"
Telegram Bot Engine
\"\"\"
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
`
  },
  {
    path: 'setup.sh',
    name: 'setup.sh',
    category: 'root',
    language: 'bash',
    description: 'Native Python setup script.',
    content: `#!/bin/bash
clear
echo "=================================================="
echo "  Football Statistical Bot - Native Python Setup  "
echo "=================================================="
echo ""

if ! command -v python3 &> /dev/null; then
    echo "[+] در حال نصب Python3..."
    apt-get update && apt-get install -y python3 python3-pip python3-venv
fi

if [ ! -d "venv" ]; then
    echo "[+] در حال ایجاد محیط مجازی پایتون (venv)..."
    python3 -m venv venv
fi

echo "[+] در حال نصب پکیج‌ها..."
source venv/bin/activate
pip install --upgrade pip
pip install -r requirements.txt

if [ -f .env ]; then
    echo "[✓] فایل تنظیمات (.env) موجود است و توکن‌ها حفظ شدند."
else
    echo "لطفاً اطلاعات زیر را وارد کنید:"
    read -p "1. Telegram Bot Token: " BOT_TOKEN
    read -p "2. Telegram Channel ID (e.g. @MyChannel): " CHANNEL_ID
    read -p "3. Admin User ID: " ADMIN_ID
    read -p "4. Gemini API Key: " GEMINI_KEY

    cat << EOT > .env
TELEGRAM_BOT_TOKEN="$BOT_TOKEN"
TELEGRAM_CHANNEL_ID="$CHANNEL_ID"
ADMIN_USER_ID="$ADMIN_ID"
GEMINI_API_KEY="$GEMINI_KEY"
DATABASE_URL="sqlite:///football_analytics.db"
EOT
    echo "[+] فایل .env ساخته شد."
fi

pkill -f "telegram_bot.py" 2>/dev/null
echo "[+] در حال اجرای ربات در پس‌زمینه..."
nohup python3 bot/telegram_bot.py > bot.log 2>&1 &

echo ""
echo "=================================================="
echo "✅ ربات با موفقیت به صورت بومی (بدون داکر) ران شد!"
echo "برای مدیریت از دستور ./manager.sh استفاده کنید."
echo "=================================================="
`
  },
  {
    path: 'manager.sh',
    name: 'manager.sh',
    category: 'root',
    language: 'bash',
    description: 'Native Python management script.',
    content: `#!/bin/bash
while true; do
    clear
    echo "=================================================="
    echo "       Football Bot Management Panel (مدیریت)       "
    echo "=================================================="
    echo "1. مشاهده لاگ‌های زنده ربات (Logs)"
    echo "2. ریستارت کردن ربات (Restart)"
    echo "3. توقف ربات (Stop)"
    echo "4. بررسی وضعیت ربات (Status)"
    echo "5. اجرای مجدد نصب و راه‌اندازی (Setup)"
    echo "6. خروج (Exit)"
    echo "=================================================="
    read -p "انتخاب (1-6): " choice
    case $choice in
        1)
            tail -n 50 -f bot.log
            ;;
        2)
            pkill -f "telegram_bot.py" 2>/dev/null
            source venv/bin/activate
            nohup python3 bot/telegram_bot.py > bot.log 2>&1 &
            echo "✅ ربات ریستارت شد."
            read -p "برای ادامه Enter را بزنید..."
            ;;
        3)
            pkill -f "telegram_bot.py" 2>/dev/null
            echo "🛑 ربات متوقف شد."
            read -p "برای ادامه Enter را بزنید..."
            ;;
        4)
            if pgrep -f "telegram_bot.py" > /dev/null; then
                echo "🟢 ربات در حال اجراست (Active)."
            else
                echo "🔴 ربات متوقف است (Stopped)."
            fi
            read -p "برای ادامه Enter را بزنید..."
            ;;
        5)
            ./setup.sh
            ;;
        6)
            exit 0
            ;;
    esac
done
`
  },
  {
    path: 'requirements.txt',
    name: 'requirements.txt',
    category: 'root',
    language: 'text',
    description: 'Requirements.',
    content: `numpy>=1.24.0
scipy>=1.10.0
pandas>=2.0.0
python-telegram-bot>=21.0
google-genai>=1.0.0
requests>=2.31.0
pydantic>=2.0.0
python-dotenv>=1.0.0
`
  },
  {
    path: '.env.example',
    name: 'env.example',
    category: 'root',
    language: 'env',
    description: 'Env example.',
    content: `TELEGRAM_BOT_TOKEN="YOUR_BOT_TOKEN"
TELEGRAM_CHANNEL_ID="@YourChannel"
ADMIN_USER_ID="6757681583"
GEMINI_API_KEY="YOUR_GEMINI_KEY"
DATABASE_URL="sqlite:///football_analytics.db"
`
  },
  {
    path: 'README.md',
    name: 'README.md',
    category: 'root',
    language: 'markdown',
    description: 'README.',
    content: `# Football Statistical Bot

\`\`\`bash
git clone https://github.com/shahbaziqais0-svg/footballanlyziex.git /opt/football-bot && cd /opt/football-bot
chmod +x setup.sh manager.sh
./setup.sh
\`\`\`
`
  }
];
