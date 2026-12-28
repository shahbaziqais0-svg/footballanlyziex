#!/bin/bash
# ====================================================================
# Football Analytics Pro — Automated Installation Wizard (install.sh)
# ====================================================================

set -e

RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
NC='\033[0m' # No Color

echo -e "${GREEN}====================================================${NC}"
echo -e "${GREEN}    Football Analytics Pro — Installation Wizard    ${NC}"
echo -e "${GREEN}====================================================${NC}"

# 1. Check root or sudo privileges
if [ "$EUID" -ne 0 ]; then
  echo -e "${YELLOW}[!] Warning: Running without root privileges. Some systemd features might need sudo.${NC}"
fi

# 2. Check Ubuntu / Linux environment
echo -e "\n${YELLOW}[*] Checking system environment...${NC}"
if command -v lsb_release &> /dev/null; then
    lsb_release -a
fi

# 3. Check Python 3 and venv
echo -e "\n${YELLOW}[*] Checking Python 3...${NC}"
if ! command -v python3 &> /dev/null; then
    echo "[+] Installing Python3 and python3-venv..."
    apt-get update && apt-get install -y python3 python3-pip python3-venv libpq-dev build-essential
else
    echo -e "${GREEN}[✓] Python 3 is installed: $(python3 --version)${NC}"
fi

# 4. Create virtual environment
if [ ! -d "venv" ]; then
    echo -e "\n${YELLOW}[*] Creating Python virtual environment...${NC}"
    python3 -m venv venv
fi

echo -e "\n${YELLOW}[*] Installing dependencies from requirements.txt...${NC}"
source venv/bin/activate
pip install --upgrade pip
pip install -r requirements.txt

# 5. Setup Wizard for Credentials (.env)
echo -e "\n${GREEN}====================================================${NC}"
echo -e "${GREEN}       Setup Wizard & Credential Validation         ${NC}"
echo -e "${GREEN}====================================================${NC}"

if [ -f .env ]; then
    echo -e "${YELLOW}[!] Existing .env file found. Preserving current settings.${NC}"
else
    read -p "Enter Telegram Bot Token: " BOT_TOKEN
    read -p "Enter Telegram Admin Numeric ID: " ADMIN_ID
    read -p "Enter Telegram Channel ID [@FootballSignalsChannel]: " CHANNEL_ID
    CHANNEL_ID=${CHANNEL_ID:-@FootballSignalsChannel}
    read -p "Enter Google Gemini API Key: " GEMINI_KEY
    read -p "Database URL [sqlite:///football_analytics.db]: " DB_URL
    DB_URL=${DB_URL:-sqlite:///football_analytics.db}

    # Validate Telegram Bot Token using getMe API
    echo -e "\n${YELLOW}[*] Validating Telegram Bot Token via getMe API...${NC}"
    BOT_CHECK=$(curl -s "https://api.telegram.org/bot${BOT_TOKEN}/getMe")
    if echo "$BOT_CHECK" | grep -q '"ok":true'; then
        BOT_NAME=$(echo "$BOT_CHECK" | grep -o '"username":"[^"]*"' | head -1)
        echo -e "${GREEN}[✓] Telegram Bot Token is valid! Bot username: $BOT_NAME${NC}"
    else
        echo -e "${RED}[✗] Invalid Telegram Bot Token! Please check your token.${NC}"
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
    echo -e "${GREEN}[✓] .env file successfully created and secured (chmod 600).${NC}"
fi

# 6. Initialize database tables
echo -e "\n${YELLOW}[*] Initializing Database Repository...${NC}"
python3 -c "from database.repository import DatabaseRepository; repo = DatabaseRepository(); print('DB Test:', repo.test_connection())"

# 7. Setup systemd service
SERVICE_PATH="/etc/systemd/system/football-bot.service"
CURRENT_DIR=$(pwd)

echo -e "\n${YELLOW}[*] Installing systemd background daemon...${NC}"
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
    echo -e "${GREEN}[✓] systemd service 'football-bot' is active and running.${NC}"
else
    pkill -f "bot/main.py" 2>/dev/null
    nohup venv/bin/python bot/main.py > logs/bot.log 2>&1 &
    echo -e "${GREEN}[✓] Bot started in background via nohup.${NC}"
fi

echo -e "\n${GREEN}====================================================${NC}"
echo -e "${GREEN}   Installation Complete! Use './football' to manage.  ${NC}"
echo -e "${GREEN}====================================================${NC}"
