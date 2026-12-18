/* ============================================================
   VOICES // PORTFOLIO — SCRIPTS
   Навігація, reveal-анімації, лічильники, інтерактивний canvas у hero
   ============================================================ */
(function () {
  'use strict';

  var reduceMotion = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* ---------------- mobile nav ---------------- */
  var navToggle = document.getElementById('navToggle');
  var navMenu = document.getElementById('navLinks');

  function closeMenu() {
    if (!navMenu || !navToggle) return;
    navMenu.classList.remove('open');
    navToggle.classList.remove('is-open');
    navToggle.setAttribute('aria-expanded', 'false');
  }

  if (navToggle && navMenu) {
    navToggle.addEventListener('click', function () {
      var open = navMenu.classList.toggle('open');
      navToggle.classList.toggle('is-open', open);
      navToggle.setAttribute('aria-expanded', open ? 'true' : 'false');
    });
    navMenu.querySelectorAll('a').forEach(function (a) {
      a.addEventListener('click', closeMenu);
    });
    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape') closeMenu();
    });
  }

  /* ---------------- active nav link ---------------- */
  var navAnchors = Array.prototype.slice.call(document.querySelectorAll('.nav__menu a[href^="#"]'));
  var navSections = navAnchors.map(function (a) {
    return document.querySelector(a.getAttribute('href'));
  }).filter(Boolean);

  if ('IntersectionObserver' in window && navSections.length) {
    var navIO = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) {
        if (!en.isIntersecting) return;
        navAnchors.forEach(function (a) {
          a.classList.toggle('is-active', a.getAttribute('href') === '#' + en.target.id);
        });
      });
    }, { rootMargin: '-45% 0px -50% 0px', threshold: 0 });
    navSections.forEach(function (s) { navIO.observe(s); });
  }

  /* ---------------- reveal on scroll ---------------- */
  var revealEls = Array.prototype.slice.call(document.querySelectorAll('.reveal'));
  if ('IntersectionObserver' in window && !reduceMotion) {
    var revealIO = new IntersectionObserver(function (entries, obs) {
      entries.forEach(function (en) {
        if (!en.isIntersecting) return;
        en.target.classList.add('visible');
        obs.unobserve(en.target);
      });
    }, { threshold: 0.12, rootMargin: '0px 0px -40px 0px' });
    revealEls.forEach(function (el) { revealIO.observe(el); });
  } else {
    revealEls.forEach(function (el) { el.classList.add('visible'); });
  }

  /* ---------------- stats count-up ---------------- */
  var statNums = Array.prototype.slice.call(document.querySelectorAll('.stat__num[data-target]'));

  function runCounter(el) {
    var target = parseInt(el.getAttribute('data-target'), 10) || 0;
    var plusEl = el.querySelector('i');
    var plus = plusEl ? plusEl.outerHTML : '';
    if (reduceMotion) {
      el.innerHTML = target + plus;
      return;
    }
    var start = null;
    var dur = 1100;
    function step(now) {
      if (start === null) start = now;
      var p = Math.min(1, (now - start) / dur);
      var eased = 1 - Math.pow(1 - p, 3);
      el.innerHTML = Math.round(target * eased) + plus;
      if (p < 1) window.requestAnimationFrame(step);
    }
    window.requestAnimationFrame(step);
  }

  if ('IntersectionObserver' in window && statNums.length) {
    var statIO = new IntersectionObserver(function (entries, obs) {
      entries.forEach(function (en) {
        if (!en.isIntersecting) return;
        runCounter(en.target);
        obs.unobserve(en.target);
      });
    }, { threshold: 0.6 });
    statNums.forEach(function (el) { statIO.observe(el); });
  } else {
    statNums.forEach(runCounter);
  }

  /* ---------------- live HUD: clock + scroll progress ---------------- */
  var clockEl = document.getElementById('hudClock');
  if (clockEl) {
    var pad2 = function (n) { return n < 10 ? '0' + n : '' + n; };
    var renderClock = function () {
      var d = new Date();
      clockEl.textContent = pad2(d.getHours()) + ':' + pad2(d.getMinutes()) + ':' + pad2(d.getSeconds());
    };
    renderClock();
    window.setInterval(renderClock, 1000);
  }

  var progressEl = document.getElementById('scrollProgress');
  if (progressEl) {
    var progressRaf = null;
    var renderProgress = function () {
      progressRaf = null;
      var doc = document.documentElement;
      var max = (doc.scrollHeight || 0) - window.innerHeight;
      var y = window.pageYOffset || doc.scrollTop || 0;
      var ratio = max > 0 ? Math.max(0, Math.min(1, y / max)) : 0;
      progressEl.style.transform = 'scaleX(' + ratio.toFixed(4) + ')';
    };
    var onScroll = function () {
      if (progressRaf === null) progressRaf = window.requestAnimationFrame(renderProgress);
    };
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', onScroll);
    renderProgress();
  }

  /* ---------------- full-page canvas: hex grid + nodes ---------------- */
  var canvas = document.getElementById('bgCanvas');
  if (!canvas) return;
  var ctx = canvas.getContext('2d');
  if (!ctx) return;

  var W = 0;
  var H = 0;
  var dpr = 1;
  var HEX_R = 36;
  var hexes = [];
  var particles = [];
  var mouse = { x: -9999, y: -9999, active: false };
  var rafId = null;
  var startTime = performance.now();

  function hash2(x, y) {
    var n = Math.sin(x * 127.1 + y * 311.7) * 43758.5453;
    return n - Math.floor(n);
  }

  function buildHexes() {
    hexes = [];
    var hs = HEX_R * 1.5;
    var vs = Math.sqrt(3) * HEX_R;
    var cols = Math.ceil(W / hs) + 2;
    var rows = Math.ceil(H / vs) + 2;
    for (var c = -1; c < cols; c++) {
      for (var r = -1; r < rows; r++) {
        var x = c * hs;
        var y = r * vs + (Math.abs(c % 2) === 1 ? vs / 2 : 0);
        var h1 = hash2(c * 1.37 + 3.1, r * 2.11 - 1.7);
        var type = 0;
        if (h1 > 0.925) type = 1;
        else if (h1 > 0.888) type = 2;
        else if (h1 > 0.8) type = 3;
        hexes.push({
          x: x,
          y: y,
          type: type,
          phase: h1 * 6.283,
          glyph: Math.floor(hash2(c * 0.73 + 9.2, r * 1.19 + 4.4) * 4)
        });
      }
    }
  }

  function buildParticles() {
    particles = [];
    var count = Math.max(34, Math.min(84, Math.round(W * H / 24000)));
    for (var i = 0; i < count; i++) {
      particles.push({
        x: Math.random() * W,
        y: Math.random() * H,
        vx: (Math.random() - 0.5) * 0.5,
        vy: (Math.random() - 0.5) * 0.5,
        r: Math.random() * 1.9 + 0.7,
        teal: Math.random() < 0.3,
        a: Math.random() * 0.35 + 0.35
      });
    }
  }

  function resize() {
    dpr = Math.min(window.devicePixelRatio || 1, 2);
    W = canvas.clientWidth || window.innerWidth;
    H = canvas.clientHeight || window.innerHeight;
    canvas.width = Math.max(1, Math.round(W * dpr));
    canvas.height = Math.max(1, Math.round(H * dpr));
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    buildHexes();
    buildParticles();
  }

  function hexPath(x, y, R) {
    for (var i = 0; i < 6; i++) {
      var a = Math.PI / 3 * i;
      var px = x + R * Math.cos(a);
      var py = y + R * Math.sin(a);
      if (i === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    ctx.closePath();
  }

  function glyphFor(g, x, y, color) {
    var s = HEX_R * 0.3;
    ctx.fillStyle = color;
    ctx.strokeStyle = color;
    if (g === 0) {
      ctx.beginPath();
      ctx.moveTo(x, y - s * 0.9);
      ctx.lineTo(x + s, y + s * 0.7);
      ctx.lineTo(x - s, y + s * 0.7);
      ctx.closePath();
      ctx.fill();
    } else if (g === 1) {
      ctx.fillRect(x - s, y - s * 0.6, s * 2, s * 0.45);
      ctx.fillRect(x - s, y + s * 0.12, s * 1.3, s * 0.45);
    } else if (g === 2) {
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(x, y, s * 0.68, 0, Math.PI * 2);
      ctx.stroke();
    } else {
      ctx.lineWidth = 3;
      ctx.lineCap = 'square';
      ctx.beginPath();
      ctx.moveTo(x - s * 0.6, y - s * 0.6);
      ctx.lineTo(x + s * 0.25, y);
      ctx.lineTo(x - s * 0.6, y + s * 0.6);
      ctx.stroke();
    }
  }

  function draw(now) {
    var t = (now - startTime) / 1000;
    ctx.clearRect(0, 0, W, H);

    /* hex grid */
    var R = HEX_R;
    for (var i = 0; i < hexes.length; i++) {
      var h = hexes[i];
      var dx = h.x - mouse.x;
      var dy = h.y - mouse.y;
      var dist = Math.sqrt(dx * dx + dy * dy);
      var heat = mouse.active && dist < 230 ? Math.pow(1 - dist / 230, 1.6) : 0;
      var pulse = 0.5 + 0.5 * Math.sin(t * 1.1 + h.phase);

      ctx.beginPath();
      hexPath(h.x, h.y, R - 2);

      if (h.type === 1) {
        ctx.fillStyle = 'rgba(255,43,43,' + Math.min(0.72, 0.16 + 0.05 * pulse + heat * 0.5).toFixed(3) + ')';
        ctx.fill();
        ctx.strokeStyle = 'rgba(255,96,86,' + Math.min(0.85, 0.16 + 0.22 * pulse + heat * 0.45).toFixed(3) + ')';
        ctx.lineWidth = 1;
        ctx.stroke();
        glyphFor(h.glyph, h.x, h.y, 'rgba(7,5,6,' + Math.min(1, 0.55 + 0.15 * pulse + heat * 0.4).toFixed(3) + ')');
      } else if (h.type === 2) {
        ctx.fillStyle = 'rgba(58,232,207,' + Math.min(0.62, 0.1 + 0.04 * pulse + heat * 0.46).toFixed(3) + ')';
        ctx.fill();
        ctx.strokeStyle = 'rgba(58,232,207,' + Math.min(0.8, 0.16 + 0.18 * pulse + heat * 0.45).toFixed(3) + ')';
        ctx.lineWidth = 1;
        ctx.stroke();
        glyphFor(h.glyph, h.x, h.y, 'rgba(7,5,6,' + Math.min(1, 0.55 + 0.15 * pulse + heat * 0.4).toFixed(3) + ')');
      } else if (h.type === 3) {
        ctx.fillStyle = 'rgba(255,43,43,' + (0.03 + heat * 0.15).toFixed(3) + ')';
        ctx.fill();
        ctx.strokeStyle = 'rgba(255,64,58,' + (0.09 + heat * 0.42).toFixed(3) + ')';
        ctx.lineWidth = 1;
        ctx.stroke();
      } else {
        ctx.strokeStyle = 'rgba(244,239,231,' + (0.045 + heat * 0.3).toFixed(3) + ')';
        ctx.lineWidth = 1;
        ctx.stroke();
        if (heat > 0.02) {
          ctx.fillStyle = 'rgba(255,43,43,' + (heat * 0.16).toFixed(3) + ')';
          ctx.fill();
        }
      }
    }

    /* particles + links */
    for (var a = 0; a < particles.length; a++) {
      var p = particles[a];
      if (!reduceMotion) {
        if (mouse.active) {
          var pdx = p.x - mouse.x;
          var pdy = p.y - mouse.y;
          var pd = Math.sqrt(pdx * pdx + pdy * pdy);
          if (pd < 170 && pd > 0.5) {
            var force = (170 - pd) / 170;
            p.vx += (pdx / pd) * force * 0.55;
            p.vy += (pdy / pd) * force * 0.55;
          }
        }
        p.x += p.vx;
        p.y += p.vy;
        p.vx *= 0.985;
        p.vy *= 0.985;
        if (p.x < -10) p.x = W + 10;
        if (p.x > W + 10) p.x = -10;
        if (p.y < -10) p.y = H + 10;
        if (p.y > H + 10) p.y = -10;
      }

      ctx.beginPath();
      ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
      ctx.fillStyle = p.teal ? 'rgba(58,232,207,' + p.a.toFixed(2) + ')' : 'rgba(255,74,66,' + p.a.toFixed(2) + ')';
      ctx.fill();

      for (var b = a + 1; b < particles.length; b++) {
        var q = particles[b];
        var ddx = p.x - q.x;
        var ddy = p.y - q.y;
        var dd = Math.sqrt(ddx * ddx + ddy * ddy);
        if (dd < 135) {
          ctx.beginPath();
          ctx.moveTo(p.x, p.y);
          ctx.lineTo(q.x, q.y);
          ctx.strokeStyle = (p.teal || q.teal ? 'rgba(70,205,190,' : 'rgba(255,78,68,') + (0.16 * (1 - dd / 135)).toFixed(3) + ')';
          ctx.lineWidth = 0.8;
          ctx.stroke();
        }
      }
    }

    if (mouse.active) {
      var glow = ctx.createRadialGradient(mouse.x, mouse.y, 0, mouse.x, mouse.y, 170);
      glow.addColorStop(0, 'rgba(255,43,43,0.1)');
      glow.addColorStop(1, 'rgba(255,43,43,0)');
      ctx.fillStyle = glow;
      ctx.fillRect(mouse.x - 170, mouse.y - 170, 340, 340);
    }
  }

  function loop(now) {
    rafId = null;
    draw(now);
    if (!reduceMotion && !document.hidden) {
      rafId = window.requestAnimationFrame(loop);
    }
  }

  function start() {
    if (rafId !== null || reduceMotion) return;
    rafId = window.requestAnimationFrame(loop);
  }

  function stop() {
    if (rafId !== null) {
      window.cancelAnimationFrame(rafId);
      rafId = null;
    }
  }

  function clearMouse() {
    mouse.active = false;
    mouse.x = -9999;
    mouse.y = -9999;
    if (reduceMotion) draw(performance.now());
  }

  window.addEventListener('pointermove', function (e) {
    mouse.x = e.clientX;
    mouse.y = e.clientY;
    mouse.active = mouse.x >= 0 && mouse.y >= 0 && mouse.x <= W && mouse.y <= H;
    if (reduceMotion) draw(performance.now());
  }, { passive: true });
  document.addEventListener('mouseleave', clearMouse);
  window.addEventListener('blur', clearMouse);

  document.addEventListener('visibilitychange', function () {
    if (document.hidden) stop();
    else start();
  });

  var resizeTimer = null;
  window.addEventListener('resize', function () {
    window.clearTimeout(resizeTimer);
    resizeTimer = window.setTimeout(function () {
      resize();
      if (reduceMotion) draw(performance.now());
    }, 120);
  });

  resize();
  draw(performance.now());
  start();
})();
