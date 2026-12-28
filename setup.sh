#!/bin/bash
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
