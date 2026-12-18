/*
 * VOICES // PRESENCE
 * ------------------------------------------------------------
 * Живой статус в Telegram и Discord:
 *   Discord — Lanyard API (https://api.lanyard.rest) по discordId из config.js
 *   Telegram — ntfy.sh-топик, куда presence/heartbeat.ps1 шлёт пинг,
 *              пока Telegram Desktop запущен на ПК
 * Результат выводится в блок #presence и в HUD в hero (#presenceHudText).
 */
(function () {
  'use strict';

  var cfg = window.VOICES_PRESENCE || {};
  var rawLang = (document.documentElement.lang || 'uk').toLowerCase();
  var LANG = rawLang.indexOf('ru') === 0 ? 'ru' : rawLang.indexOf('en') === 0 ? 'en' : 'uk';
  var I18N = {
    uk: {
      online: 'В МЕРЕЖІ',
      offline: 'НЕ В МЕРЕЖІ',
      idle: 'НЕАКТИВНИЙ',
      dnd: 'НЕ ТУРБУВАТИ',
      noData: 'НЕМАЄ ДАНИХ',
      noConn: 'НЕМАЄ ЗВ\'ЯЗКУ',
      loading: 'ПЕРЕВІРКА…',
      tgActive: 'Telegram Desktop активний',
      lastSeen: 'був(ла) у мережі',
      agoMin: 'хв тому',
      agoHour: 'год тому',
      agoJust: 'щойно',
      listening: '♪ СЛУХАЄ',
      playing: 'ГРАЄ',
      tgShort: 'TG',
      dcShort: 'DC'
    },
    ru: {
      online: 'В СЕТИ',
      offline: 'НЕ В СЕТИ',
      idle: 'НЕАКТИВЕН',
      dnd: 'НЕ БЕСПОКОИТЬ',
      noData: 'НЕТ ДАННЫХ',
      noConn: 'НЕТ СВЯЗИ',
      loading: 'ПРОВЕРКА…',
      tgActive: 'Telegram Desktop активен',
      lastSeen: 'был(а) в сети',
      agoMin: 'мин назад',
      agoHour: 'ч назад',
      agoJust: 'только что',
      listening: '♪ СЛУШАЕТ',
      playing: 'ИГРАЕТ',
      tgShort: 'TG',
      dcShort: 'DC'
    },
    en: {
      online: 'ONLINE',
      offline: 'OFFLINE',
      idle: 'IDLE',
      dnd: 'DO NOT DISTURB',
      noData: 'NO DATA',
      noConn: 'NO CONNECTION',
      loading: 'CHECKING…',
      tgActive: 'Telegram Desktop is active',
      lastSeen: 'last seen',
      agoMin: 'min ago',
      agoHour: 'h ago',
      agoJust: 'just now',
      listening: '♪ LISTENING TO',
      playing: 'PLAYING',
      tgShort: 'TG',
      dcShort: 'DC'
    }
  };
  var T = I18N[LANG];

  var els = {
    box: document.getElementById('presence'),
    tg: document.getElementById('presenceTg'),
    tgUser: document.getElementById('presenceTgUser'),
    tgNote: document.getElementById('presenceTgNote'),
    tgState: document.getElementById('presenceTgState'),
    dc: document.getElementById('presenceDc'),
    dcUser: document.getElementById('presenceDcUser'),
    dcNote: document.getElementById('presenceDcNote'),
    dcState: document.getElementById('presenceDcState'),
    hud: document.getElementById('presenceHud'),
    hudText: document.getElementById('presenceHudText')
  };
  if (!els.box) return;

  var TG_KEY = 'voices_presence_tg_last';
  var result = { tg: 'none', dc: 'none', tgLast: 0 };

  function store(key, value) {
    try { window.localStorage.setItem(key, String(value)); } catch (e) {}
  }
  function read(key) {
    try { return window.localStorage.getItem(key); } catch (e) { return null; }
  }

  function setState(item, state, text, note) {
    if (!item) return;
    item.dataset.state = state;
    var textEl = item.querySelector('.presence__state span');
    if (textEl) textEl.textContent = text;
    var noteEl = item.querySelector('.presence__info small');
    if (noteEl) noteEl.textContent = note || '';
  }

  function ago(seconds) {
    if (seconds < 75) return T.agoJust;
    var m = Math.round(seconds / 60);
    if (m < 60) return m + ' ' + T.agoMin;
    var h = Math.round(m / 60);
    return h + ' ' + T.agoHour;
  }

  function shortState(s) {
    if (s === 'online') return 'ONLINE';
    if (s === 'idle') return 'IDLE';
    if (s === 'dnd') return 'DND';
    if (s === 'offline') return 'OFF';
    if (s === 'error') return 'ERR';
    return '—';
  }

  function updateHud() {
    if (!els.hudText) return;
    var anyConfigured = !!((cfg.discordId || '').trim() || (cfg.telegramTopic || '').trim());
    if (!anyConfigured) {
      els.hudText.textContent = 'SIGNAL: STABLE';
      if (els.hud) els.hud.classList.add('is-online');
      return;
    }
    els.hudText.textContent = T.tgShort + ' ' + shortState(result.tg) + ' // ' + T.dcShort + ' ' + shortState(result.dc);
    if (els.hud) {
      els.hud.classList.toggle('is-online', result.tg === 'online' || result.dc === 'online');
    }
  }

  /* ---------------- Telegram (heartbeat через ntfy.sh) ---------------- */

  function ntfyUrl(topic, since) {
    return 'https://ntfy.sh/' + encodeURIComponent(topic) + '/json?poll=1&since=' + encodeURIComponent(since);
  }

  function lastMessageTime(text) {
    var last = 0;
    String(text || '').split('\n').forEach(function (line) {
      if (!line) return;
      try {
        var msg = JSON.parse(line);
        if (msg && msg.event === 'message' && msg.time) last = Math.max(last, msg.time * 1000);
      } catch (e) {}
    });
    return last;
  }

  function renderTelegram(lastMs) {
    var now = Date.now();
    var maxAge = (cfg.telegramMaxAge || 85) * 1000;
    if (lastMs && now - lastMs <= maxAge) {
      result.tg = 'online';
      result.tgLast = lastMs;
      store(TG_KEY, lastMs);
      setState(els.tg, 'online', T.online, T.tgActive);
    } else if (lastMs) {
      result.tg = 'offline';
      result.tgLast = lastMs;
      store(TG_KEY, lastMs);
      setState(els.tg, 'offline', T.offline, T.lastSeen + ' ' + ago((now - lastMs) / 1000));
    } else {
      result.tg = 'none';
      setState(els.tg, 'none', T.noData, '');
    }
    updateHud();
  }

  var tgBusy = false;
  function checkTelegram() {
    var topic = (cfg.telegramTopic || '').trim();
    if (!topic) {
      result.tg = 'none';
      setState(els.tg, 'none', T.noData, '');
      updateHud();
      return;
    }
    if (tgBusy) return;
    tgBusy = true;
    fetch(ntfyUrl(topic, '2m'), { cache: 'no-store' })
      .then(function (r) { return r.text(); })
      .then(function (text) {
        var last = lastMessageTime(text);
        tgBusy = false;
        if (last) { renderTelegram(last); return; }
        var cached = parseInt(read(TG_KEY) || '0', 10) || 0;
        if (cached && Date.now() - cached < 12 * 3600 * 1000) { renderTelegram(cached); return; }
        // за 2 минуты тихо и в кэше пусто — смотрим, был ли пинг вообще за 12 часов
        fetch(ntfyUrl(topic, '12h'), { cache: 'no-store' })
          .then(function (r) { return r.text(); })
          .then(function (text2) { renderTelegram(lastMessageTime(text2)); })
          .catch(function () { renderTelegram(0); });
      })
      .catch(function () {
        tgBusy = false;
        setState(els.tg, 'error', T.noConn, '');
      });
  }

  /* ---------------- Discord (Lanyard) ---------------- */

  function activityText(data) {
    if (data.listening_to_spotify && data.spotify && data.spotify.song) {
      return T.listening + ' ' + data.spotify.song + ' — ' + (data.spotify.artist || '');
    }
    var acts = Array.isArray(data.activities) ? data.activities : [];
    for (var i = 0; i < acts.length; i++) {
      if (acts[i] && acts[i].type === 0 && acts[i].name) return T.playing + ' ' + acts[i].name;
    }
    return '';
  }

  function checkDiscord() {
    var id = (cfg.discordId || '').trim();
    if (!/^\d{15,25}$/.test(id)) {
      result.dc = 'none';
      if (els.dc) els.dc.removeAttribute('href');
      setState(els.dc, 'none', T.noData, '');
      updateHud();
      return;
    }
    if (els.dc) {
      els.dc.href = 'https://discord.com/users/' + id;
      els.dc.target = '_blank';
      els.dc.rel = 'noopener noreferrer';
    }
    fetch('https://api.lanyard.rest/v1/users/' + id, { cache: 'no-store' })
      .then(function (r) { return r.json(); })
      .then(function (json) {
        if (!json || !json.success || !json.data) {
          result.dc = 'none';
          setState(els.dc, 'none', T.noData, '');
          updateHud();
          return;
        }
        var d = json.data;
        var u = d.discord_user || {};
        if (els.dcUser) els.dcUser.textContent = u.global_name || u.username || 'Discord';
        var st = d.discord_status || 'offline';
        if (st === 'online') {
          result.dc = 'online';
          setState(els.dc, 'online', T.online, activityText(d));
        } else if (st === 'idle') {
          result.dc = 'idle';
          setState(els.dc, 'idle', T.idle, activityText(d));
        } else if (st === 'dnd') {
          result.dc = 'dnd';
          setState(els.dc, 'dnd', T.dnd, activityText(d));
        } else {
          result.dc = 'offline';
          setState(els.dc, 'offline', T.offline, '');
        }
        updateHud();
      })
      .catch(function () {
        result.dc = 'error';
        setState(els.dc, 'error', T.noConn, '');
        updateHud();
      });
  }

  /* ---------------- init ---------------- */

  if (els.tgUser) els.tgUser.textContent = '@' + ((cfg.telegramUser || 'Voices1337').replace(/^@/, ''));
  if (els.tg) setState(els.tg, 'loading', T.loading, '');
  if (els.dc) setState(els.dc, 'loading', T.loading, '');
  if (els.dcUser) els.dcUser.textContent = '—';

  var tickTimer = null;
  function refresh() { checkTelegram(); checkDiscord(); }

  refresh();
  tickTimer = window.setInterval(function () {
    if (document.hidden) return;
    refresh();
  }, 25000);

  document.addEventListener('visibilitychange', function () {
    if (!document.hidden) refresh();
  });
  window.addEventListener('online', refresh);

  // Экспорт для отладки/тестов
  window.VOICES_PRESENCE_API = { refresh: refresh, state: result };
})();
