(function () {
  'use strict';

  const STORAGE_KEY = 'vsh-theme';
  const SUN_SVG = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="4.2"/><path d="M12 2.5v2.2M12 19.3v2.2M4.93 4.93l1.56 1.56M17.51 17.51l1.56 1.56M2.5 12h2.2M19.3 12h2.2M4.93 19.07l1.56-1.56M17.51 6.49l1.56-1.56"/></svg>';
  const MOON_SVG = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M21 12.8A9 9 0 1 1 11.2 3a7 7 0 0 0 9.8 9.8Z"/></svg>';
  const ATOM_SVG = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><circle cx="12" cy="12" r="2"/><ellipse cx="12" cy="12" rx="9" ry="3.8" transform="rotate(30 12 12)"/><ellipse cx="12" cy="12" rx="9" ry="3.8" transform="rotate(-30 12 12)"/></svg>';
  const FLASK_SVG = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M9 3h6M10 3v6l-5 9a2 2 0 0 0 1.7 3h10.6a2 2 0 0 0 1.7-3l-5-9V3"/></svg>';
  const DNA_SVG = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><path d="M6 3c0 5 12 5 12 9s-12 4-12 9M18 3c0 5-12 5-12 9s12 4 12 9M8 7h8M8 17h8"/></svg>';

  function getSavedTheme() {
    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      if (saved === 'light' || saved === 'dark') return saved;
    } catch {}
    return 'dark';
  }

  function currentLang() {
    const raw = document.documentElement.getAttribute('lang') || '';
    if (['kk', 'ru', 'en'].includes(raw)) return raw;
    try {
      const saved = localStorage.getItem('vsh-lang');
      if (['kk', 'ru', 'en'].includes(saved)) return saved;
    } catch {}
    return 'kk';
  }

  function toggleLabel(theme) {
    const lang = currentLang();
    if (theme === 'light') {
      return { kk: 'Қараңғы режим', ru: 'Тёмная тема', en: 'Dark mode' }[lang];
    }
    return { kk: 'Жарық режим', ru: 'Светлая тема', en: 'Light mode' }[lang];
  }

  function syncButtons(theme) {
    const label = toggleLabel(theme);
    const icon = theme === 'light' ? MOON_SVG : SUN_SVG;
    document.querySelectorAll('[data-theme-toggle], #theme-toggle').forEach(btn => {
      btn.setAttribute('aria-label', label);
      btn.setAttribute('title', label);
      btn.setAttribute('aria-pressed', String(theme === 'light'));
      if (btn.classList.contains('ashyq-theme-toggle')) {
        btn.innerHTML = icon;
      }
    });
    const meta = document.querySelector('meta[name="theme-color"]');
    if (meta) meta.setAttribute('content', theme === 'light' ? '#fafafa' : '#000000');
  }

  function applyTheme(theme, persist = false) {
    const next = theme === 'light' ? 'light' : 'dark';
    document.documentElement.setAttribute('data-theme', next);
    if (persist) {
      try { localStorage.setItem(STORAGE_KEY, next); } catch {}
    }
    syncButtons(next);
  }

  function toggleTheme() {
    const current = document.documentElement.getAttribute('data-theme') === 'light' ? 'light' : 'dark';
    applyTheme(current === 'light' ? 'dark' : 'light', true);
  }

  function findHeaderSlot() {
    const authSlot = document.getElementById('ashyqAuthNavSlot');
    const authParent = authSlot?.parentElement;
    return (
      document.querySelector('.platform-header .header-actions') ||
      document.querySelector('.lab-header .header-actions') ||
      document.querySelector('.account-header-actions') ||
      document.querySelector('.slideai-header-controls') ||
      document.querySelector('.docs-header .header-right') ||
      (authParent && authParent !== document.body ? authParent : null) ||
      document.querySelector('header .header-actions') ||
      document.querySelector('header .header-right') ||
      document.querySelector('header .nav-actions') ||
      document.querySelector('.glass-header .stats') ||
      document.querySelector('.glass-header')
    );
  }

  function mountToggle() {
    if (!document.body || document.body.classList.contains('ashyq-home-v3')) return;

    const existingNative = document.querySelector('#theme-toggle:not(.ashyq-theme-toggle), [data-theme-toggle]:not(.ashyq-theme-toggle)');
    if (existingNative) {
      if (!existingNative.dataset.ashyqThemeWired) {
        existingNative.dataset.ashyqThemeWired = '1';
        existingNative.classList.add('ashyq-theme-toggle');
        existingNative.addEventListener('click', toggleTheme);
      }
      syncButtons(document.documentElement.getAttribute('data-theme') || getSavedTheme());
      return;
    }

    let btn = document.getElementById('ashyq-global-theme-toggle');
    if (!btn) {
      btn = document.createElement('button');
      btn.type = 'button';
      btn.id = 'ashyq-global-theme-toggle';
      btn.className = 'ashyq-theme-toggle';
      btn.setAttribute('data-theme-toggle', '');
      btn.addEventListener('click', toggleTheme);
    }

    const slot = findHeaderSlot();
    if (slot) {
      btn.classList.remove('ashyq-theme-fab');
      if (btn.parentElement !== slot) slot.append(btn);
    } else if (!btn.isConnected) {
      btn.classList.add('ashyq-theme-fab');
      document.body.append(btn);
    }

    syncButtons(document.documentElement.getAttribute('data-theme') || getSavedTheme());
  }

  // Signature 3 overlapping mini science rings beside hero kickers (matching index.html)
  function decorateHeroKickers() {
    if (!document.body || document.body.classList.contains('ashyq-home-v3')) return;
    const targets = document.querySelectorAll('.subjects-hero .subject-kicker, .catalog-hero .eyebrow, .atlas-intro .atlas-crumb');
    targets.forEach(el => {
      if (el.dataset.ashyqRinged) return;
      el.dataset.ashyqRinged = '1';
      el.classList.add('ashyq-kicker-pill');
      const wrap = document.createElement('div');
      wrap.className = 'ashyq-kicker-row';
      const rings = document.createElement('div');
      rings.className = 'ashyq-mini-rings';
      rings.setAttribute('aria-hidden', 'true');
      rings.innerHTML =
        '<span class="ashyq-mini-ring"><span class="ashyq-mini-core">' + ATOM_SVG + '</span></span>' +
        '<span class="ashyq-mini-ring"><span class="ashyq-mini-core">' + FLASK_SVG + '</span></span>' +
        '<span class="ashyq-mini-ring"><span class="ashyq-mini-core">' + DNA_SVG + '</span></span>';
      el.parentNode.insertBefore(wrap, el);
      wrap.append(rings, el);
    });
  }

  // Live Ambient Background Canvas (matches index.html waves, scientific orbits, bokeh & motes)
  function initUnifiedAmbientCanvas() {
    if (!document.body || document.body.classList.contains('ashyq-home-v3')) return;
    if (document.getElementById('ashyq-ambient-bg-canvas')) return;

    const canvas = document.createElement('canvas');
    canvas.id = 'ashyq-ambient-bg-canvas';
    canvas.setAttribute('aria-hidden', 'true');
    document.body.prepend(canvas);

    const ctx = canvas.getContext('2d', { alpha: false });
    if (!ctx) return;

    const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
    let width = 0, height = 0, dpr = 1;
    let rafId = null;
    let lastDraw = 0;
    const startTime = performance.now();

    const motes = Array.from({ length: 28 }, (_, i) => ({
      x: (i * 0.6180339887) % 1,
      y: ((i * 0.3819660113) + 0.13) % 1,
      r: 0.7 + (i % 4) * 0.35,
      vx: ((i % 7) - 3) * 0.000016,
      vy: -0.000022 - (i % 4) * 0.00001,
      phase: i * 1.4
    }));

    const bokehRings = Array.from({ length: 6 }, (_, i) => ({
      x: (0.1 + i * 0.16) % 0.92,
      y: (0.16 + ((i * 0.39) % 0.72)),
      r: 24 + (i % 4) * 16,
      speed: 0.13 + (i % 3) * 0.05,
      phase: i * 1.2
    }));

    function resize() {
      dpr = Math.min(window.devicePixelRatio || 1, 1.5);
      width = Math.max(1, window.innerWidth);
      height = Math.max(1, window.innerHeight);
      canvas.width = Math.floor(width * dpr);
      canvas.height = Math.floor(height * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      drawFrame((performance.now() - startTime) * 0.001);
    }

    function drawSilkBand(t, baseY, amp, freq, phase, colorInner, colorOuter, thickness) {
      ctx.save();
      ctx.beginPath();
      const step = Math.max(32, width / 22);
      ctx.moveTo(-40, height + 60);
      for (let x = -40; x <= width + 60; x += step) {
        const nx = x / width;
        const wave =
          Math.sin(nx * freq + t * 0.38 + phase) * amp +
          Math.cos(nx * (freq * 1.6) - t * 0.25 + phase * 0.7) * (amp * 0.45);
        ctx.lineTo(x, baseY + wave);
      }
      ctx.lineTo(width + 60, height + 60);
      ctx.closePath();

      const grad = ctx.createLinearGradient(0, baseY - amp - thickness, 0, baseY + amp + thickness * 1.3);
      grad.addColorStop(0, 'rgba(0,0,0,0)');
      grad.addColorStop(0.35, colorOuter);
      grad.addColorStop(0.55, colorInner);
      grad.addColorStop(0.8, colorOuter);
      grad.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = grad;
      ctx.fill();
      ctx.restore();
    }

    function drawFrame(t) {
      const isLight = document.documentElement.getAttribute('data-theme') === 'light';
      ctx.globalCompositeOperation = 'source-over';
      ctx.fillStyle = isLight ? '#fafafa' : '#000000';
      ctx.fillRect(0, 0, width, height);

      ctx.globalCompositeOperation = isLight ? 'multiply' : 'screen';

      const orbs = isLight
        ? [
            { x: width * (0.20 + Math.sin(t * 0.14) * 0.1), y: height * (0.22 + Math.cos(t * 0.11) * 0.08), r: Math.max(width, height) * 0.46, c1: 'rgba(199, 210, 254, 0.46)', c2: 'rgba(224, 231, 255, 0.14)' },
            { x: width * (0.80 + Math.cos(t * 0.12) * 0.1), y: height * (0.38 + Math.sin(t * 0.15) * 0.08), r: Math.max(width, height) * 0.44, c1: 'rgba(251, 207, 232, 0.40)', c2: 'rgba(252, 231, 243, 0.12)' },
            { x: width * (0.48 + Math.sin(t * 0.1 + 1.4) * 0.12), y: height * (0.78 + Math.cos(t * 0.13) * 0.08), r: Math.max(width, height) * 0.40, c1: 'rgba(186, 230, 253, 0.34)', c2: 'rgba(224, 242, 254, 0.10)' }
          ]
        : [
            { x: width * (0.20 + Math.sin(t * 0.14) * 0.1), y: height * (0.22 + Math.cos(t * 0.11) * 0.08), r: Math.max(width, height) * 0.46, c1: 'rgba(109, 40, 217, 0.28)', c2: 'rgba(30, 27, 75, 0.10)' },
            { x: width * (0.80 + Math.cos(t * 0.12) * 0.1), y: height * (0.38 + Math.sin(t * 0.15) * 0.08), r: Math.max(width, height) * 0.44, c1: 'rgba(219, 39, 119, 0.18)', c2: 'rgba(49, 46, 129, 0.08)' },
            { x: width * (0.48 + Math.sin(t * 0.1 + 1.4) * 0.12), y: height * (0.78 + Math.cos(t * 0.13) * 0.08), r: Math.max(width, height) * 0.40, c1: 'rgba(14, 165, 233, 0.15)', c2: 'rgba(15, 23, 42, 0.06)' }
          ];

      for (const orb of orbs) {
        const g = ctx.createRadialGradient(orb.x, orb.y, 0, orb.x, orb.y, orb.r);
        g.addColorStop(0, orb.c1);
        g.addColorStop(0.55, orb.c2);
        g.addColorStop(1, isLight ? 'rgba(255,255,255,0)' : 'rgba(0,0,0,0)');
        ctx.fillStyle = g;
        ctx.fillRect(0, 0, width, height);
      }

      if (isLight) {
        drawSilkBand(t, height * 0.44, height * 0.07, 3.0, 0.4, 'rgba(99, 102, 241, 0.09)', 'rgba(165, 180, 252, 0.025)', height * 0.16);
        drawSilkBand(t * 0.85, height * 0.62, height * 0.06, 4.0, 2.2, 'rgba(236, 72, 153, 0.075)', 'rgba(249, 168, 212, 0.02)', height * 0.14);
      } else {
        drawSilkBand(t, height * 0.44, height * 0.07, 3.0, 0.4, 'rgba(129, 140, 248, 0.10)', 'rgba(67, 56, 202, 0.03)', height * 0.16);
        drawSilkBand(t * 0.85, height * 0.62, height * 0.06, 4.0, 2.2, 'rgba(244, 114, 182, 0.08)', 'rgba(131, 24, 67, 0.02)', height * 0.14);
      }

      // Subtle slow-rotating orbital ellipses & drifting translucent bokeh rings
      ctx.globalCompositeOperation = 'source-over';
      const cx = width * 0.5;
      const cy = height * 0.46;
      const orbitRx = Math.min(width * 0.38, 460);
      const orbitRy = Math.min(height * 0.18, 140);
      for (const cfg of [
        { tilt: -0.22 + Math.sin(t * 0.08) * 0.03, speed: 0.2, offset: 0.5, scale: 1.0 },
        { tilt: 0.24 + Math.cos(t * 0.07) * 0.03, speed: -0.16, offset: 2.6, scale: 0.82 }
      ]) {
        const rx = orbitRx * cfg.scale;
        const ry = orbitRy * cfg.scale;
        ctx.save();
        ctx.translate(cx, cy);
        ctx.rotate(cfg.tilt);
        ctx.beginPath();
        ctx.ellipse(0, 0, rx, ry, 0, 0, Math.PI * 2);
        ctx.strokeStyle = isLight ? 'rgba(190, 24, 93, 0.075)' : 'rgba(255, 255, 255, 0.05)';
        ctx.lineWidth = 1;
        ctx.stroke();

        const a = t * cfg.speed + cfg.offset;
        const px = Math.cos(a) * rx;
        const py = Math.sin(a) * ry;
        const glow = ctx.createRadialGradient(px, py, 0, px, py, 9);
        glow.addColorStop(0, isLight ? 'rgba(219, 39, 119, 0.24)' : 'rgba(244, 114, 182, 0.34)');
        glow.addColorStop(1, 'rgba(219, 39, 119, 0)');
        ctx.fillStyle = glow;
        ctx.beginPath();
        ctx.arc(px, py, 9, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }

      for (const ring of bokehRings) {
        const bx = ring.x * width + Math.sin(t * ring.speed + ring.phase) * 22;
        const by = ring.y * height + Math.cos(t * ring.speed * 0.8 + ring.phase) * 18;
        const alpha = (isLight ? 0.045 : 0.035) + (0.5 + 0.5 * Math.sin(t * 0.6 + ring.phase)) * 0.03;
        ctx.beginPath();
        ctx.arc(bx, by, ring.r, 0, Math.PI * 2);
        ctx.strokeStyle = isLight ? `rgba(219, 112, 165, ${alpha.toFixed(3)})` : `rgba(196, 181, 253, ${alpha.toFixed(3)})`;
        ctx.lineWidth = 1;
        ctx.stroke();
      }

      for (const m of motes) {
        if (!reduceMotion.matches) {
          m.x = (m.x + m.vx + 1) % 1;
          m.y = (m.y + m.vy + 1) % 1;
        }
        const alpha = (isLight ? 0.06 : 0.09) + (isLight ? 0.10 : 0.16) * (0.5 + 0.5 * Math.sin(t * 1.3 + m.phase));
        ctx.fillStyle = isLight ? `rgba(30, 41, 59, ${alpha.toFixed(3)})` : `rgba(255, 255, 255, ${alpha.toFixed(3)})`;
        ctx.beginPath();
        ctx.arc(m.x * width, m.y * height, m.r, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    function loop(now) {
      if (document.hidden || reduceMotion.matches) {
        rafId = null;
        return;
      }
      // Cap at ~28fps on subpages so 3D WebGL labs stay buttery smooth
      if (now - lastDraw >= 35) {
        lastDraw = now;
        drawFrame((now - startTime) * 0.001);
      }
      rafId = requestAnimationFrame(loop);
    }

    function start() {
      if (reduceMotion.matches || rafId || document.hidden) return;
      rafId = requestAnimationFrame(loop);
    }

    resize();
    if (!reduceMotion.matches) start();
    window.addEventListener('resize', resize, { passive: true });
    document.addEventListener('visibilitychange', () => { if (!document.hidden) start(); });
    new MutationObserver(() => drawFrame((performance.now() - startTime) * 0.001))
      .observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] });
  }

  // Apply theme immediately before first paint
  applyTheme(getSavedTheme(), false);

  window.AshyqTheme = {
    get: () => document.documentElement.getAttribute('data-theme') || getSavedTheme(),
    set: theme => applyTheme(theme, true),
    toggle: toggleTheme
  };

  function boot() {
    initUnifiedAmbientCanvas();
    mountToggle();
    decorateHeroKickers();

    const observer = new MutationObserver(() => {
      const btn = document.getElementById('ashyq-global-theme-toggle');
      const slot = findHeaderSlot();
      if (slot && (!btn || btn.parentElement !== slot)) {
        mountToggle();
      } else if (!document.querySelector('[data-theme-toggle], #theme-toggle')) {
        mountToggle();
      }
      decorateHeroKickers();
    });
    observer.observe(document.body, { childList: true, subtree: true });

    new MutationObserver(() => {
      syncButtons(document.documentElement.getAttribute('data-theme') || getSavedTheme());
    }).observe(document.documentElement, { attributes: true, attributeFilter: ['lang'] });
  }

  window.addEventListener('storage', event => {
    if (event.key === STORAGE_KEY && (event.newValue === 'light' || event.newValue === 'dark')) {
      applyTheme(event.newValue, false);
    }
  });

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
  else boot();
})();
