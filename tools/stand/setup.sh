#!/bin/bash
# Разворачивает тестовый стенд: копия игры с настоящим сервером в памяти. Репозиторий должен лежать в /home/claude/ab.
set -e
S="$(cd "$(dirname "$0")" && pwd)"; mkdir -p /home/claude/dev
cp -r "$S/server.mjs" "$S/promo" "$S/perf" /home/claude/dev/; cp "$S"/tmp/*.py /tmp/; chmod +x /home/claude/dev/promo/up.sh
python3 -c 'import playwright,PIL' 2>/dev/null || pip install --break-system-packages -q playwright pillow
ls /opt/pw-browsers/chromium-*/chrome-linux*/chrome >/dev/null 2>&1 || echo 'Нет Chromium в /opt/pw-browsers: поставить npx playwright install chromium и поправить путь exe в скриптах'
echo 'Готово: cd /home/claude/dev; promo/up.sh 8080'
