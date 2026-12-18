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
│  ├─ player.js        # логика плеера
│  └─ covers/01.svg…07.svg  # обложки (оригинальные SVG)
├─ publish.ps1         # публикация на GitHub + GitHub Pages одной командой
├─ .nojekyll           # отключает Jekyll на GitHub Pages
└─ .gitignore
```

## Локальный запуск

Плеер использует официальный YouTube IFrame Player, поэтому нужен `http://` или `https://` (из `file://` YouTube не даёт встроить видео).

```powershell
cd C:\Users\n3ver1ucky\Desktop\portfolio
python -m http.server 8080
# открыть http://localhost:8080/  (RU: /ru/, EN: /en/)
```

Подойдёт и любой другой статический сервер (`npx serve`, Live Server в VS Code и т. п.).

## Музыкальный плеер

- Треки играет **официальный встроенный плеер YouTube** (аудиофайлы на сайте не хранятся).
- **Автозапуск:** при открытии сайта плеер сам запускает первый трек — **«Лирика» (SABYST)**. Если браузер блокирует звук без действия пользователя, видео стартует без звука и внизу появляется кнопка «Увімкнути звук» / «Включить звук» / «Tap to enable sound» — любой клик или клавиша включает звук.
- Слова подтягиваются при воспроизведении из открытой базы **[LRCLIB](https://lrclib.net)** (синхронизированный LRC) и кешируются в `localStorage` (`voices_player_lrc_<id>`). Звёздочки-цензура в словах заменяются на нормальный текст (`K**ken` → `Kraken`).
- Строка слов над волной — «караоке»: заполняется по мере пения. Для очень коротких строк быстрых песен (меньше ~1,35 с) текст показывается сразу целиком, без торопливой «допечатки», с мягким появлением; одинаковые подряд строки не дёргаются.
- Чтобы подсветка не отставала от звука, слова показываются с опережением `LYRIC_LEAD = 0.3 с` (константа в начале `music/player.js`), а время воспроизведения между опросами YouTube сглаживается по `performance.now()`.
- Есть перемотка (клик/перетаскивание по волне, клавиши ←/→, когда волна в фокусе), громкость, mute, prev/next, shuffle, repeat (выкл → весь плейлист → один трек), плейлист, сохранение громкости/режимов в `localStorage`, поддержка Media Session (кнопки в системе).
- Если видео запрещено встраивать, плеер пишет «ТРЕК НЕДОСТУПНИЙ» и показывает ссылку «ВІДКРИТИ НА YOUTUBE ↗».

### Как добавить или изменить трек

Открой `music/tracks.js` и отредактируй/добавь блок:

```js
{
  title: 'Название трека',
  artist: 'Исполнитель',
  youtube: 'VIDEO_ID',   // часть ссылки после watch?v=
  lrclib: 12345678,     // ID песни на lrclib.net (или вместо него поле lrc: '[00:12.34] строка…')
  duration: 200,         // подсказка в секундах (пока YouTube не загрузился)
  cover: 'covers/01.svg',// обложка из music/covers/ (или любой свой файл)
  syncOffset: 0          // необязательно: сдвиг слов в секундах (плюс — слова раньше, минус — позже)
}
```

- Проверить, что видео вообще разрешено встраивать, можно просто выбрав трек на сайте: если появилось «ТРЕК НЕДОСТУПНИЙ» — владелец видео запретил embed, нужен другой ролик.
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

- Обложки треков — оригинальные SVG, нарисованы для этого сайта; официальные арты и тексты песен в репозитории не хранятся.
- Шрифты (Unbounded, Manrope, JetBrains Mono) подключаются с Google Fonts; при отсутствии интернета сработают системные.
- Живая hex-сетка с частицами (`#bgCanvas`) закреплена на весь экран и просвечивает сквозь полупрозрачные секции; в hero она реагирует на курсор. При `prefers-reduced-motion` анимации отключаются.
- Внешние сервисы: YouTube IFrame API, LRCLIB API, Google Fonts, Lanyard API (Discord), ntfy.sh (пульс Telegram).
- Контакты: [t.me/Voices1337](https://t.me/Voices1337) · [github.com/n3ver1ucky1337](https://github.com/n3ver1ucky1337)
