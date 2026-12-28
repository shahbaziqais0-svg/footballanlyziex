#!/bin/bash

while true; do
    clear
    echo "=================================================="
    echo "   Football Analytics Production Management Panel  "
    echo "=================================================="
    echo "1. View Live Bot Logs (سیستم و لاگ ربات)"
    echo "2. Restart Bot Service (ریستارت سرویس)"
    echo "3. Stop Bot Service (توقف سرویس)"
    echo "4. Check Systemd Status (بررسی وضعیت سرویس)"
    echo "5. Re-run Setup (اجرای مجدد نصب)"
    echo "6. Exit (خروج)"
    echo "=================================================="
    read -p "Select option (1-6): " choice
    case $choice in
        1)
            if [ -f "/etc/systemd/system/football-bot.service" ]; then
                journalctl -u football-bot -n 50 -f
            elif [ -f "bot.log" ]; then
                tail -n 50 -f bot.log
            else
                echo "No logs found."
            fi
            read -p "Press Enter to continue..."
            ;;
        2)
            if systemctl list-units --full --all | grep -q "football-bot.service"; then
                systemctl restart football-bot
                echo "✅ Service restarted via systemd."
            else
                pkill -f "telegram_bot.py" 2>/dev/null
                source venv/bin/activate
                nohup python3 backend/telegram_bot.py > bot.log 2>&1 &
                echo "✅ Bot restarted via nohup."
            fi
            read -p "Press Enter to continue..."
            ;;
        3)
            if systemctl list-units --full --all | grep -q "football-bot.service"; then
                systemctl stop football-bot
                echo "🛑 Service stopped via systemd."
            else
                pkill -f "telegram_bot.py" 2>/dev/null
                echo "🛑 Bot stopped."
            fi
            read -p "Press Enter to continue..."
            ;;
        4)
            if systemctl list-units --full --all | grep -q "football-bot.service"; then
                systemctl status football-bot
            else
                if pgrep -f "telegram_bot.py" > /dev/null; then
                    echo "🟢 Bot is running (nohup)."
                else
                    echo "🔴 Bot is stopped."
                fi
            fi
            read -p "Press Enter to continue..."
            ;;
        5)
            ./setup.sh
            ;;
        6)
            exit 0
            ;;
        *)
            echo "Invalid option."
            sleep 2
            ;;
    esac
done
