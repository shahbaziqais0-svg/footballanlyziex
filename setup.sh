#!/bin/bash
clear
echo "=================================================="
echo "  Football Statistical Bot - Native Python Setup  "
echo "=================================================="
echo ""

# 1. Check Python 3
if ! command -v python3 &> /dev/null; then
    echo "[+] در حال نصب Python3..."
    apt-get update && apt-get install -y python3 python3-pip python3-venv
fi

# 2. Create virtual environment
if [ ! -d "venv" ]; then
    echo "[+] در حال ایجاد محیط مجازی پایتون (venv)..."
    python3 -m venv venv
fi

echo "[+] در حال فعال‌سازی محیط مجازی و نصب پکیج‌ها..."
source venv/bin/activate
pip install --upgrade pip
pip install -r requirements.txt

# 3. Handle .env configuration
if [ -f .env ]; then
    echo "[✓] فایل تنظیمات (.env) از قبل موجود است. توکن‌ها حفظ شدند."
else
    echo "لطفاً اطلاعات زیر را برای اتصال ربات وارد کنید (فقط یک‌بار برای همیشه):"
    echo ""
    read -p "1. Enter your Telegram Bot Token (@BotFather): " BOT_TOKEN
    read -p "2. Enter your Telegram Channel ID (e.g. @MyChannel): " CHANNEL_ID
    read -p "3. Enter your Telegram Admin User ID (numbers): " ADMIN_ID
    read -p "4. Enter your Google Gemini API Key: " GEMINI_KEY

    cat << EOT > .env
TELEGRAM_BOT_TOKEN="$BOT_TOKEN"
TELEGRAM_CHANNEL_ID="$CHANNEL_ID"
ADMIN_USER_ID="$ADMIN_ID"
GEMINI_API_KEY="$GEMINI_KEY"
DATABASE_URL="sqlite:///football_analytics.db"
EOT
    echo "[+] فایل .env ساخته شد."
fi

# 4. Start bot in background
pkill -f "telegram_bot.py" 2>/dev/null
echo "[+] در حال اجرای ربات در پس‌زمینه (Native Python)..."
nohup python3 bot/telegram_bot.py > bot.log 2>&1 &

echo ""
echo "=================================================="
echo "✅ ربات با موفقیت و به صورت بومی (بدون نیاز به داکر) روی سرور ران شد!"
echo "برای مدیریت از دستور زیر استفاده کنید:"
echo "./manager.sh"
echo "=================================================="
