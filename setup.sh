#!/bin/bash
clear
echo "=================================================="
echo "  Football Analytics Engine - Production Setup v3.0 "
echo "=================================================="
echo ""

# 1. Check Python 3 and venv
if ! command -v python3 &> /dev/null; then
    echo "[+] Installing Python3 & venv..."
    apt-get update && apt-get install -y python3 python3-pip python3-venv postgresql-client
fi

if [ ! -d "venv" ]; then
    echo "[+] Creating Python virtual environment (venv)..."
    python3 -m venv venv
fi

echo "[+] Upgrading pip and installing Python requirements..."
source venv/bin/activate
pip install --upgrade pip
pip install -r requirements.txt

# 2. Handle persistent .env configuration
if [ -f .env ]; then
    echo "[✓] Environment file (.env) already exists. Tokens preserved."
else
    echo "Please enter your production credentials (saved securely for permanent use):"
    echo ""
    read -p "1. Telegram Bot Token (@BotFather): " BOT_TOKEN
    read -p "2. Telegram Channel ID (e.g. @MyChannel): " CHANNEL_ID
    read -p "3. Admin User ID (numbers): " ADMIN_ID
    read -p "4. Google Gemini API Key: " GEMINI_KEY
    read -p "5. PostgreSQL / SQLite Database URL [sqlite:///football_analytics.db]: " DB_URL
    DB_URL=${DB_URL:-sqlite:///football_analytics.db}

    cat << EOT > .env
TELEGRAM_BOT_TOKEN="$BOT_TOKEN"
TELEGRAM_CHANNEL_ID="$CHANNEL_ID"
ADMIN_USER_ID="$ADMIN_ID"
GEMINI_API_KEY="$GEMINI_KEY"
DATABASE_URL="$DB_URL"
EOT
    echo "[+] Production .env file successfully created."
fi

# 3. Create systemd service for persistent background process
SERVICE_FILE="/etc/systemd/system/football-bot.service"
CURRENT_DIR=$(pwd)

echo "[+] Configuring systemd service for Telegram Bot..."
cat << EOT > football-bot.service
[Unit]
Description=Football Statistical Analysis Telegram Bot (Production)
After=network.target postgresql.service

[Service]
Type=simple
User=root
WorkingDirectory=$CURRENT_DIR
ExecStart=$CURRENT_DIR/venv/bin/python backend/telegram_bot.py
Restart=always
RestartSec=10
EnvironmentFile=$CURRENT_DIR/.env

[Install]
WantedBy=multi-user.target
EOT

if [ -d "/etc/systemd/system" ]; then
    cp football-bot.service $SERVICE_FILE
    systemctl daemon-reload
    systemctl enable football-bot
    systemctl restart football-bot
    echo "[+] systemd service 'football-bot' enabled and started."
else
    # Fallback to nohup if systemd is not available (e.g. Termux or containers)
    pkill -f "telegram_bot.py" 2>/dev/null
    nohup venv/bin/python backend/telegram_bot.py > bot.log 2>&1 &
    echo "[+] Bot started in background via nohup."
fi

echo ""
echo "=================================================="
echo "✅ Production setup completed successfully!"
echo "Use ./manager.sh to monitor, restart, or check status."
echo "=================================================="
