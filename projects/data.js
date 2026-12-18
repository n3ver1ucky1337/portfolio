/*
 * VOICES // PROJECTS DATA
 * ------------------------------------------------------------
 * Подробности для карточек проектов: описание, этапы работы и куски кода.
 * Каждый проект открывается в модальном окне (projects/projects.js) по клику
 * на карточку или по ссылке #project-p01 … #project-p04.
 * Тексты — на украинском (uk), русском (ru) и английском (en).
 * Для английской версии у сниппетов с комментариями/строками не на английском
 * есть поле codeEn — оно показывается только при lang="en".
 */
(function () {
  'use strict';

  window.PORTFOLIO_PROJECTS = {
    order: ['p01', 'p02', 'p03', 'p04'],
    items: {
      /* ------------------------------------------------------------ */
      p01: {
        num: 'P.01',
        title: 'Music Uploader Bot',
        cat: { uk: 'Telegram · Автоматизація', ru: 'Telegram · Автоматизация', en: 'Telegram · Automation' },
        summary: {
          uk: 'Бот приймає посилання на YouTube, викачує аудіо у 320 kbps, сам проставляє теги й обкладинку та публікує трек у Telegram-каналі. Усе йде через чергу, тому навіть десяток завантажень поспіль не ламають черговість і не створюють дублікатів.',
          ru: 'Бот принимает ссылку на YouTube, скачивает аудио в 320 kbps, сам проставляет теги и обложку и публикует трек в Telegram-канале. Всё идёт через очередь, поэтому даже десяток загрузок подряд не ломают порядок и не создают дублей.',
          en: 'The bot takes a YouTube link, downloads audio at 320 kbps, fills in tags and cover art automatically and publishes the track to a Telegram channel. Everything runs through a queue, so even ten uploads in a row keep their order and never create duplicates.'
        },
        stack: ['Python', 'Telethon', 'yt-dlp', 'FFmpeg', 'Mutagen', 'SQLite'],
        facts: [
          { k: { uk: 'Формат', ru: 'Формат', en: 'Format' }, v: 'MP3 · 320 kbps' },
          { k: { uk: 'Черга', ru: 'Очередь', en: 'Queue' }, v: 'asyncio.Queue' },
          { k: { uk: 'Дедуплікація', ru: 'Дедупликация', en: 'Deduplication' }, v: 'SQLite · video_id' },
          { k: { uk: 'Публікація', ru: 'Публикация', en: 'Publishing' }, v: 'Telethon' }
        ],
        steps: {
          uk: [
            { t: 'Прийом посилання', d: 'Команда /add <url> перевіряє формат, витягує video_id і дивиться в SQLite, чи трек уже не публікувався.' },
            { t: 'Завантаження й обробка', d: 'yt-dlp качає найкраще аудіо, FFmpeg конвертує в MP3 320 kbps і вирівнює гучність. Тимчасові файли живуть до публікації.' },
            { t: 'Теги та обкладинка', d: 'Mutagen зчитує метадані та вширює ID3-теги й обкладинку, щоб трек однаково виглядав у Telegram і на телефоні.' },
            { t: 'Черга і публікація', d: 'Один asyncio-воркер бере задачі з черги, публікує аудіо в канал через Telethon і пише результат у лог.' }
          ],
          ru: [
            { t: 'Приём ссылки', d: 'Команда /add <url> проверяет формат, достаёт video_id и смотрит в SQLite, не публиковался ли трек раньше.' },
            { t: 'Загрузка и обработка', d: 'yt-dlp скачивает лучшее аудио, FFmpeg конвертирует в MP3 320 kbps и выравнивает громкость. Временные файлы живут до публикации.' },
            { t: 'Теги и обложка', d: 'Mutagen читает метаданные и вшивает ID3-теги и обложку, чтобы трек одинаково выглядел в Telegram и на телефоне.' },
            { t: 'Очередь и публикация', d: 'Один asyncio-воркер берёт задачи из очереди, публикует аудио в канал через Telethon и пишет результат в лог.' }
          ],
          en: [
            { t: 'Receiving the link', d: 'The /add <url> command validates the link, extracts the video_id and checks SQLite to see whether the track has already been published.' },
            { t: 'Download & processing', d: 'yt-dlp downloads the best available audio, FFmpeg converts it to MP3 320 kbps and normalises the loudness. Temporary files live until publishing.' },
            { t: 'Tags & cover art', d: 'Mutagen reads metadata and embeds ID3 tags and cover art so the track looks the same in Telegram and on a phone.' },
            { t: 'Queue & publishing', d: 'A single asyncio worker pulls jobs from the queue, publishes the audio to the channel via Telethon and writes the result to the log.' }
          ]
        },
        snippets: [
          {
            file: 'bot/queue.py',
            lang: 'python',
            code: String.raw`import asyncio
from dataclasses import dataclass

from loguru import logger


@dataclass
class Track:
    url: str
    video_id: str
    tmp_dir: str = ""


queue: asyncio.Queue = asyncio.Queue(maxsize=20)


async def worker(publish):
    """Один воркер: черга не дає боту захлинутись від десятка лінків."""
    while True:
        track = await queue.get()
        try:
            if await db.has(track.video_id):
                logger.info("duplicate {}, skip", track.video_id)
                continue
            path = await download_audio(track.url)
            meta = read_tags(path)
            await publish(path, meta)
            await db.mark_done(track.video_id)
        except Exception as exc:
            logger.exception("job failed {}: {}", track.video_id, exc)
        finally:
            cleanup(track.tmp_dir)
            queue.task_done()


async def enqueue(url: str) -> bool:
    video_id = parse_video_id(url)
    if not video_id or await db.has(video_id):
        return False
    await queue.put(Track(url=url, video_id=video_id))
    return True`,
            codeEn: String.raw`import asyncio
from dataclasses import dataclass

from loguru import logger


@dataclass
class Track:
    url: str
    video_id: str
    tmp_dir: str = ""


queue: asyncio.Queue = asyncio.Queue(maxsize=20)


async def worker(publish):
    """One worker: the queue keeps the bot from choking on a dozen links at once."""
    while True:
        track = await queue.get()
        try:
            if await db.has(track.video_id):
                logger.info("duplicate {}, skip", track.video_id)
                continue
            path = await download_audio(track.url)
            meta = read_tags(path)
            await publish(path, meta)
            await db.mark_done(track.video_id)
        except Exception as exc:
            logger.exception("job failed {}: {}", track.video_id, exc)
        finally:
            cleanup(track.tmp_dir)
            queue.task_done()


async def enqueue(url: str) -> bool:
    video_id = parse_video_id(url)
    if not video_id or await db.has(video_id):
        return False
    await queue.put(Track(url=url, video_id=video_id))
    return True`
          },
          {
            file: 'bot/tagger.py',
            lang: 'python',
            code: String.raw`from mutagen.easyid3 import EasyID3
from mutagen.id3 import APIC, ID3
from mutagen.mp3 import MP3


def read_tags(path: str) -> dict:
    audio = MP3(path)
    tags = audio.tags or {}
    return {
        "title": str(tags.get("TIT2", "")),
        "artist": str(tags.get("TPE1", "")),
        "duration": int(audio.info.length),
        "bitrate": audio.info.bitrate // 1000,
    }


def write_tags(path: str, title: str, artist: str, cover: bytes) -> None:
    audio = EasyID3(path)
    audio["title"] = title
    audio["artist"] = artist
    audio.save()
    tags = ID3(path)
    tags.add(APIC(encoding=3, mime="image/jpeg", type=3, desc="Cover", data=cover))
    tags.save(path)`
          }
        ]
      },

      /* ------------------------------------------------------------ */
      p02: {
        num: 'P.02',
        title: 'Traffic Simulation Tool',
        cat: { uk: 'Браузерна автоматизація', ru: 'Браузерная автоматизация', en: 'Browser automation' },
        summary: {
          uk: 'Скрипт імітує живих відвідувачів: відкриває сторінки через пул проксі, плавно скролить, клікає по безпечних елементах і витримує паузи. Кожен крок пише в лог, тож видно, що саме і чому сталося.',
          ru: 'Скрипт имитирует живых посетителей: открывает страницы через пул прокси, плавно скроллит, кликает по безопасным элементам и выдерживает паузы. Каждый шаг пишется в лог, поэтому видно, что именно и почему произошло.',
          en: 'The script imitates real visitors: opens pages through a pool of proxies, scrolls smoothly, clicks safe elements and waits between actions. Every step is logged, so you can see exactly what happened and why.'
        },
        stack: ['Python', 'Selenium', 'Loguru', 'Chrome'],
        facts: [
          { k: { uk: 'Потоки', ru: 'Потоки', en: 'Threads' }, v: 'ThreadPoolExecutor' },
          { k: { uk: 'Проксі', ru: 'Прокси', en: 'Proxies' }, v: { uk: 'ротація з файлу', ru: 'ротация из файла', en: 'rotation from file' } },
          { k: { uk: 'Логи', ru: 'Логи', en: 'Logs' }, v: { uk: 'Loguru · файл + консоль', ru: 'Loguru · файл + консоль', en: 'Loguru · file + console' } },
          { k: { uk: 'Поведінка', ru: 'Поведение', en: 'Behaviour' }, v: { uk: 'скрол · кліки · паузи', ru: 'скролл · клики · паузы', en: 'scroll · clicks · pauses' } }
        ],
        steps: {
          uk: [
            { t: 'Пул воркерів', d: 'Кожен потік бере проксі зі списку та піднімає окремий Chrome із реалістичним user-agent, вікном і мовою.' },
            { t: 'Людський скрол', d: 'Швидкість і довжина скролу генеруються випадково, з паузами та короткими відкатами вгору.' },
            { t: 'Кліки та переходи', d: 'Клікає лише по безпечних елементах (меню, картки, «читати далі»), уникаючи небезпечних кнопок.' },
            { t: 'Логи й ротація', d: 'Loguru пише події по кожному воркеру; якщо проксі відпав — сесія перезапускається з наступним.' }
          ],
          ru: [
            { t: 'Пул воркеров', d: 'Каждый поток берёт прокси из списка и поднимает отдельный Chrome с реалистичным user-agent, окном и языком.' },
            { t: 'Человеческий скролл', d: 'Скорость и длина скролла генерируются случайно, с паузами и короткими откатами вверх.' },
            { t: 'Клики и переходы', d: 'Кликает только по безопасным элементам (меню, карточки, «читать дальше»), избегая опасных кнопок.' },
            { t: 'Логи и ротация', d: 'Loguru пишет события по каждому воркеру; если прокси отвалился — сессия перезапускается со следующим.' }
          ],
          en: [
            { t: 'Worker pool', d: 'Each thread takes a proxy from the list and starts its own Chrome with a realistic user-agent, window size and language.' },
            { t: 'Human-like scrolling', d: 'Scroll speed and distance are generated randomly, with pauses and short scroll-backs up the page.' },
            { t: 'Clicks & navigation', d: 'It clicks only safe elements (menus, cards, "read more") and avoids dangerous buttons.' },
            { t: 'Logs & rotation', d: 'Loguru records events for every worker; if a proxy dies, the session restarts with the next one.' }
          ]
        },
        snippets: [
          {
            file: 'sim/worker.py',
            lang: 'python',
            code: String.raw`import random
import time

from loguru import logger
from selenium.webdriver.common.by import By

SAFE = "nav a, .card a, a.read-more, button.more"


def human_scroll(driver):
    height = driver.execute_script("return document.body.scrollHeight")
    pos, target = 0, random.randint(35, 75) * height // 100
    while pos < target:
        step = random.randint(120, 340)
        driver.execute_script("window.scrollBy(0, arguments[0])", step)
        pos += step
        time.sleep(random.uniform(0.4, 1.3))
        if random.random() < 0.12:          # короткий відкат назад
            driver.execute_script("window.scrollBy(0, -120)")
            time.sleep(random.uniform(0.3, 0.8))
    return pos


def click_safe_link(driver):
    links = driver.find_elements(By.CSS_SELECTOR, SAFE)
    visible = [el for el in links if el.is_displayed() and el.is_enabled()]
    if visible and random.random() < 0.65:
        random.choice(visible).click()
        time.sleep(random.uniform(1.5, 3.0))
        return True
    return False


def run_session(driver, proxy, url):
    logger.info("visit {} via {}", url, proxy)
    driver.get(url)
    time.sleep(random.uniform(2.0, 4.5))
    scrolled = human_scroll(driver)
    clicked = click_safe_link(driver)
    return {"scrolled": scrolled, "clicked": clicked}`,
            codeEn: String.raw`import random
import time

from loguru import logger
from selenium.webdriver.common.by import By

SAFE = "nav a, .card a, a.read-more, button.more"


def human_scroll(driver):
    height = driver.execute_script("return document.body.scrollHeight")
    pos, target = 0, random.randint(35, 75) * height // 100
    while pos < target:
        step = random.randint(120, 340)
        driver.execute_script("window.scrollBy(0, arguments[0])", step)
        pos += step
        time.sleep(random.uniform(0.4, 1.3))
        if random.random() < 0.12:          # short scroll back up
            driver.execute_script("window.scrollBy(0, -120)")
            time.sleep(random.uniform(0.3, 0.8))
    return pos


def click_safe_link(driver):
    links = driver.find_elements(By.CSS_SELECTOR, SAFE)
    visible = [el for el in links if el.is_displayed() and el.is_enabled()]
    if visible and random.random() < 0.65:
        random.choice(visible).click()
        time.sleep(random.uniform(1.5, 3.0))
        return True
    return False


def run_session(driver, proxy, url):
    logger.info("visit {} via {}", url, proxy)
    driver.get(url)
    time.sleep(random.uniform(2.0, 4.5))
    scrolled = human_scroll(driver)
    clicked = click_safe_link(driver)
    return {"scrolled": scrolled, "clicked": clicked}`
          },
          {
            file: 'sim/pool.py',
            lang: 'python',
            code: String.raw`from concurrent.futures import ThreadPoolExecutor, as_completed
from itertools import cycle

from loguru import logger


def launch(proxies, targets, threads=4, attempts=2):
    pool = cycle(proxies)
    with ThreadPoolExecutor(max_workers=threads) as executor:
        jobs = {
            executor.submit(visit_with_retry, next(pool), url, attempts): url
            for url in targets
        }
        for job in as_completed(jobs):
            url = jobs[job]
            try:
                logger.success("done {} -> {}", url, job.result())
            except Exception as exc:
                logger.error("failed {}: {}", url, exc)


def visit_with_retry(proxy: str, url: str, attempts: int):
    for attempt in range(1, attempts + 1):
        try:
            with make_driver(proxy) as driver:
                return run_session(driver, proxy, url)
        except Exception as exc:
            logger.warning("attempt {}/{} via {}: {}", attempt, attempts, proxy, exc)
            if attempt == attempts:
                raise`
          }
        ]
      },

      /* ------------------------------------------------------------ */
      p03: {
        num: 'P.03',
        title: 'ProFix Appliance Care',
        cat: { uk: 'Лендінг · HTML / CSS / JS', ru: 'Лендинг · HTML / CSS / JS', en: 'Landing page · HTML / CSS / JS' },
        summary: {
          uk: 'Односторінковий лендінг для сервісу ремонту техніки Miele & Bosch: послуги, переваги, форма запису й швидкий зв\'язок. Без фреймворків — чистий HTML, CSS та JS, тому сторінка важить мало і відкривається миттєво.',
          ru: 'Одностраничный лендинг для сервиса ремонта техники Miele & Bosch: услуги, преимущества, форма записи и быстрая связь. Без фреймворков — чистый HTML, CSS и JS, поэтому страница весит мало и открывается мгновенно.',
          en: 'A one-page landing site for a Miele & Bosch appliance repair service: services, benefits, a booking form and quick contact. No frameworks — pure HTML, CSS and JS, so the page is light and opens instantly.'
        },
        stack: ['HTML5', 'CSS3', 'JavaScript'],
        facts: [
          { k: { uk: 'Сітка', ru: 'Сетка', en: 'Layout' }, v: 'CSS Grid / Flex' },
          { k: { uk: 'Форма', ru: 'Форма', en: 'Form' }, v: { uk: 'маска + валідація', ru: 'маска + валидация', en: 'mask + validation' } },
          { k: { uk: 'Заявка', ru: 'Заявка', en: 'Request' }, v: 'Telegram deep-link' },
          { k: { uk: 'Залежності', ru: 'Зависимости', en: 'Dependencies' }, v: '0 · vanilla JS' }
        ],
        steps: {
          uk: [
            { t: 'Структура і сітка', d: 'Семантичні секції, CSS Grid для карток послуг і Flex для шапки; адаптив від 360px до широких екранів.' },
            { t: 'Форма запису', d: 'Телефон маскується під час вводу, поля перевіряються до відправки, а помилки показуються під конкретним полем.' },
            { t: 'Заявка в один клік', d: 'Після валідації дані збираються в повідомлення й відкривають чат у Telegram — менеджер отримує заявку без бекенду.' },
            { t: 'Анімації', d: 'Секції з\'являються при скролі через IntersectionObserver, а мобільне меню закривається після вибору пункту.' }
          ],
          ru: [
            { t: 'Структура и сетка', d: 'Семантические секции, CSS Grid для карточек услуг и Flex для шапки; адаптив от 360px до широких экранов.' },
            { t: 'Форма записи', d: 'Телефон маскируется во время ввода, поля проверяются до отправки, а ошибки показываются под конкретным полем.' },
            { t: 'Заявка в один клик', d: 'После валидации данные собираются в сообщение и открывают чат в Telegram — менеджер получает заявку без бэкенда.' },
            { t: 'Анимации', d: 'Секции появляются при скролле через IntersectionObserver, а мобильное меню закрывается после выбора пункта.' }
          ],
          en: [
            { t: 'Structure & layout', d: 'Semantic sections, CSS Grid for service cards and Flex for the header; responsive from 360px up to wide screens.' },
            { t: 'Booking form', d: 'The phone number is masked while typing, fields are validated before submit, and errors appear under the specific field.' },
            { t: 'One-click request', d: 'After validation the data is assembled into a message and opens a Telegram chat — the manager receives the request without any backend.' },
            { t: 'Animations', d: 'Sections appear on scroll via IntersectionObserver, and the mobile menu closes after a menu item is selected.' }
          ]
        },
        snippets: [
          {
            file: 'js/form.js',
            lang: 'javascript',
            code: String.raw`const form = document.querySelector('#booking');
const phone = form.querySelector('[name="phone"]');

phone.addEventListener('input', () => {
  const digits = phone.value.replace(/\D/g, '').slice(0, 12);
  const local = digits.startsWith('380') ? digits.slice(3) : digits;
  let out = '+380';
  if (local.length) out += ' ' + local.slice(0, 2);
  if (local.length > 2) out += ' ' + local.slice(2, 5);
  if (local.length > 5) out += ' ' + local.slice(5, 7);
  if (local.length > 7) out += ' ' + local.slice(7, 9);
  phone.value = out;
});

form.addEventListener('submit', (event) => {
  event.preventDefault();
  const data = new FormData(form);
  const name = String(data.get('name') || '').trim();
  const tel = String(data.get('phone') || '').replace(/\D/g, '');
  const errors = [];
  if (name.length < 2) errors.push(['name', 'Укажите имя']);
  if (tel.length !== 12) errors.push(['phone', 'Неверный номер']);
  showErrors(form, errors);
  if (errors.length) return;

  const text = encodeURIComponent(
    'Заявка с сайта\n' +
    'Имя: ' + name + '\n' +
    'Телефон: ' + data.get('phone') + '\n' +
    'Техника: ' + data.get('brand')
  );
  window.open('https://t.me/profix_service?text=' + text, '_blank', 'noopener');
});`,
            codeEn: String.raw`const form = document.querySelector('#booking');
const phone = form.querySelector('[name="phone"]');

phone.addEventListener('input', () => {
  const digits = phone.value.replace(/\D/g, '').slice(0, 12);
  const local = digits.startsWith('380') ? digits.slice(3) : digits;
  let out = '+380';
  if (local.length) out += ' ' + local.slice(0, 2);
  if (local.length > 2) out += ' ' + local.slice(2, 5);
  if (local.length > 5) out += ' ' + local.slice(5, 7);
  if (local.length > 7) out += ' ' + local.slice(7, 9);
  phone.value = out;
});

form.addEventListener('submit', (event) => {
  event.preventDefault();
  const data = new FormData(form);
  const name = String(data.get('name') || '').trim();
  const tel = String(data.get('phone') || '').replace(/\D/g, '');
  const errors = [];
  if (name.length < 2) errors.push(['name', 'Please enter your name']);
  if (tel.length !== 12) errors.push(['phone', 'Invalid number']);
  showErrors(form, errors);
  if (errors.length) return;

  const text = encodeURIComponent(
    'Website request\n' +
    'Name: ' + name + '\n' +
    'Phone: ' + data.get('phone') + '\n' +
    'Appliance: ' + data.get('brand')
  );
  window.open('https://t.me/profix_service?text=' + text, '_blank', 'noopener');
});`
          },
          {
            file: 'css/services.css',
            lang: 'css',
            code: String.raw`:root {
  --red: #d81f26;
  --ink: #141414;
  --pad: clamp(16px, 4vw, 48px);
}

.services {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(240px, 1fr));
  gap: 18px;
  padding: var(--pad);
}

.service {
  padding: 24px;
  border: 1px solid #e8e4de;
  border-radius: 14px;
  transition: transform 0.25s ease, box-shadow 0.25s ease;
}

.service:hover {
  transform: translateY(-4px);
  box-shadow: 0 18px 40px rgba(20, 20, 20, 0.12);
}

@media (prefers-reduced-motion: reduce) {
  .service { transition: none; }
}`
          }
        ]
      },

      /* ------------------------------------------------------------ */
      p04: {
        num: 'P.04',
        title: 'Group Bot · Games & Stats',
        cat: { uk: 'Telegram-бот для групи', ru: 'Telegram-бот для группы', en: 'Telegram group bot' },
        summary: {
          uk: 'Бот для Telegram-групи: рахує активність учасників, збирає статистику, проводить мініігри та дає адмінам зручне меню. Дані зберігаються в SQLite, тому після перезапуску нічого не губиться.',
          ru: 'Бот для Telegram-группы: считает активность участников, собирает статистику, проводит мини-игры и даёт админам удобное меню. Данные хранятся в SQLite, поэтому после перезапуска ничего не теряется.',
          en: 'A Telegram group bot: tracks member activity, collects statistics, runs mini-games and gives admins a handy menu. Data is stored in SQLite, so nothing is lost after a restart.'
        },
        stack: ['Python', 'aiogram', 'SQLite', 'aiosqlite'],
        facts: [
          { k: { uk: 'Фреймворк', ru: 'Фреймворк', en: 'Framework' }, v: 'aiogram 3' },
          { k: { uk: 'База', ru: 'База', en: 'Database' }, v: 'SQLite · aiosqlite' },
          { k: { uk: 'Облік', ru: 'Учёт', en: 'Tracking' }, v: 'middleware' },
          { k: { uk: 'Ігри', ru: 'Игры', en: 'Games' }, v: { uk: 'інлайн-кнопки', ru: 'инлайн-кнопки', en: 'inline buttons' } }
        ],
        steps: {
          uk: [
            { t: 'Облік активності', d: 'Middleware на кожному повідомленні оновлює лічильник у SQLite: кількість повідомлень, остання активність і стрік днів.' },
            { t: 'Команди та рейтинг', d: 'Топ активних за день, тиждень або місяць, профіль учасника за реплаєм чи згадкою, статистика всієї групи.' },
            { t: 'Мініігри', d: 'Вгадай число, кубик, вікторина: інлайн-кнопки, таймер на хід і збереження результатів у таблицю ігор.' },
            { t: 'Адмін-меню', d: 'Окреме інлайн-меню для адмінів групи: увімкнення ігор, скидання статистики та експорт у CSV.' }
          ],
          ru: [
            { t: 'Учёт активности', d: 'Middleware на каждом сообщении обновляет счётчик в SQLite: количество сообщений, последняя активность и стрик дней.' },
            { t: 'Команды и рейтинг', d: 'Топ активных за день, неделю или месяц, профиль участника по реплаю или упоминанию, статистика всей группы.' },
            { t: 'Мини-игры', d: 'Угадай число, кубик, викторина: инлайн-кнопки, таймер на ход и сохранение результатов в таблицу игр.' },
            { t: 'Админ-меню', d: 'Отдельное инлайн-меню для админов группы: включение игр, сброс статистики и экспорт в CSV.' }
          ],
          en: [
            { t: 'Activity tracking', d: 'Middleware on every message updates a SQLite counter: message count, last activity and daily streak.' },
            { t: 'Commands & leaderboard', d: 'Top active members for a day, week or month, a member profile via reply or mention, and stats for the whole group.' },
            { t: 'Mini-games', d: 'Guess the number, dice, quiz: inline buttons, turn timer and results saved to the games table.' },
            { t: 'Admin menu', d: 'A separate inline menu for group admins: toggling games, resetting stats and exporting to CSV.' }
          ]
        },
        snippets: [
          {
            file: 'bot/middleware.py',
            lang: 'python',
            code: String.raw`import time
from typing import Any, Awaitable, Callable

from aiogram import BaseMiddleware
from aiogram.types import Message, TelegramObject


class ActivityMiddleware(BaseMiddleware):
    def __init__(self, db):
        self.db = db

    async def __call__(
        self,
        handler: Callable[[TelegramObject, dict[str, Any]], Awaitable[Any]],
        event: TelegramObject,
        data: dict[str, Any],
    ) -> Any:
        if isinstance(event, Message) and event.from_user and not event.from_user.is_bot:
            await self.db.bump(
                chat_id=event.chat.id,
                user_id=event.from_user.id,
                name=event.from_user.full_name,
                ts=int(time.time()),
            )
        return await handler(event, data)`
          },
          {
            file: 'bot/top.py',
            lang: 'python',
            code: String.raw`import time

TOP_SQL = """
SELECT user_id, MAX(name) AS name, COUNT(*) AS messages
FROM activity
WHERE chat_id = $1 AND ts >= $2
GROUP BY user_id
ORDER BY messages DESC
LIMIT $3
"""


async def top_members(db, chat_id: int, days: int = 7, limit: int = 10):
    since = int(time.time()) - days * 86400
    rows = await db.fetch(TOP_SQL, chat_id, since, limit)
    return [dict(row) for row in rows]


async def format_top(db, chat_id: int) -> str:
    rows = await top_members(db, chat_id)
    if not rows:
        return "Пока тихо — напиши что-нибудь в чат"
    lines = ["{}. {} — {} сообщ.".format(i, r["name"], r["messages"]) for i, r in enumerate(rows, 1)]
    return "\n".join(lines)`,
            codeEn: String.raw`import time

TOP_SQL = """
SELECT user_id, MAX(name) AS name, COUNT(*) AS messages
FROM activity
WHERE chat_id = $1 AND ts >= $2
GROUP BY user_id
ORDER BY messages DESC
LIMIT $3
"""


async def top_members(db, chat_id: int, days: int = 7, limit: int = 10):
    since = int(time.time()) - days * 86400
    rows = await db.fetch(TOP_SQL, chat_id, since, limit)
    return [dict(row) for row in rows]


async def format_top(db, chat_id: int) -> str:
    rows = await top_members(db, chat_id)
    if not rows:
        return "Quiet in here — say something in the chat"
    lines = ["{}. {} — {} msgs".format(i, r["name"], r["messages"]) for i, r in enumerate(rows, 1)]
    return "\n".join(lines)`
          }
        ]
      }
    }
  };
})();
