/*
 * VOICES // MUSIC PLAYER
 * ------------------------------------------------------------
 * Відтворення: локальні mp3-файли сайту (music/audio/) через HTML5 <audio> —
 * без YouTube-вбудовувань, реклами та сторонніх плеєрів.
 * Слова: LRCLIB (lrclib.net) — синхронізований LRC, кешується в localStorage.
 * Керування: play/pause, перемотка (waveform + клавіатура), гучність, mute,
 *            попередній/наступний трек, shuffle, repeat (off → all → one).
 */
(function () {
  'use strict';

  var tracks = Array.isArray(window.PORTFOLIO_TRACKS) ? window.PORTFOLIO_TRACKS : [];
  var root = document.getElementById('player');
  if (!root || !tracks.length) return;

  function $(id) { return document.getElementById(id); }

  var rawLang = (document.documentElement.lang || 'uk').toLowerCase();
  var LANG = rawLang.indexOf('ru') === 0 ? 'ru' : rawLang.indexOf('en') === 0 ? 'en' : 'uk';
  var I18N = {
    uk: {
      loading: 'ЗАВАНТАЖЕННЯ…',
      ready: 'ГОТОВО',
      playing: 'ВІДТВОРЕННЯ',
      paused: 'ПАУЗА',
      buffering: 'БУФЕРИЗАЦІЯ…',
      ended: 'ЗАВЕРШЕНО',
      error: 'ТРЕК НЕДОСТУПНИЙ',
      openAudio: 'ВІДКРИТИ АУДІОФАЙЛ ↗',
      lyrLoading: 'ЗАВАНТАЖЕННЯ СЛІВ…',
      lyrEmpty: 'СЛОВА НЕ ЗНАЙДЕНО',
      lyrError: 'СЛОВА НЕДОСТУПНІ',
      play: 'Відтворити',
      pause: 'Пауза',
      muteOn: 'Вимкнути звук',
      muteOff: 'Увімкнути звук',
      repeatOff: 'Повтор: вимкнено',
      repeatAll: 'Повтор: весь плейліст',
      repeatOne: 'Повтор: один трек',
      track: 'Трек',
      soundHint: 'УВІМКНУТИ ЗВУК'
    },
    ru: {
      loading: 'ЗАГРУЗКА…',
      ready: 'ГОТОВО',
      playing: 'ВОСПРОИЗВЕДЕНИЕ',
      paused: 'ПАУЗА',
      buffering: 'БУФЕРИЗАЦИЯ…',
      ended: 'ЗАВЕРШЕНО',
      error: 'ТРЕК НЕДОСТУПЕН',
      openAudio: 'ОТКРЫТЬ АУДИОФАЙЛ ↗',
      lyrLoading: 'ЗАГРУЗКА СЛОВ…',
      lyrEmpty: 'СЛОВА НЕ НАЙДЕНЫ',
      lyrError: 'СЛОВА НЕДОСТУПНЫ',
      play: 'Воспроизвести',
      pause: 'Пауза',
      muteOn: 'Выключить звук',
      muteOff: 'Включить звук',
      repeatOff: 'Повтор: выключен',
      repeatAll: 'Повтор: весь плейлист',
      repeatOne: 'Повтор: один трек',
      track: 'Трек',
      soundHint: 'ВКЛЮЧИТЬ ЗВУК'
    },
    en: {
      loading: 'LOADING…',
      ready: 'READY',
      playing: 'PLAYING',
      paused: 'PAUSED',
      buffering: 'BUFFERING…',
      ended: 'ENDED',
      error: 'TRACK UNAVAILABLE',
      openAudio: 'OPEN AUDIO FILE ↗',
      lyrLoading: 'LOADING LYRICS…',
      lyrEmpty: 'LYRICS NOT FOUND',
      lyrError: 'LYRICS UNAVAILABLE',
      play: 'Play',
      pause: 'Pause',
      muteOn: 'Mute',
      muteOff: 'Unmute',
      repeatOff: 'Repeat: off',
      repeatAll: 'Repeat: all',
      repeatOne: 'Repeat: one',
      track: 'Track',
      soundHint: 'TAP TO ENABLE SOUND'
    }
  };
  var T = I18N[LANG];

  // Слова подсвечиваются с небольшим опережением, чтобы караоке не отставало
  // от звука (декодер и вывод звуку додають кілька десятих секунди).
  // Точну подстройку для конкретного трека можна задати через syncOffset в tracks.js
  // (плюс — слова раніше, минус — позже).
  var LYRIC_LEAD = 0.3;

  var els = {
    screen: $('playerScreen'),
    screenBg: $('screenBg'),
    screenArt: $('screenArt'),
    screenOverlay: $('screenOverlay'),
    cover: $('coverImg'),
    vinyl: $('vinyl'),
    tag: $('trackTag'),
    title: $('trackTitle'),
    artist: $('trackArtist'),
    status: $('playerStatus'),
    fallback: $('trackFallback'),
    eq: $('eq'),
    mute: $('muteBtn'),
    prev: $('prevBtn'),
    play: $('playBtn'),
    next: $('nextBtn'),
    lyrics: $('lyrics'),
    lPrev: $('lyricPrev'),
    lCur: $('lyricCurrent'),
    lNext: $('lyricNext'),
    wave: $('wave'),
    waveBars: $('waveBars'),
    waveHead: $('waveHead'),
    tCur: $('timeCurrent'),
    tDur: $('timeDuration'),
    shuffle: $('shuffleBtn'),
    repeat: $('repeatBtn'),
    repeatBadge: $('repeatBadge'),
    volume: $('volume'),
    volumeVal: $('volumeVal'),
    counter: $('trackCounter'),
    playlist: $('playlist')
  };

  // Один HTML5-аудіоелемент на весь плеєр: джерело змінюється при перемиканні треку.
  var audio = new Audio();
  audio.id = 'playerAudio';
  audio.preload = 'auto';
  audio.hidden = true;
  root.appendChild(audio);

  var KEY = 'voices_player_';

  function load(key, fallback) {
    try {
      var v = window.localStorage.getItem(key);
      return v === null ? fallback : v;
    } catch (e) { return fallback; }
  }
  function save(key, value) {
    try { window.localStorage.setItem(key, String(value)); } catch (e) {}
  }
  function clampInt(value, min, max) {
    if (typeof value !== 'number' || isNaN(value)) return min;
    return Math.max(min, Math.min(max, value));
  }
  function pad2(n) { return (n < 10 ? '0' : '') + n; }
  function fmt(sec) {
    sec = Math.max(0, Math.floor(sec || 0));
    var m = Math.floor(sec / 60);
    var s = sec % 60;
    return m + ':' + (s < 10 ? '0' : '') + s;
  }

  var storedRepeat = load(KEY + 'repeat', 'off');
  if (['off', 'all', 'one'].indexOf(storedRepeat) === -1) storedRepeat = 'off';

  var state = {
    index: clampInt(parseInt(load(KEY + 'track_v2', '0'), 10), 0, tracks.length - 1),
    volume: clampInt(parseInt(load(KEY + 'volume', '70'), 10), 0, 100),
    shuffle: load(KEY + 'shuffle', '0') === '1',
    repeat: storedRepeat,
    muted: false,
    playing: false,
    buffering: false,
    ended: false,
    error: false,
    current: 0,
    duration: 0,
    pendingSeek: null,
    seekPreview: null,
    dragging: false,
    lrc: [],
    lrcIndex: -2,
    lyricStatus: 'idle',
    lyricToken: 0,
    waveBars: [],
    waveCount: 0,
    playedCount: -1,
    clock: { time: 0, at: 0, valid: false },
    autoplayMuted: false,
    autoplayBlocked: false
  };

  function resetClock() {
    state.clock.valid = false;
  }

  /* ---------------- status / play UI ---------------- */

  function setStatus(text) {
    if (els.status) els.status.textContent = text;
  }

  function showFallback(show) {
    if (!els.fallback) return;
    if (show) {
      var tr = tracks[state.index];
      els.fallback.href = tr.audio || '#';
      els.fallback.textContent = T.openAudio;
      els.fallback.hidden = false;
    } else {
      els.fallback.hidden = true;
      els.fallback.removeAttribute('href');
    }
  }

  function updatePlayUI() {
    var active = state.playing || state.buffering;
    if (els.play) {
      els.play.classList.toggle('is-playing', active);
      els.play.setAttribute('aria-label', active ? T.pause : T.play);
    }
    if (els.vinyl) els.vinyl.classList.toggle('is-spinning', active);
    if (els.screen) els.screen.classList.toggle('is-playing', active);
    if (els.eq) els.eq.classList.toggle('is-on', state.playing);
    if ('mediaSession' in navigator) {
      try { navigator.mediaSession.playbackState = state.playing ? 'playing' : 'paused'; } catch (e) {}
    }
  }

  function updateMuteUI() {
    if (!els.mute) return;
    var silent = state.muted || state.volume === 0;
    els.mute.classList.toggle('is-muted', silent);
    els.mute.setAttribute('aria-label', silent ? T.muteOff : T.muteOn);
    if (els.volumeVal) els.volumeVal.textContent = (silent ? 0 : state.volume) + '%';
  }

  function applyVolume() {
    if (els.volume) {
      els.volume.value = state.volume;
      els.volume.style.setProperty('--val', state.volume + '%');
    }
    updateMuteUI();
    audio.volume = Math.max(0, Math.min(1, state.volume / 100));
    audio.muted = state.muted || state.autoplayMuted;
  }

  /* ---------------- autoplay + sound hint ---------------- */

  var soundHint = null;

  function ensureSoundHint() {
    if (soundHint) return soundHint;
    soundHint = document.createElement('button');
    soundHint.type = 'button';
    soundHint.className = 'sound-hint';
    soundHint.id = 'soundHint';
    soundHint.innerHTML = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 9v6h4l5 4V5L8 9H4z" fill="currentColor" stroke="none"/><path d="M16.5 8.5a5 5 0 010 7"/><path d="M19 6a8.5 8.5 0 010 12"/></svg><span></span>';
    soundHint.querySelector('span').textContent = T.soundHint;
    soundHint.setAttribute('aria-label', T.soundHint);
    soundHint.addEventListener('click', function (e) {
      e.preventDefault();
      unmuteAutoplay();
    });
    document.body.appendChild(soundHint);
    return soundHint;
  }

  function showSoundHint(show) {
    var el = ensureSoundHint();
    el.classList.toggle('is-visible', !!show);
  }

  // Браузер может заблокировать автозапуск со звуком. Тогда запускаем трек
  // без звука (чтобы плеєр і караоке йшли далі) і показуємо кнопку
  // «Увімкнути звук»: будь-який клік чи клавіша повертають звук.
  function unmuteAutoplay() {
    if (!state.autoplayMuted && !state.autoplayBlocked) return;
    state.autoplayMuted = false;
    state.autoplayBlocked = false;
    showSoundHint(false);
    state.muted = false;
    applyVolume();
    if (state.playing) return;
    requestPlay();
  }

  function onPlayRejected(err) {
    if (err && err.name === 'AbortError') return;
    if (err && err.name === 'NotAllowedError') {
      if (!state.muted && state.volume > 0 && !state.autoplayMuted) {
        state.autoplayMuted = true;
        applyVolume();
        showSoundHint(true);
        var p;
        try { p = audio.play(); } catch (e) { p = null; }
        if (p && typeof p.then === 'function') {
          p.then(null, function (err2) {
            if (err2 && err2.name === 'NotAllowedError' && state.autoplayMuted) {
              state.autoplayMuted = false;
              state.autoplayBlocked = true;
              applyVolume();
              showSoundHint(true);
              setStatus(T.ready);
              updatePlayUI();
            }
          });
        }
      } else {
        state.autoplayBlocked = true;
        showSoundHint(true);
      }
      return;
    }
    if (err && err.name === 'NotSupportedError') onAudioError();
  }

  function requestPlay() {
    if (state.error) return;
    if (!audio.paused && !audio.ended) return;
    var p;
    try { p = audio.play(); } catch (e) { onPlayRejected(e); return; }
    if (p && typeof p.then === 'function') p.then(null, onPlayRejected);
  }

  function applyModes() {
    if (els.shuffle) {
      els.shuffle.classList.toggle('is-active', state.shuffle);
      els.shuffle.setAttribute('aria-pressed', state.shuffle ? 'true' : 'false');
    }
    if (els.repeat) {
      els.repeat.classList.toggle('is-active', state.repeat !== 'off');
      els.repeat.classList.toggle('is-one', state.repeat === 'one');
      els.repeat.setAttribute('aria-pressed', state.repeat !== 'off' ? 'true' : 'false');
      els.repeat.setAttribute('aria-label', state.repeat === 'all' ? T.repeatAll : state.repeat === 'one' ? T.repeatOne : T.repeatOff);
    }
    if (els.repeatBadge) els.repeatBadge.hidden = state.repeat !== 'one';
  }

  /* ---------------- playlist ---------------- */

  function buildPlaylist() {
    var frag = document.createDocumentFragment();
    tracks.forEach(function (tr, i) {
      var li = document.createElement('li');
      var btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'track';
      btn.dataset.index = String(i);
      btn.setAttribute('aria-label', T.track + ' ' + (i + 1) + ': ' + tr.title + ' — ' + tr.artist);

      var num = document.createElement('span');
      num.className = 'track__num';
      num.textContent = pad2(i + 1);

      var img = document.createElement('img');
      img.className = 'track__cover';
      img.src = tr.cover;
      img.alt = '';
      img.loading = 'lazy';
      img.width = 40;
      img.height = 40;

      var meta = document.createElement('span');
      meta.className = 'track__meta';
      var name = document.createElement('span');
      name.className = 'track__name';
      name.textContent = tr.title;
      var artist = document.createElement('span');
      artist.className = 'track__artist';
      artist.textContent = tr.artist;
      meta.appendChild(name);
      meta.appendChild(artist);

      var dur = document.createElement('span');
      dur.className = 'track__dur';
      dur.textContent = fmt(tr.duration || 0);

      btn.appendChild(num);
      btn.appendChild(img);
      btn.appendChild(meta);
      btn.appendChild(dur);

      btn.addEventListener('click', function () {
        var idx = Number(btn.dataset.index);
        if (idx === state.index) togglePlay();
        else selectTrack(idx, true);
      });

      li.appendChild(btn);
      frag.appendChild(li);
    });
    els.playlist.innerHTML = '';
    els.playlist.appendChild(frag);
  }

  function highlightPlaylist() {
    var btns = els.playlist.querySelectorAll('.track');
    for (var i = 0; i < btns.length; i++) {
      var on = Number(btns[i].dataset.index) === state.index;
      btns[i].classList.toggle('is-active', on);
      if (on) btns[i].setAttribute('aria-current', 'true');
      else btns[i].removeAttribute('aria-current');
    }
  }

  /* ---------------- waveform ---------------- */

  function hashSeed(str) {
    var h = 2166136261;
    for (var i = 0; i < str.length; i++) {
      h ^= str.charCodeAt(i);
      h = Math.imul(h, 16777619);
    }
    return h >>> 0;
  }

  function buildWave(track, idx) {
    var seed = hashSeed((track.audio || track.title || 'track') + '::' + idx);
    function rnd() {
      seed += 0x6D2B79F5;
      var t = seed;
      t = Math.imul(t ^ (t >>> 15), t | 1);
      t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    }
    var N = 92;
    var frag = document.createDocumentFragment();
    var bars = [];
    for (var i = 0; i < N; i++) {
      var x = i / (N - 1);
      var env = 0.34 + 0.42 * Math.sin(Math.PI * x) + 0.18 * Math.sin(i * 0.55 + idx * 1.7);
      var v = 0.24 + 0.66 * Math.pow(rnd(), 1.35) * (0.55 + 0.45 * Math.max(0, env));
      if (i % 11 === 0) v = Math.min(1, v * 1.18);
      v = Math.max(0.2, Math.min(1, v));
      var b = document.createElement('i');
      b.className = 'wave__bar';
      b.style.setProperty('--h', v.toFixed(2));
      frag.appendChild(b);
      bars.push(b);
    }
    els.waveBars.innerHTML = '';
    els.waveBars.appendChild(frag);
    state.waveBars = bars;
    state.waveCount = N;
    state.playedCount = -1;
  }

  function renderWave(t, dur) {
    var frac = dur > 0 ? Math.min(1, Math.max(0, t / dur)) : 0;
    var count = Math.round(frac * state.waveCount);
    if (count !== state.playedCount) {
      var bars = state.waveBars;
      var prev = state.playedCount < 0 ? 0 : state.playedCount;
      var from = Math.min(prev, count);
      var to = Math.max(prev, count);
      for (var i = from; i < to; i++) {
        if (bars[i]) bars[i].classList.toggle('is-played', i < count);
      }
      state.playedCount = count;
    }
    els.waveHead.style.left = (frac * 100).toFixed(2) + '%';
    els.wave.setAttribute('aria-valuenow', String(Math.round(frac * 100)));
    els.wave.setAttribute('aria-valuetext', fmt(t) + ' / ' + fmt(dur));
    els.tCur.textContent = fmt(t);
    els.tDur.textContent = fmt(dur);
  }

  /* ---------------- lyrics (LRC) ---------------- */

  // offset — на сколько секунд показать слова РАНЬШЕ (плюс — раньше, минус — позже)
  function parseLRC(text, offset) {
    offset = offset || 0;
    if (!text) return [];
    var raw = [];
    var lines = String(text).replace(/\r/g, '').split('\n');
    for (var i = 0; i < lines.length; i++) {
      var line = lines[i];
      var re = /\[(\d{1,3}):(\d{1,2})(?:[.:](\d{1,3}))?\]/g;
      var m, times = [], last = 0;
      while ((m = re.exec(line))) {
        var frac = m[3] ? parseFloat('0.' + m[3]) : 0;
        times.push(parseInt(m[1], 10) * 60 + parseInt(m[2], 10) + frac);
        last = re.lastIndex;
      }
      if (!times.length) continue;
      var txt = line.slice(last)
        .replace(/<[^>]*>/g, '')
        .replace(/K\*\*ken/gi, 'Kraken')
        .trim();
      for (var k = 0; k < times.length; k++) {
        raw.push({ time: Math.max(0, times[k] - offset), text: txt });
      }
    }
    raw.sort(function (a, b) { return a.time - b.time; });
    var out = [];
    for (var j = 0; j < raw.length; j++) {
      var end = j + 1 < raw.length ? raw[j + 1].time : raw[j].time + 12;
      if (raw[j].text) {
        if (end - raw[j].time > 14) end = raw[j].time + 14;
        out.push({ time: raw[j].time, end: end, text: raw[j].text });
      } else {
        if (out.length) out[out.length - 1].end = raw[j].time;
      }
    }
    return out;
  }

  function setLineTime(el, line) {
    if (line) el.dataset.time = String(line.time);
    else el.removeAttribute('data-time');
  }

  function setLyricMessage(text) {
    state.lrcIndex = -2;
    els.lPrev.textContent = '';
    els.lNext.textContent = '';
    els.lCur.textContent = text;
    els.lCur.classList.add('is-message');
    els.lCur.classList.remove('swap', 'is-fast');
    setLineTime(els.lPrev, null);
    setLineTime(els.lCur, null);
    setLineTime(els.lNext, null);
    els.lCur.style.setProperty('--fill', '0%');
  }

  function renderLyrics(t, force) {
    if (state.lyricStatus !== 'ready' || !state.lrc.length) return;
    var lines = state.lrc;
    var lo = 0, hi = lines.length - 1, idx = -1;
    while (lo <= hi) {
      var mid = (lo + hi) >> 1;
      if (lines[mid].time <= t) { idx = mid; lo = mid + 1; }
      else hi = mid - 1;
    }
    if (idx !== state.lrcIndex || force) {
      var oldText = els.lCur.textContent;
      state.lrcIndex = idx;
      els.lCur.classList.remove('is-message');
      var prev = idx > 0 ? lines[idx - 1] : null;
      var cur = idx >= 0 ? lines[idx] : null;
      var next = idx + 1 < lines.length ? lines[idx + 1] : (idx < 0 ? lines[0] : null);
      els.lPrev.textContent = prev ? prev.text : '';
      els.lCur.textContent = cur ? cur.text : '♪';
      els.lNext.textContent = next ? next.text : '';
      setLineTime(els.lPrev, prev);
      setLineTime(els.lCur, cur);
      setLineTime(els.lNext, next);
      // Короткие строки (быстрый речитатив) показываем сразу целиком,
      // без торопливой «допечатки» и без резкой смены соседних строк.
      var curSpan = cur ? Math.max(0.25, cur.end - cur.time) : 0;
      els.lCur.classList.toggle('is-fast', !!cur && curSpan < 1.35);
      var sameText = !!cur && oldText === cur.text;
      if (!force && !sameText) {
        els.lCur.classList.remove('swap');
        void els.lCur.offsetWidth;
        els.lCur.classList.add('swap');
      }
    }
    if (idx < 0) {
      els.lCur.style.setProperty('--fill', '100%');
      return;
    }
    var line = lines[idx];
    var span = Math.max(0.25, line.end - line.time);
    if (span < 1.35) {
      els.lCur.style.setProperty('--fill', '100%');
      return;
    }
    var p = Math.min(1, Math.max(0, (t - line.time) / span));
    els.lCur.style.setProperty('--fill', (p * 100).toFixed(1) + '%');
  }

  function loadLyrics(track, token) {
    state.lyricStatus = 'loading';
    state.lrc = [];
    setLyricMessage(T.lyrLoading);

    var shift = (track.syncOffset || 0) + LYRIC_LEAD;

    if (track.lrc) {
      var inline = parseLRC(track.lrc, shift);
      if (inline.length) { applyLyrics(inline); return; }
    }
    if (!track.lrclib) {
      state.lyricStatus = 'empty';
      setLyricMessage(T.lyrEmpty);
      return;
    }

    var cacheKey = KEY + 'lrc_' + track.lrclib;
    var cached = load(cacheKey, null);
    if (cached) {
      var parsed = parseLRC(cached, shift);
      if (parsed.length) { applyLyrics(parsed); return; }
    }

    fetch('https://lrclib.net/api/get/' + track.lrclib, { headers: { 'Accept': 'application/json' } })
      .then(function (r) {
        if (!r.ok) throw new Error('HTTP ' + r.status);
        return r.json();
      })
      .then(function (data) {
        if (token !== state.lyricToken) return;
        var synced = data && data.syncedLyrics;
        if (!synced) {
          state.lyricStatus = 'empty';
          setLyricMessage(T.lyrEmpty);
          return;
        }
        save(cacheKey, synced);
        var parsed2 = parseLRC(synced, shift);
        if (token !== state.lyricToken) return;
        if (!parsed2.length) {
          state.lyricStatus = 'empty';
          setLyricMessage(T.lyrEmpty);
          return;
        }
        applyLyrics(parsed2);
      })
      .catch(function () {
        if (token !== state.lyricToken) return;
        state.lyricStatus = 'error';
        setLyricMessage(T.lyrError);
      });
  }

  function applyLyrics(lines) {
    state.lrc = lines;
    state.lrcIndex = -2;
    state.lyricStatus = 'ready';
    renderLyrics(state.current || 0, true);
  }

  /* ---------------- media session ---------------- */

  function updateMediaSession(tr) {
    if (!('mediaSession' in navigator)) return;
    try {
      navigator.mediaSession.metadata = new window.MediaMetadata({
        title: tr.title,
        artist: tr.artist,
        album: 'Voices // Playlist',
        artwork: [{ src: tr.cover, sizes: '400x400', type: 'image/svg+xml' }]
      });
    } catch (e) {}
  }

  /* ---------------- track selection ---------------- */

  function selectTrack(i, autoplay) {
    state.index = ((i % tracks.length) + tracks.length) % tracks.length;
    save(KEY + 'track_v2', state.index);
    var tr = tracks[state.index];

    state.current = 0;
    state.duration = tr.duration || 0;
    state.pendingSeek = null;
    state.dragging = false;
    state.seekPreview = null;
    state.playedCount = -1;
    state.ended = false;
    state.error = false;
    state.playing = false;
    state.buffering = false;
    state.clock.valid = false;
    state.autoplayMuted = false;
    state.autoplayBlocked = false;
    showSoundHint(false);
    showFallback(false);

    els.title.textContent = tr.title;
    els.artist.textContent = tr.artist;
    els.tag.textContent = 'SIGNAL // ' + pad2(state.index + 1);
    els.counter.textContent = pad2(state.index + 1) + ' / ' + pad2(tracks.length);
    els.cover.src = tr.cover;
    els.cover.alt = tr.title + ' — ' + tr.artist;
    if (els.screenBg) els.screenBg.src = tr.cover;
    if (els.screenArt) els.screenArt.src = tr.cover;
    if (els.screenArt) els.screenArt.alt = tr.title + ' — ' + tr.artist;
    highlightPlaylist();

    buildWave(tr, state.index);
    renderWave(0, state.duration);

    state.lyricToken++;
    loadLyrics(tr, state.lyricToken);
    updateMediaSession(tr);

    try { audio.pause(); } catch (e) {}
    audio.src = tr.audio;
    try { audio.load(); } catch (e) {}
    applyVolume();
    setStatus(autoplay ? T.loading : T.ready);
    updatePlayUI();
    if (autoplay) requestPlay();
  }

  /* ---------------- playback controls ---------------- */

  function togglePlay() {
    if (state.autoplayMuted || state.autoplayBlocked) {
      unmuteAutoplay();
      return;
    }
    if (audio.paused || audio.ended) requestPlay();
    else {
      try { audio.pause(); } catch (e) {}
    }
  }

  function nextIndex(auto) {
    if (state.shuffle && tracks.length > 1) {
      var r = state.index;
      while (r === state.index) r = Math.floor(Math.random() * tracks.length);
      return r;
    }
    if (state.index + 1 < tracks.length) return state.index + 1;
    if (auto && state.repeat === 'off') return -1;
    return 0;
  }

  function nextTrack() {
    var ni = nextIndex(false);
    selectTrack(ni, true);
  }

  function prevTrack() {
    if ((audio.currentTime || 0) > 3) { seekToTime(0); return; }
    selectTrack(state.index - 1, true);
  }

  function handleEnded() {
    if (state.repeat === 'one') {
      state.ended = false;
      state.playing = true;
      try { audio.currentTime = 0; } catch (e) {}
      requestPlay();
      updatePlayUI();
      return;
    }
    var ni = nextIndex(true);
    if (ni === -1) {
      state.playing = false;
      state.buffering = false;
      setStatus(T.ended);
      updatePlayUI();
      try { audio.pause(); audio.currentTime = 0; } catch (e) {}
      state.current = 0;
      renderWave(0, state.duration);
      renderLyrics(0, true);
      return;
    }
    selectTrack(ni, true);
  }

  function seekToTime(sec) {
    var dur = state.duration || tracks[state.index].duration || 0;
    if (!dur) return;
    sec = Math.max(0, Math.min(dur - 0.05, sec));
    state.current = sec;
    state.ended = false;
    resetClock();
    if (!audio.error && audio.readyState >= 1) {
      try { audio.currentTime = sec; } catch (e) {}
    } else {
      state.pendingSeek = sec;
    }
    renderWave(sec, dur);
    renderLyrics(sec);
  }

  /* ---------------- audio events ---------------- */

  function onAudioPlay() {
    state.ended = false;
    state.playing = true;
    state.buffering = false;
    setStatus(T.playing);
    updatePlayUI();
  }

  function onAudioPlaying() {
    state.ended = false;
    state.playing = true;
    state.buffering = false;
    setStatus(T.playing);
    updatePlayUI();
  }

  function onAudioPause() {
    if (!audio.paused) return; // застаріла подія від попереднього треку
    state.playing = false;
    state.buffering = false;
    if (!state.ended && !state.error) setStatus(T.paused);
    updatePlayUI();
  }

  function onAudioEnded() {
    state.playing = false;
    state.buffering = false;
    state.ended = true;
    updatePlayUI();
    handleEnded();
  }

  function onAudioError() {
    if (!audio.src) return;
    state.error = true;
    state.ended = false;
    state.playing = false;
    state.buffering = false;
    state.autoplayMuted = false;
    state.autoplayBlocked = false;
    showSoundHint(false);
    applyVolume();
    resetClock();
    setStatus(T.error);
    showFallback(true);
    updatePlayUI();
  }

  function syncDuration() {
    if (isFinite(audio.duration) && audio.duration > 0) {
      state.duration = audio.duration;
    }
  }

  audio.addEventListener('loadedmetadata', function () {
    syncDuration();
    if (state.pendingSeek !== null) {
      var s = state.pendingSeek;
      state.pendingSeek = null;
      try { audio.currentTime = s; } catch (e) {}
    }
  });
  audio.addEventListener('durationchange', syncDuration);
  audio.addEventListener('play', onAudioPlay);
  audio.addEventListener('playing', onAudioPlaying);
  audio.addEventListener('pause', onAudioPause);
  audio.addEventListener('waiting', function () {
    if (audio.paused) return;
    state.buffering = true;
    setStatus(T.buffering);
    updatePlayUI();
  });
  audio.addEventListener('canplay', function () {
    syncDuration();
    if (state.buffering) {
      state.buffering = false;
      if (state.playing) setStatus(T.playing);
      updatePlayUI();
    }
  });
  audio.addEventListener('ended', onAudioEnded);
  audio.addEventListener('error', onAudioError);

  /* ---------------- main loop ---------------- */

  function tick() {
    window.requestAnimationFrame(tick);
    var now = (window.performance && window.performance.now) ? window.performance.now() : Date.now();
    syncDuration();
    var dur = state.duration || tracks[state.index].duration || 0;
    var reported = audio.currentTime || 0;

    // Плавные часы: между обновлениями currentTime дорисовываем время сами
    // и мягко подтягиваемся к значению плеєра — караоке-подсветка идёт без рывков.
    var t;
    if (state.playing && !state.dragging && !state.buffering) {
      var c = state.clock;
      if (!c.valid) {
        c.time = reported;
        c.at = now;
        c.valid = true;
      } else {
        var predicted = c.time + (now - c.at) / 1000;
        var diff = reported - predicted;
        if (Math.abs(diff) > 0.9) c.time = reported; // перемотка / буферизация
        else c.time = predicted + diff * 0.1;
        c.at = now;
      }
      t = c.time;
    } else {
      state.clock.valid = false;
      t = reported;
    }

    if (state.dragging && state.seekPreview !== null) {
      t = state.seekPreview * dur;
    } else {
      state.current = t;
    }
    renderWave(t, dur);
    renderLyrics(t);
  }

  /* ---------------- events ---------------- */

  if (els.play) els.play.addEventListener('click', togglePlay);
  if (els.screenOverlay) els.screenOverlay.addEventListener('click', togglePlay);
  if (els.vinyl) els.vinyl.addEventListener('click', togglePlay);
  if (els.prev) els.prev.addEventListener('click', prevTrack);
  if (els.next) els.next.addEventListener('click', nextTrack);

  if (els.mute) {
    els.mute.addEventListener('click', function () {
      var wasAuto = state.autoplayMuted || state.autoplayBlocked;
      if (wasAuto) {
        state.autoplayMuted = false;
        state.autoplayBlocked = false;
        showSoundHint(false);
      }
      if (state.volume === 0 && !state.muted) {
        state.volume = 70;
        state.muted = false;
        save(KEY + 'volume', state.volume);
      } else {
        state.muted = !state.muted;
      }
      applyVolume();
      if (wasAuto && audio.paused) requestPlay();
    });
  }

  if (els.volume) {
    els.volume.addEventListener('input', function () {
      var wasAuto = state.autoplayMuted || state.autoplayBlocked;
      if (wasAuto) {
        state.autoplayMuted = false;
        state.autoplayBlocked = false;
        showSoundHint(false);
      }
      state.volume = clampInt(parseInt(els.volume.value, 10), 0, 100);
      if (state.volume > 0) state.muted = false;
      save(KEY + 'volume', state.volume);
      applyVolume();
      if (wasAuto && audio.paused) requestPlay();
    });
  }

  if (els.shuffle) {
    els.shuffle.addEventListener('click', function () {
      state.shuffle = !state.shuffle;
      save(KEY + 'shuffle', state.shuffle ? '1' : '0');
      applyModes();
    });
  }

  if (els.repeat) {
    els.repeat.addEventListener('click', function () {
      state.repeat = state.repeat === 'off' ? 'all' : state.repeat === 'all' ? 'one' : 'off';
      save(KEY + 'repeat', state.repeat);
      applyModes();
    });
  }

  if (els.lyrics) {
    els.lyrics.addEventListener('click', function (e) {
      var el = e.target && e.target.closest ? e.target.closest('[data-time]') : null;
      if (!el) return;
      var time = parseFloat(el.dataset.time);
      if (isFinite(time)) seekToTime(time + 0.02);
    });
  }

  if (els.wave) {
    var waveFraction = function (clientX) {
      var rect = els.wave.getBoundingClientRect();
      if (!rect.width) return 0;
      return Math.max(0, Math.min(1, (clientX - rect.left) / rect.width));
    };
    var updateScrub = function (fraction) {
      state.seekPreview = fraction;
      var dur = state.duration || tracks[state.index].duration || 0;
      var t = fraction * dur;
      renderWave(t, dur);
      renderLyrics(t);
    };
    els.wave.addEventListener('pointerdown', function (e) {
      if (e.button !== undefined && e.button !== 0) return;
      state.dragging = true;
      try { els.wave.setPointerCapture(e.pointerId); } catch (err) {}
      els.wave.classList.add('is-dragging');
      updateScrub(waveFraction(e.clientX));
    });
    els.wave.addEventListener('pointermove', function (e) {
      if (!state.dragging) return;
      updateScrub(waveFraction(e.clientX));
    });
    var endScrub = function () {
      if (!state.dragging) return;
      state.dragging = false;
      els.wave.classList.remove('is-dragging');
      var frac = state.seekPreview === null ? 0 : state.seekPreview;
      state.seekPreview = null;
      var dur = state.duration || tracks[state.index].duration || 0;
      seekToTime(frac * dur);
    };
    els.wave.addEventListener('pointerup', endScrub);
    els.wave.addEventListener('pointercancel', endScrub);
    els.wave.addEventListener('lostpointercapture', function () { if (state.dragging) endScrub(); });

    els.wave.addEventListener('keydown', function (e) {
      var dur = state.duration || tracks[state.index].duration || 0;
      if (!dur) return;
      var cur = state.current || 0;
      var handled = true;
      if (e.key === 'ArrowRight' || e.key === 'ArrowUp') seekToTime(cur + 5);
      else if (e.key === 'ArrowLeft' || e.key === 'ArrowDown') seekToTime(cur - 5);
      else if (e.key === 'Home') seekToTime(0);
      else if (e.key === 'End') seekToTime(dur - 1);
      else if (e.key === ' ' || e.key === 'Enter') togglePlay();
      else handled = false;
      if (handled) e.preventDefault();
    });
  }

  if ('mediaSession' in navigator) {
    try {
      navigator.mediaSession.setActionHandler('play', function () {
        if (state.autoplayMuted || state.autoplayBlocked) unmuteAutoplay();
        else requestPlay();
      });
      navigator.mediaSession.setActionHandler('pause', function () {
        try { audio.pause(); } catch (e) {}
      });
      navigator.mediaSession.setActionHandler('nexttrack', nextTrack);
      navigator.mediaSession.setActionHandler('previoustrack', prevTrack);
      navigator.mediaSession.setActionHandler('seekto', function (d) {
        if (d && typeof d.seekTime === 'number') seekToTime(d.seekTime);
      });
    } catch (e) {}
  }

  // Любое действие пользователя (клик/клавиша) снимает «тихий» автозапуск
  document.addEventListener('click', function () {
    if (state.autoplayMuted || state.autoplayBlocked) unmuteAutoplay();
  });
  document.addEventListener('keydown', function () {
    if (state.autoplayMuted || state.autoplayBlocked) unmuteAutoplay();
  });

  /* ---------------- init ---------------- */

  buildPlaylist();
  applyModes();
  applyVolume();
  // Всегда стартуем с первого трека (Лирика) и сразу запускаем воспроизведение
  selectTrack(0, true);
  tick();
})();
