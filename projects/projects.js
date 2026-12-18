/*
 * VOICES // PROJECTS MODAL
 * ------------------------------------------------------------
 * Клик по карточке проекта открывает окно с описанием, этапами и кодом.
 * Ссылки вида #project-p01 работают как обычные якоря (можно кинуть ссылку).
 * Закрытие: крестик, клик по фону, Esc или кнопка «Назад» в браузере.
 */
(function () {
  'use strict';

  var data = window.PORTFOLIO_PROJECTS;
  if (!data || !data.items) return;

  var LANG = (document.documentElement.lang || 'uk').toLowerCase().indexOf('ru') === 0 ? 'ru' : 'uk';
  var I18N = {
    uk: {
      how: 'ЯК ЦЕ ПРАЦЮЄ',
      copy: 'КОПІЮВАТИ',
      copied: 'СКОПІЙОВАНО',
      copyFail: 'НЕ ВДАЛОСЯ',
      close: 'Закрити проєкт',
      prev: 'ПОПЕРЕДНІЙ',
      next: 'НАСТУПНИЙ'
    },
    ru: {
      how: 'КАК ЭТО РАБОТАЕТ',
      copy: 'КОПИРОВАТЬ',
      copied: 'СКОПИРОВАНО',
      copyFail: 'НЕ ПОЛУЧИЛОСЬ',
      close: 'Закрыть проект',
      prev: 'ПРЕДЫДУЩИЙ',
      next: 'СЛЕДУЮЩИЙ'
    }
  };
  var T = I18N[LANG];

  function esc(s) {
    return String(s == null ? '' : s)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  /* ---------------- syntax highlight ---------------- */

  function wrapTokens(code, re, classes) {
    var out = '', last = 0, m;
    re.lastIndex = 0;
    while ((m = re.exec(code))) {
      if (m.index > last) out += esc(code.slice(last, m.index));
      var cls = 'tok-x';
      for (var g = 1; g < m.length; g++) {
        if (m[g] !== undefined) { cls = classes[g - 1]; break; }
      }
      out += '<span class="' + cls + '">' + esc(m[0]) + '</span>';
      last = re.lastIndex;
      if (m[0].length === 0) re.lastIndex++;
    }
    if (last < code.length) out += esc(code.slice(last));
    return out;
  }

  var RE_PY = /(#[^\n]*)|([rbfuRBFU]{0,2}(?:"""[\s\S]*?"""|'''[\s\S]*?'''|"(?:\\.|[^"\\\n])*"|'(?:\\.|[^'\\\n])*'))|(@[A-Za-z_][\w.]*)|\b(\d+(?:\.\d+)?)\b|\b(False|None|True|and|as|assert|async|await|break|class|continue|def|del|elif|else|except|finally|for|from|global|if|import|in|is|lambda|nonlocal|not|or|pass|raise|return|try|while|with|yield|self)\b|\b([A-Za-z_]\w*)(?=\()/g;
  var RE_JS = /(\/\/[^\n]*|\/\*[\s\S]*?\*\/)|('(?:\\.|[^'\\\n])*'|"(?:\\.|[^"\\\n])*")|\b(\d+(?:\.\d+)?)\b|\b(async|await|break|case|catch|class|const|continue|default|delete|do|else|export|extends|false|finally|for|function|if|import|in|instanceof|let|new|null|of|return|super|switch|this|throw|true|try|typeof|var|void|while|yield)\b|\b([A-Za-z_$][\w$]*)(?=\()/g;
  var RE_CSS = /(\/\*[\s\S]*?\*\/)|("[^"\n]*"|'[^'\n]*')|(#[0-9a-fA-F]{3,8}\b)|(@[a-z-]+)|\b(\d+(?:\.\d+)?(?:px|rem|em|vw|vh|s|ms|%|deg)?)\b|([a-z-]+)(?=\s*:)|([a-z-]+)(?=\s*\()/g;

  function highlight(code, lang) {
    if (lang === 'python') return wrapTokens(code, RE_PY, ['tok-c', 'tok-s', 'tok-d', 'tok-n', 'tok-k', 'tok-f']);
    if (lang === 'javascript') return wrapTokens(code, RE_JS, ['tok-c', 'tok-s', 'tok-n', 'tok-k', 'tok-f']);
    if (lang === 'css') return wrapTokens(code, RE_CSS, ['tok-c', 'tok-s', 'tok-n', 'tok-d', 'tok-n', 'tok-t', 'tok-f']);
    return esc(code);
  }

  /* ---------------- modal ---------------- */

  var modal = null;
  var M = {};
  var currentId = null;
  var lastFocus = null;
  var pushedByUs = false;
  var copyCodes = [];

  function projectList() {
    return data.order.map(function (id) { return data.items[id]; }).filter(Boolean);
  }

  function buildModal() {
    modal = document.createElement('div');
    modal.className = 'pmodal';
    modal.id = 'pmodal';
    modal.hidden = true;
    modal.innerHTML =
      '<div class="pmodal__backdrop" data-close></div>' +
      '<div class="pmodal__window" role="dialog" aria-modal="true" aria-labelledby="pmodalTitle">' +
        '<div class="pmodal__bar">' +
          '<span class="panel__dots" aria-hidden="true"><i></i><i></i><i></i></span>' +
          '<span class="pmodal__file" id="pmodalFile"></span>' +
          '<button class="pmodal__close" id="pmodalClose" type="button" aria-label="' + esc(T.close) + '">✕ <span>ESC</span></button>' +
        '</div>' +
        '<div class="pmodal__scroll" id="pmodalScroll" tabindex="-1">' +
          '<div class="pmodal__hero">' +
            '<div>' +
              '<span class="project__cat" id="pmodalCat"></span>' +
              '<h2 id="pmodalTitle"></h2>' +
              '<p id="pmodalSummary"></p>' +
              '<div class="project__tags" id="pmodalTags"></div>' +
            '</div>' +
            '<div class="pmodal__facts" id="pmodalFacts"></div>' +
          '</div>' +
          '<div class="pmodal__cols">' +
            '<section>' +
              '<h3 class="pmodal__block-title">' + esc(T.how) + '</h3>' +
              '<ol class="pmodal__steps" id="pmodalSteps"></ol>' +
            '</section>' +
            '<section class="pmodal__code" id="pmodalCode" aria-label="CODE"></section>' +
          '</div>' +
          '<div class="pmodal__foot">' +
            '<button class="pmodal__nav" id="pmodalPrev" type="button"></button>' +
            '<span class="pmodal__counter" id="pmodalCounter"></span>' +
            '<button class="pmodal__nav" id="pmodalNext" type="button"></button>' +
          '</div>' +
        '</div>' +
      '</div>';
    document.body.appendChild(modal);

    M = {
      window: modal.querySelector('.pmodal__window'),
      scroll: document.getElementById('pmodalScroll'),
      file: document.getElementById('pmodalFile'),
      close: document.getElementById('pmodalClose'),
      cat: document.getElementById('pmodalCat'),
      title: document.getElementById('pmodalTitle'),
      summary: document.getElementById('pmodalSummary'),
      tags: document.getElementById('pmodalTags'),
      facts: document.getElementById('pmodalFacts'),
      steps: document.getElementById('pmodalSteps'),
      code: document.getElementById('pmodalCode'),
      prev: document.getElementById('pmodalPrev'),
      next: document.getElementById('pmodalNext'),
      counter: document.getElementById('pmodalCounter')
    };

    modal.addEventListener('click', function (e) {
      var t = e.target;
      if (!t || !t.closest) return;
      if (t.closest('[data-close]') || t.closest('#pmodalClose')) { closeProject(false); return; }
      var copyBtn = t.closest('[data-copy]');
      if (copyBtn) {
        var block = copyBtn.closest('.codeblock');
        var all = Array.prototype.slice.call(M.code.querySelectorAll('.codeblock'));
        var idx = all.indexOf(block);
        if (idx >= 0 && copyCodes[idx] != null) copyText(copyCodes[idx], copyBtn);
        return;
      }
      var nav = t.closest('[data-go]');
      if (nav) openProject(nav.dataset.go, 'replace');
    });
  }

  function render(id) {
    var item = data.items[id];
    if (!item) return;
    currentId = id;
    var list = projectList();
    var idx = data.order.indexOf(id);

    M.file.textContent = 'PROJECTS // ' + item.num + ' // ' + item.title;
    M.cat.textContent = item.cat[LANG] || item.cat.uk;
    M.title.textContent = item.title;
    M.summary.textContent = item.summary[LANG] || item.summary.uk;
    M.tags.innerHTML = (item.stack || []).map(function (s) { return '<span>' + esc(s) + '</span>'; }).join('');
    M.facts.innerHTML = (item.facts || []).map(function (f) {
      return '<div class="pmodal__fact"><span>' + esc(f.k[LANG] || f.k.uk) + '</span><b>' + esc(f.v) + '</b></div>';
    }).join('');
    M.steps.innerHTML = ((item.steps[LANG] || item.steps.uk) || []).map(function (st) {
      return '<li><h4>' + esc(st.t) + '</h4><p>' + esc(st.d) + '</p></li>';
    }).join('');
    copyCodes = (item.snippets || []).map(function (sn) { return sn.code; });
    M.code.innerHTML = (item.snippets || []).map(function (sn, i) {
      return '<div class="codeblock">' +
        '<div class="codeblock__bar">' +
          '<span class="codeblock__file">' + esc(sn.file) + '</span>' +
          '<span class="codeblock__lang">' + esc(sn.lang) + '</span>' +
          '<button class="codeblock__copy" type="button" data-copy aria-label="' + esc(T.copy) + ' ' + esc(sn.file) + '">' + esc(T.copy) + '</button>' +
        '</div>' +
        '<pre><code>' + highlight(sn.code, sn.lang) + '</code></pre>' +
      '</div>';
    }).join('');

    var prev = list[(idx - 1 + list.length) % list.length];
    var next = list[(idx + 1) % list.length];
    if (prev && next) {
      M.prev.textContent = '← ' + T.prev + ' · ' + prev.num;
      M.next.textContent = T.next + ' · ' + next.num + ' →';
      M.prev.dataset.go = data.order[(idx - 1 + list.length) % list.length];
      M.next.dataset.go = data.order[(idx + 1) % list.length];
    }
    M.counter.textContent = item.num + ' / ' + (list.length < 10 ? '0' + list.length : list.length) + '  ·  ' + (idx + 1) + ' / ' + list.length;
    if (M.scroll) M.scroll.scrollTop = 0;
  }

  function urlWithoutHash() {
    return window.location.pathname + window.location.search;
  }

  // mode: 'push' — новая запись в истории (клик по карточке),
  //       'replace' — заменить текущую (листание проектов), false — без истории
  function openProject(id, mode) {
    if (!data.items[id]) return;
    if (!modal) buildModal();
    if (!modal.hidden && currentId === id) return;
    if (modal.hidden) lastFocus = document.activeElement;
    render(id);
    if (modal.hidden) {
      modal.hidden = false;
      document.body.classList.add('is-locked');
    }
    if (mode === 'push') {
      try {
        window.history.pushState({ project: id }, '', '#project-' + id);
        pushedByUs = true;
      } catch (e) { window.location.hash = 'project-' + id; }
    } else if (mode === 'replace') {
      try { window.history.replaceState({ project: id }, '', '#project-' + id); }
      catch (e) { window.location.hash = 'project-' + id; }
    }
    window.setTimeout(function () {
      if (modal && !modal.hidden) { try { M.close.focus(); } catch (e) {} }
    }, 40);
  }

  function closeProject(fromHistory) {
    if (!modal || modal.hidden) return;
    modal.hidden = true;
    document.body.classList.remove('is-locked');
    currentId = null;
    if (!fromHistory) {
      if (pushedByUs) {
        pushedByUs = false;
        window.history.back();
      } else {
        try { window.history.replaceState(null, '', urlWithoutHash()); } catch (e) {}
      }
    }
    if (lastFocus && typeof lastFocus.focus === 'function') {
      try { lastFocus.focus(); } catch (e) {}
    }
    lastFocus = null;
  }

  function idFromHash() {
    var m = /^#project-(p\d{2})$/.exec(window.location.hash || '');
    return m && data.items[m[1]] ? m[1] : null;
  }

  function syncFromHash() {
    var id = idFromHash();
    if (id) openProject(id, false);
    else closeProject(true);
  }

  /* ---------------- copy ---------------- */

  function fallbackCopy(text) {
    try {
      var ta = document.createElement('textarea');
      ta.value = text;
      ta.setAttribute('readonly', '');
      ta.style.position = 'fixed';
      ta.style.left = '-9999px';
      document.body.appendChild(ta);
      ta.select();
      var ok = document.execCommand('copy');
      document.body.removeChild(ta);
      return ok;
    } catch (e) { return false; }
  }

  function copyText(text, btn) {
    function done(ok) {
      btn.textContent = ok ? T.copied : T.copyFail;
      btn.classList.toggle('is-done', ok);
      window.setTimeout(function () {
        btn.textContent = T.copy;
        btn.classList.remove('is-done');
      }, 1600);
    }
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(text).then(function () { done(true); }, function () { done(fallbackCopy(text)); });
    } else {
      done(fallbackCopy(text));
    }
  }

  /* ---------------- keyboard / focus ---------------- */

  document.addEventListener('keydown', function (e) {
    if (!modal || modal.hidden) return;
    if (e.key === 'Escape') { e.preventDefault(); closeProject(false); return; }
    if (e.key === 'Tab') {
      var items = Array.prototype.slice.call(modal.querySelectorAll('button, [href]')).filter(function (el) {
        return !el.disabled && el.offsetParent !== null;
      });
      if (!items.length) return;
      var first = items[0], last = items[items.length - 1];
      if (e.shiftKey && (document.activeElement === first || !modal.contains(document.activeElement))) {
        e.preventDefault(); last.focus();
      } else if (!e.shiftKey && document.activeElement === last) {
        e.preventDefault(); first.focus();
      }
    }
  });

  /* ---------------- init ---------------- */

  var links = document.querySelectorAll('.project__link[href^="#project-"]');
  Array.prototype.forEach.call(links, function (a) {
    a.addEventListener('click', function (e) {
      var href = a.getAttribute('href') || '';
      var m = /^#project-(p\d{2})$/.exec(href);
      if (!m || !data.items[m[1]]) return;
      e.preventDefault();
      openProject(m[1], 'push');
    });
  });

  window.addEventListener('popstate', syncFromHash);
  window.addEventListener('hashchange', syncFromHash);

  if (idFromHash()) syncFromHash();
})();
