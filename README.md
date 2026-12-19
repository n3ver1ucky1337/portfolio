# Voices — Portfolio

Персональное портфолио **Voices**: Telegram-боты, скрипты, автоматизация и сайты.
Тёмный «техно-HUD» стиль (чёрный / сигнальный красный / бирюзовый / кремовый), три языковые версии (UA / RU / EN) и встроенный музыкальный плеер с автозапуском.

- **UA (основная):** `index.html`
- **RU:** `ru/index.html`
- **EN:** `en/index.html`
- Сайт — статический (чистый HTML / CSS / JS), без сборки и зависимостей. Работает на GitHub Pages.

## Структура

```
portfolio/
├─ index.html          # украинская версия
├─ ru/index.html       # русская версия
├─ en/index.html       # английская версия
├─ style.css           # общие стили
├─ script.js           # навигация, reveal-анимации, счётчики, живая hex-сетка на весь экран, часы, прогресс скролла
├─ presence/
│  ├─ config.js        # настройки статусов Telegram / Discord
│  ├─ presence.js      # опрос Lanyard (Discord) и ntfy.sh (Telegram)
│  └─ heartbeat.ps1    # «пульс» Telegram: шлёт пинг, пока запущен Telegram Desktop
├─ projects/
│  ├─ data.js          # описания проектов (UA/RU/EN), этапы и куски кода
│  └─ projects.js      # окно проекта: подсветка кода, deep-link #project-p01…
├─ music/
│  ├─ tracks.js        # плейлист (правится вручную)
│  ├─ player.js        # логика плеера (HTML5 <audio>)
│  ├─ audio/01.mp3…07.mp3  # локальные аудиофайлы треков
│  └─ covers/01.svg…07.svg  # обложки (оригинальные SVG)
├─ publish.ps1         # публикация на GitHub + GitHub Pages одной командой
├─ .nojekyll           # отключает Jekyll на GitHub Pages
└─ .gitignore
```

## Локальный запуск

Плеер использует HTML5 `<audio>` и локальные mp3 из `music/audio/` — YouTube-вбудовування не нужны. Для загрузки слов из LRCLIB и работы `localStorage` открывай сайт через `http://` или `https://`:

```powershell
cd C:\Users\n3ver1ucky\Desktop\portfolio
python -m http.server 8080
# открыть http://localhost:8080/  (RU: /ru/, EN: /en/)
```

Подойдёт и любой другой статический сервер (`npx serve`, Live Server в VS Code и т. п.).

## Музыкальный плеер

