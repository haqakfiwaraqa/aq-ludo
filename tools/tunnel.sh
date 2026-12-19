#!/bin/bash
# يشغّل اللعبة + لينك عام مؤقت (بدون حساب) ويطبع اللينك
cd "$(dirname "$0")/.."
pkill -f "node server.js" >/dev/null 2>&1; sleep 0.4
(setsid nohup node server.js > /tmp/srv.log 2>&1 &)
sleep 1.4
curl -s -o /dev/null -w "local=%{http_code}\n" http://localhost:4173/
[ -x /tmp/cloudflared ] || { curl -sL -o /tmp/cloudflared https://github.com/cloudflare/cloudflared/releases/latest/download/cloudflared-linux-amd64 && chmod +x /tmp/cloudflared; }
pkill -f "cloudflared tunnel" >/dev/null 2>&1; sleep 0.3
(cd /tmp && setsid nohup ./cloudflared tunnel --url http://localhost:4173 --no-autoupdate > /tmp/tun.log 2>&1 &)
for i in $(seq 1 20); do
  URL=$(grep -o "https://[a-z0-9-]*\.trycloudflare\.com" /tmp/tun.log | head -1)
  [ -n "$URL" ] && break
  sleep 1
done
echo "PUBLIC=$URL"
