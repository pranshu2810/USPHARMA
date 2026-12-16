#!/usr/bin/env bash
set -euo pipefail

echo "=== USA Pharma Oracle Cloud Always Free Setup ==="

# 1. Install Docker Engine & Docker Compose plugin on Ubuntu if missing
if ! command -v docker >/dev/null 2>&1; then
  echo "Installing Docker..."
  sudo apt-get update -y
  sudo apt-get install -y ca-certificates curl gnupg openssl
  sudo install -m 0755 -d /etc/apt/keyrings
  curl -fsSL https://download.docker.com/linux/ubuntu/gpg | sudo gpg --dearmor -o /etc/apt/keyrings/docker.gpg
  sudo chmod a+r /etc/apt/keyrings/docker.gpg
  echo \
    "deb [arch=$(dpkg --print-architecture) signed-by=/etc/apt/keyrings/docker.gpg] https://download.docker.com/linux/ubuntu \
    $(. /etc/os-release && echo "$VERSION_CODENAME") stable" | \
    sudo tee /etc/apt/sources.list.d/docker.list >/dev/null
  sudo apt-get update -y
  sudo apt-get install -y docker-ce docker-ce-cli containerd.io docker-buildx-plugin docker-compose-plugin
  sudo usermod -aG docker "$USER" || true
fi

# 2. Open ports 80 and 443 in Oracle Ubuntu firewall (iptables + ufw)
echo "Opening HTTP (80) and HTTPS (443) firewall rules..."
if command -v ufw >/dev/null 2>&1 && sudo ufw status | grep -q "Status: active"; then
  sudo ufw allow 80/tcp
  sudo ufw allow 443/tcp
fi

if ! sudo iptables -C INPUT -p tcp --dport 80 -j ACCEPT >/dev/null 2>&1; then
  sudo iptables -I INPUT 6 -m state --state NEW -p tcp --dport 80 -j ACCEPT || true
fi
if ! sudo iptables -C INPUT -p tcp --dport 443 -j ACCEPT >/dev/null 2>&1; then
  sudo iptables -I INPUT 6 -m state --state NEW -p tcp --dport 443 -j ACCEPT || true
fi
if command -v netfilter-persistent >/dev/null 2>&1; then
  sudo netfilter-persistent save || true
fi

# 3. Generate .env and .env.production with fresh cryptographic secrets if not present
if [ ! -f .env.production ]; then
  PG_PASS=$(openssl rand -hex 20)
  AUTH_SECRET=$(openssl rand -hex 32)
  PUBLIC_IP=$(curl -s --max-time 4 https://checkip.amazonaws.com || echo "127.0.0.1")

  cat > .env <<EOF
POSTGRES_USER=usapharma
POSTGRES_PASSWORD=${PG_PASS}
POSTGRES_DB=usapharma_prod
SITE_ADDRESS=:80
EOF

  cat > .env.production <<EOF
APP_ENV="production"
NODE_ENV="production"
DATABASE_URL="postgresql://usapharma:${PG_PASS}@postgres:5432/usapharma_prod?schema=public"

# Replace http://${PUBLIC_IP} with https://usapharma.co.in once DNS A record points to this VM
NEXT_PUBLIC_SITE_URL="http://${PUBLIC_IP}"
ALLOWED_ORIGINS="http://${PUBLIC_IP}"

AUTH_TOKEN_SECRET="${AUTH_SECRET}"
SESSION_COOKIE_NAME="usa_pharma_session"
SESSION_TTL_HOURS="12"
FORCE_SECURE_COOKIES="false"
FORCE_INSECURE_LOCAL_COOKIES="true"
FORCE_STRICT_SECRETS="true"

# Configure Resend or SMTP credentials for live email invites, OTPs & password resets
EMAIL_PROVIDER="console"
EMAIL_FROM="USA Pharma <noreply@usapharma.co.in>"
EMAIL_REPLY_TO="usapharma07@gmail.com"
ADMIN_ALERT_EMAIL="usapharma07@gmail.com"
RESEND_API_KEY=""

UPLOAD_STORAGE_DIR="/app/storage/uploads"
BACKUP_STORAGE_DIR="/app/storage/backups"
BACKUP_RETENTION_DAYS="30"

NEXT_PUBLIC_GA_MEASUREMENT_ID=""
NEXT_PUBLIC_GSC_VERIFICATION=""
EOF

  echo "Created .env and .env.production for initial access at http://${PUBLIC_IP}"
  echo "IMPORTANT: When your domain points to ${PUBLIC_IP}, update SITE_ADDRESS in .env to 'usapharma.co.in, www.usapharma.co.in',"
  echo "set NEXT_PUBLIC_SITE_URL='https://usapharma.co.in', ALLOWED_ORIGINS='https://usapharma.co.in,https://www.usapharma.co.in',"
  echo "FORCE_SECURE_COOKIES='true', FORCE_INSECURE_LOCAL_COOKIES='false', and add your RESEND_API_KEY in .env.production."
fi

echo "Building and starting USA Pharma Docker stack..."
sudo docker compose up -d --build

echo ""
echo "=== Setup Complete ==="
echo "Check health: curl -s http://127.0.0.1:3000/api/health"
echo "Create your live Admin account:"
echo "  sudo docker compose exec -e BOOTSTRAP_ADMIN_EMAIL='your@email.com' -e BOOTSTRAP_ADMIN_PASSWORD='Strong#Password2026' web npm run db:bootstrap-admin"
