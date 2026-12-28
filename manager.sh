#!/bin/bash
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
        *)
            echo "❌ گزینه نامعتبر."
            sleep 2
            ;;
    esac
done