- Треки играет **HTML5 `<audio>`** из локальных mp3-файлов `music/audio/` — без YouTube-вбудовувань, рекламы и сторонних плееров.
- **Автозапуск:** при открытии сайта плеер сам запускает первый трек — **«I Really Want to Stay at Your House» (Rosa Walton & Hallie Coggins)**. Если браузер блокирует звук без действия пользователя, трек стартует без звука (волна и караоке идут дальше) и внизу появляется кнопка «Увімкнути звук» / «Включить звук» / «Tap to enable sound» — любой клик или клавиша включает звук. Если браузер блокирует даже беззвучный запуск, плеер ждёт первого клика и сразу запускает трек со звуком.
- Слова подтягиваются при воспроизведении из открытой базы **[LRCLIB](https://lrclib.net)** (синхронизированный LRC) и кешируются в `localStorage` (`voices_player_lrc_<id>`). Звёздочки-цензура в словах заменяются на нормальный текст (`K**ken` → `Kraken`).
- Строка слов над волной — «караоке»: заполняется по мере пения. Для очень коротких строк быстрых песен (меньше ~1,35 с) текст показывается сразу целиком, без торопливой «допечатки», с мягким появлением; одинаковые подряд строки не дёргаются.
- Чтобы подсветка не отставала от звука, слова показываются с опережением `LYRIC_LEAD = 0.3 с` (константа в начале `music/player.js`), а время воспроизведения между опросами плеера сглаживается по `performance.now()`.
- Есть перемотка (клик/перетаскивание по волне, клавиши ←/→, когда волна в фокусе), громкость, mute, prev/next, shuffle, repeat (выкл → весь плейлист → один трек), плейлист, сохранение громкости/режимов в `localStorage`, поддержка Media Session (кнопки в системе).
- Если аудиофайл не найден или не читается, плеер пишет «ТРЕК НЕДОСТУПНИЙ» и показывает ссылку «ВІДКРИТИ АУДІОФАЙЛ ↗» прямо на mp3.

### Как добавить или изменить трек

Открой `music/tracks.js` и отредактируй/добавь блок:

```js
{
  title: 'Название трека',
  artist: 'Исполнитель',
  audio: 'audio/08.mp3', // mp3-файл в music/audio/ (или любой путь внутри music/)
  lrclib: 12345678,      // ID песни на lrclib.net (или вместо него поле lrc: '[00:12.34] строка…')
  duration: 200,         // подсказка в секундах (пока аудио не загрузилось)
  cover: 'covers/01.svg',// обложка из music/covers/ (или любой свой файл)
  syncOffset: 0          // необязательно: сдвиг слов в секундах (плюс — слова раньше, минус — позже)
}
```

- Положи mp3 в `music/audio/` (подойдёт 128–192 kbps; главное — чтобы файл открывался в браузере) и укажи его в `audio`. YouTube-ссылки и ID больше не нужны.
- Если файла нет или формат не поддерживается, на сайте появится «ТРЕК НЕДОСТУПНИЙ» и ссылка на аудиофайл.
- ID на LRCLIB можно найти поиском: `https://lrclib.net/api/search?q=исполнитель+название` (в ответе поле `id`).
- Если после общего опережения (`LYRIC_LEAD`) конкретный трек всё ещё чуть сбивается — подбери `syncOffset`: **плюс — слова раньше, минус — позже** (например, `0.4` или `-0.3`). Для своих слов вместо `lrclib` можно указать `lrc: \`[00:12.34] строка…\``.

## Живые статусы Telegram и Discord

В секции «Контакт» и в правом верхнем HUD героя показывается, в сети ли ты. Настройки — в `presence/config.js`:

```js
window.VOICES_PRESENCE = {
  telegramUser: 'Voices1337',                       // ссылка t.me/...
  discordId: '956849508631863341',                  // Discord User ID (только цифры)
  telegramTopic: 'voices-presence-9c4f1e7a62b84d05',// топик ntfy.sh для пингов Telegram
  telegramMaxAge: 85                                // сколько секунд без пинга = «не в сети»
};
```

**Discord.** Статус берётся из публичного API [Lanyard](https://api.lanyard.rest) (`api.lanyard.rest/v1/users/<discordId>`), поэтому нужно:
1. Зайти на Discord-сервер Lanyard: <https://discord.gg/lanyard> (без этого API не видит твой статус).
2. Включить в Discord **Настройки → Расширенные → Режим разработчика**.
3. ПКМ по своему профилю → **Копировать ID пользователя** и вставить в `discordId`.
Пока `discordId` пустой — карточка Discord показывает «НЕТ ДАННЫХ». Когда ID указан — видны статусы в сети / неактивен / не беспокоить / не в сети и активность (игра или прослушиваемый трек в Spotify).

**Telegram.** Публичного API «онлайн» у Telegram нет, поэтому используется «пульс» с твоего ПК: пока запущен Telegram Desktop, скрипт `presence/heartbeat.ps1` раз в 30 секунд отправляет пинг в топик `ntfy.sh`, а сайт читает его и показывает «В СЕТИ». Закрыл Telegram (или выключил ПК) — через ~1,5 минуты статус сам станет «НЕ В СЕТИ»; если пингов не было 12 часов — «НЕТ ДАННЫХ». Это честное приближение «онлайн в Telegram на ПК»: если ты сидишь в Telegram только с телефона, а ПК выключен, сайт покажет «не в сети».

Запуск вручную (окно можно свернуть):

```powershell
powershell -ExecutionPolicy Bypass -File .\presence\heartbeat.ps1
```

Автозапуск при входе в Windows (один раз создаёт ярлык в папке автозагрузки):

```powershell
$s = (New-Object -ComObject WScript.Shell).CreateShortcut("$env:APPDATA\Microsoft\Windows\Start Menu\Programs\Startup\voices-heartbeat.lnk")
$s.TargetPath = 'powershell.exe'
$s.Arguments = '-NoProfile -WindowStyle Hidden -ExecutionPolicy Bypass -File "C:\Users\n3ver1ucky\Desktop\portfolio\presence\heartbeat.ps1"'
$s.Save()
```

Проверить один пинг: `powershell -ExecutionPolicy Bypass -File .\presence\heartbeat.ps1 -Once`. Топик в скрипте (`-Topic`) должен совпадать с `telegramTopic` в `config.js`.

## Проекты: окно с описанием и кодом

- Каждая карточка в секции «Проекты» — ссылка `#project-p01…p04`; по клику открывается окно проекта (закрытие — крестик, клик по фону, `Esc`, кнопка «Назад» в браузере).
- Внутри: краткое описание, факты, блок «как это работает» по шагам и фрагменты кода с подсветкой и листанием соседних проектов. Код только для чтения: выделение и копирование внутри блоков отключены.
- Весь контент (UA + RU + EN) лежит в `projects/data.js`: `cat`, `summary`, `facts`, `steps`, `snippets` (поля `file`, `lang`, `code`, а для английской версии — опциональное `codeEn`, если в коде есть комментарии или строки не на английском). Чтобы добавить проект — допиши блок в `items` и `order`, а в HTML добавь карточку с `<a class="project__link" href="#project-pXX">`.
- Ссылку на конкретный проект можно кинуть напрямую: `https://n3ver1ucky1337.github.io/portfolio/#project-p01` (страница сама откроет окно).

## Цены

В каждой языковой версии после секции «Проекты» есть секция `#pricing` — четыре карточки тарифов (скрипт/парсер, Telegram-бот, бот под ключ, лендинг) и блок-примечание. Текст, цифры и сроки лежат прямо в HTML: `<div class="price-card__price">` и `<span class="price-card__badge">`. Стили — `.pricing*` и `.price-card*` в `style.css`. Три языка не связаны между собой: правки вносятся в каждый файл отдельно.

## Публикация на GitHub Pages

### Вариант 1 — автоматически (`publish.ps1`)

Один раз войди в GitHub CLI (если ещё не вошёл):

```powershell
gh auth login
```

Затем в папке сайта:

```powershell
cd C:\Users\n3ver1ucky\Desktop\portfolio
powershell -ExecutionPolicy Bypass -File .\publish.ps1
```

Скрипт сам:
1. проверит `git` и `gh`;
2. создаст репозиторий `portfolio` (публичный) и запушит `main`;
3. включит GitHub Pages (ветка `main`, папка `/`);
4. напишет адрес сайта.

Параметры: `-RepoName my-site` (другое имя репозитория), `-Private` (приватный репозиторий, если тариф позволяет Pages).

> Если назвать репозиторий `<логин>.github.io` (например, `n3ver1ucky1337.github.io`), сайт откроется по корневому адресу `https://<логин>.github.io/`. С любым другим именем — `https://<логин>.github.io/<имя-репозитория>/`.

### Вариант 2 — вручную

```powershell
cd C:\Users\n3ver1ucky\Desktop\portfolio
git init -b main
git add -A
git commit -m "Portfolio redesign + music player"
gh repo create portfolio --public --source . --remote origin --push
```

Затем включи Pages:

```powershell
'{"source":{"branch":"main","path":"/"}}' | gh api -X POST "repos/<логин>/portfolio/pages" --input -
```

Или в браузере: **Settings → Pages → Source: Deploy from a branch → Branch: main / (root) → Save**.

Через ~1–2 минуты сайт будет доступен:
`https://<логин>.github.io/portfolio/` (RU-версия: `.../ru/`, EN-версия: `.../en/`).

### Обновление сайта после правок

```powershell
git add -A
git commit -m "Update"
git push
```

## Примечания

- Аудиотреки лежат локально в `music/audio/` (mp3), поэтому музыка играет без YouTube-вбудовувань и рекламы. Обложки треков — оригинальные SVG, нарисованы для этого сайта.
- Шрифты (Unbounded, Manrope, JetBrains Mono) подключаются с Google Fonts; при отсутствии интернета сработают системные.
- Живая hex-сетка с частицами (`#bgCanvas`) закреплена на весь экран и просвечивает сквозь полупрозрачные секции; в hero она реагирует на курсор. При `prefers-reduced-motion` анимации отключаются.
- Внешние сервисы: LRCLIB API, Google Fonts, Lanyard API (Discord), ntfy.sh (пульс Telegram).
- Контакты: [t.me/Voices1337](https://t.me/Voices1337) · [github.com/n3ver1ucky1337](https://github.com/n3ver1ucky1337)
