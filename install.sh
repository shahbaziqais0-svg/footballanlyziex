#!/bin/bash
# ====================================================================
# Football Analytics Pro — Production Installation Wizard (install.sh)
# ====================================================================

set -e

GREEN='\033[0;32m'
YELLOW='\033[1;33m'
RED='\033[0;31m'
NC='\033[0m'

echo -e "${GREEN}====================================================${NC}"
echo -e "${GREEN}    Football Analytics Pro — Automated Installer    ${NC}"
echo -e "${GREEN}====================================================${NC}"

# 1. Check Python 3 & venv
if ! command -v python3 &> /dev/null; then
    echo "[+] Installing Python3 and python3-venv..."
    apt-get update && apt-get install -y python3 python3-pip python3-venv curl
fi

if [ ! -d "venv" ]; then
    echo "[+] Creating virtual environment..."
    python3 -m venv venv
fi

echo "[+] Installing Python dependencies..."
source venv/bin/activate
pip install --upgrade pip
pip install -r requirements.txt

# 2. Setup Wizard
if [ -f .env ]; then
    echo -e "${YELLOW}[!] Existing .env file found. Preserving credentials.${NC}"
else
    echo -e "\n${YELLOW}=== Setup Wizard ===${NC}"
    read -p "Enter Telegram Bot Token: " BOT_TOKEN
    read -p "Enter Telegram Admin Numeric ID: " ADMIN_ID
    read -p "Enter Telegram Channel ID [@FootballSignalsChannel]: " CHANNEL_ID
    CHANNEL_ID=${CHANNEL_ID:-@FootballSignalsChannel}
    read -p "Enter Google Gemini API Key: " GEMINI_KEY
    read -p "Database URL [sqlite:///football_analytics.db]: " DB_URL
    DB_URL=${DB_URL:-sqlite:///football_analytics.db}

    # Validate Telegram Bot Token via getMe
    echo "[*] Validating Telegram Bot Token..."
    BOT_CHECK=$(curl -s "https://api.telegram.org/bot${BOT_TOKEN}/getMe")
    if echo "$BOT_CHECK" | grep -q '"ok":true'; then
        echo -e "${GREEN}[✓] Telegram Bot Token is valid!${NC}"
    else
        echo -e "${RED}[✗] Invalid Telegram Bot Token! Aborting installation.${NC}"
        exit 1
    fi

    cat << EOT > .env
TELEGRAM_BOT_TOKEN="$BOT_TOKEN"
TELEGRAM_CHANNEL_ID="$CHANNEL_ID"
ADMIN_USER_ID="$ADMIN_ID"
GEMINI_API_KEY="$GEMINI_KEY"
DATABASE_URL="$DB_URL"
EOT
    chmod 600 .env
    echo -e "${GREEN}[✓] .env created and secured (chmod 600).${NC}"
fi

# 3. Systemd Service Installation
SERVICE_PATH="/etc/systemd/system/football-bot.service"
CURRENT_DIR=$(pwd)

cat << EOT > football-bot.service
[Unit]
Description=Football Analytics Pro Bot
After=network.target

[Service]
Type=simple
User=root
WorkingDirectory=$CURRENT_DIR
ExecStart=$CURRENT_DIR/venv/bin/python bot/main.py
Restart=always
RestartSec=10
EnvironmentFile=$CURRENT_DIR/.env

[Install]
WantedBy=multi-user.target
EOT

if [ -d "/etc/systemd/system" ]; then
    cp football-bot.service $SERVICE_PATH
    systemctl daemon-reload
    systemctl enable football-bot
    systemctl restart football-bot
    echo -e "${GREEN}[✓] systemd service 'football-bot' started successfully.${NC}"
else
    pkill -f "bot/main.py" 2>/dev/null
    nohup venv/bin/python bot/main.py > logs/bot.log 2>&1 &
    echo -e "${GREEN}[✓] Bot started in background via nohup.${NC}"
fi

echo -e "\n${GREEN}====================================================${NC}"
echo -e "${GREEN}   Installation Complete! Use './football' to manage. ${NC}"
echo -e "${GREEN}====================================================${NC}"
