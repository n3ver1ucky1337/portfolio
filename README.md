# Voices — Portfolio

Персональное портфолио **Voices**: Telegram-боты, скрипты, автоматизация и сайты.
Тёмный «техно-HUD» стиль (чёрный / сигнальный красный / бирюзовый / кремовый), две языковые версии и встроенный музыкальный плеер.

- **UA (основная):** `index.html`
- **RU:** `ru/index.html`
- Сайт — статический (чистый HTML / CSS / JS), без сборки и зависимостей. Работает на GitHub Pages.

## Структура

```
portfolio/
├─ index.html          # украинская версия
├─ ru/index.html       # русская версия
├─ style.css           # общие стили
├─ script.js           # навигация, reveal-анимации, счётчики, canvas в hero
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
# открыть http://localhost:8080/  (RU: http://localhost:8080/ru/)
```

Подойдёт и любой другой статический сервер (`npx serve`, Live Server в VS Code и т. п.).

## Музыкальный плеер

- Треки играет **официальный встроенный плеер YouTube** (аудиофайлы на сайте не хранятся).
- Слова подтягиваются при воспроизведении из открытой базы **[LRCLIB](https://lrclib.net)** (синхронизированный LRC) и кешируются в `localStorage` (`voices_player_lrc_<id>`).
- Строка слов над волной — «караоке»: заполняется по мере пения.
- Есть перемотка (клик/перетаскивание по волне, клавиши ←/→, когда волна в фокусе), громкость, mute, prev/next, shuffle, repeat (выкл → весь плейлист → один трек), плейлист, сохранение громкости/режимов/трека в `localStorage`, поддержка Media Session (кнопки в системе).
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
- Если текст чуть не совпадает с видео по времени — подбери `syncOffset` (например, `-2` или `1.5`). Для своих слов вместо `lrclib` можно указать `lrc: \`[00:12.34] строка…\``.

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
`https://<логин>.github.io/portfolio/` (RU-версия: `.../ru/`).

### Обновление сайта после правок

```powershell
git add -A
git commit -m "Update"
git push
```

## Примечания

- Обложки треков — оригинальные SVG, нарисованы для этого сайта; официальные арты и тексты песен в репозитории не хранятся.
- Шрифты (Unbounded, Manrope, JetBrains Mono) подключаются с Google Fonts; при отсутствии интернета сработают системные.
- Внешние сервисы: YouTube IFrame API, LRCLIB API, Google Fonts.
- Контакты: [t.me/Voices1337](https://t.me/Voices1337) · [github.com/n3ver1ucky1337](https://github.com/n3ver1ucky1337)
