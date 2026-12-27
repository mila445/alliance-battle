# Как продолжить в новом чате

Порядок чтения: этот файл → хвост `NOTES.md` (последние 60 строк) → `MAP.md` по мере надобности.

## Где что
- Клиент `js/*.js`, стили `command.css` и `theme.css`; правила и числа `domain/engine.mjs` (CONFIG), карта `domain/region.mjs`; сервер `server/*` (Cloudflare Worker + Durable Objects). Новый файл в js добавить в `MODULES` в `index.html`.
- Сайт https://mila445.github.io/alliance-battle/?base=2 · бот @AllianceBattleGameBot.

## Выкладка
- `git add -A; git commit; git fetch; git rebase origin/main; git push origin HEAD:main`. Сайт обновляется за 1,5 минуты. Правки `server/**` и `domain/**` сами выкладывают Worker («Deploy server», итог в `test-results/server.txt`).
- «Browser test» идёт ~9 минут, итог в `test-results/report.json` (110 проверок). Изредка пик отрисовки карты на слабой графике выходит ~359 при норме 300: это случайность, перезапустить.
- «pages build» со статусом cancelled — нормально, если следующая сборка прошла.

## Проверки до выкладки
- `for t in base gateway telegram views winter-leak statues shaders device desert; do node --no-warnings tests/$t.mjs; done`
- Случайные запросы: `SEED=3 STEPS=2500 node --no-warnings tests/fuzz.mjs` (ещё LOSSY и EVIL — доли от 0 до 1).
- Стенд: `bash tools/stand/setup.sh`, затем `cd /home/claude/dev; promo/up.sh 8080` (тяжёлая база 30 уровня, гость player0001). Остановить: `fuser -k 8080/tcp`.
- Скрипты стенда в /tmp, запуск `python3 /tmp/имя.py качество зима ночь` (medium 1 0): mv — перенос зданий, rl — окно атаки, buy — покупка статуэтки, intro — заставка, cut — снимок здания без фона, late — опоздавшие стили, stress — плавность. Время входа: `python3 perf/boot2.py 8080 low 0 4 1`.

## Нельзя
- Токены, пароли, ключи и данные игроков в коде, журналах, тестах. Репозиторий открытый.
- Трогать `CONFIG.LAUNCH`: его включает только Кун.
- Показывать зиму обычным игрокам, пока Кун сам её не включил.
- Отдавать клиенту чужие ключи хранилища (tg:…).
- Нагрузочные проверки на живом сервере: только на копии.
- Менять текущие звуки. Терять плавность.
