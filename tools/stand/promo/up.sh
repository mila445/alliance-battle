# ./up.sh порт — свежая копия со съёмочными базами
cd /home/claude/dev; P=$1; fuser -k $P/tcp >/dev/null 2>&1; sleep 1
(PORT=$P SHOW=0 setsid node server.mjs > s$P.log 2>&1 &); sleep 4; PORT=$P python3 promo/stage.py; sed "s/8080/$P/g" /tmp/gs.py > /tmp/gs$P.py; sed "s/from gs /from gs$P /" /tmp/snow.py > /tmp/snow$P.py; python3 /tmp/snow$P.py
