(function () {
  'use strict';

  window.__ASHYQ_UNIFIED_HEADER__ = true;

  const STORAGE_KEY = 'vsh-theme';
  const SUN_SVG = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="4.2"/><path d="M12 2.5v2.2M12 19.3v2.2M4.93 4.93l1.56 1.56M17.51 17.51l1.56 1.56M2.5 12h2.2M19.3 12h2.2M4.93 19.07l1.56-1.56M17.51 6.49l1.56-1.56"/></svg>';
  const MOON_SVG = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M21 12.8A9 9 0 1 1 11.2 3a7 7 0 0 0 9.8 9.8Z"/></svg>';
  const ATOM_SVG = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><circle cx="12" cy="12" r="2"/><ellipse cx="12" cy="12" rx="9" ry="3.8" transform="rotate(30 12 12)"/><ellipse cx="12" cy="12" rx="9" ry="3.8" transform="rotate(-30 12 12)"/></svg>';
  const FLASK_SVG = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M9 3h6M10 3v6l-5 9a2 2 0 0 0 1.7 3h10.6a2 2 0 0 0 1.7-3l-5-9V3"/></svg>';
  const DNA_SVG = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><path d="M6 3c0 5 12 5 12 9s-12 4-12 9M18 3c0 5-12 5-12 9s12 4 12 9M8 7h8M8 17h8"/></svg>';

  const NAV_COPY = {
    kk: {
      home: 'Басты',
      labs: 'Зертханалар',
      subjects: 'Пәндер',
      slides: 'Слайдтар',
      docs: 'Құжаттар',
      games: 'Ойындар',
      check: 'Тексеру',
      history: 'Тарих атласы',
      signIn: 'Кіру / Тіркелу',
      account: 'Жеке кабинет'
    },
    ru: {
      home: 'Главная',
      labs: 'Лаборатории',
      subjects: 'Предметы',
      slides: 'Слайды',
      docs: 'Документы',
      games: 'Игры',
      check: 'Проверка',
      history: 'Атлас истории',
      signIn: 'Войти / Регистрация',
      account: 'Личный кабинет'
    },
    en: {
      home: 'Home',
      labs: 'Labs',
      subjects: 'Subjects',
      slides: 'Slides',
      docs: 'Docs',
      games: 'Games',
      check: 'AI Check',
      history: 'History Atlas',
      signIn: 'Sign in / Register',
      account: 'My Account'
    }
  };

  const NAV_ITEMS = [
    { key: 'home', href: 'index.html' },
    { key: 'labs', href: 'laboratories.html' },
    { key: 'subjects', href: 'subjects.html' },
    { key: 'slides', href: 'presentation.html' },
    { key: 'docs', href: 'docs.html' },
    { key: 'games', href: 'studio.html' },
    { key: 'check', href: 'checker.html' }
  ];

  function detectActiveNavKey() {
    const file = (location.pathname.split('/').pop() || 'index.html').toLowerCase();
    if (!file || file === 'index.html') return 'home';
    if (['subjects.html', 'history.html', 'biology.html', 'biology7.html', 'biology8.html'].includes(file)) return 'subjects';
    if (file === 'presentation.html') return 'slides';
    if (file === 'docs.html') return 'docs';
    if (file === 'studio.html') return 'games';
    if (file === 'checker.html') return 'check';
    if (['account.html', 'admin.html', 'offline.html'].includes(file)) return '';
    return 'labs';
  }

  const DEFAULT_MIGRATION_KEY = 'vsh-theme-default-v2';

  // These simulators and tools are drawn for a dark backdrop only. They keep it
  // whatever the saved preference is, and never overwrite that preference.
  const DARK_ONLY_PAGE = /^(biology[78]?|bio[78]_lab\d+|anatomy|genetics|molecules|periodic|ph_scale|photosynthesis|reactions|physics-codex|algo|binary|calculator|converter|crypto|fractals|graphing|logic|pythagoras|spiro|stopwatch|transform)(\.html)?$/;
  const darkOnly = DARK_ONLY_PAGE.test((location.pathname.split('/').pop() || '').toLowerCase());

  function getSavedTheme() {
    if (darkOnly) return 'dark';
    try {
      if (!localStorage.getItem(DEFAULT_MIGRATION_KEY)) {
        localStorage.setItem(DEFAULT_MIGRATION_KEY, '1');
        localStorage.removeItem(STORAGE_KEY);
      }
      const saved = localStorage.getItem(STORAGE_KEY);
      if (saved === 'light' || saved === 'dark') return saved;
    } catch {}
    return 'light';
  }

  function currentLang() {
    try {
      const saved = localStorage.getItem('vsh-lang');
      if (['kk', 'ru', 'en'].includes(saved)) return saved;
    } catch {}
    const raw = document.documentElement.getAttribute('lang') || '';
    if (['kk', 'ru', 'en'].includes(raw)) return raw;
    return 'kk';
  }

  let isSwitchingLang = false;

  function syncUnifiedHeaderCopy() {
    const lang = currentLang();
    const copy = NAV_COPY[lang] || NAV_COPY.kk;
    document.querySelectorAll('[data-uh-label]').forEach(el => {
      const k = el.dataset.uhLabel;
      if (copy[k]) el.textContent = copy[k];
    });
    document.querySelectorAll('[data-uh-lang]').forEach(btn => {
      const active = btn.dataset.uhLang === lang;
      btn.classList.toggle('active', active);
      btn.setAttribute('aria-pressed', String(active));
    });
    const mobileSignIn = document.getElementById('ashyqUhMobileSignIn');
    if (mobileSignIn) {
      const loggedIn = Boolean(window.AshyqAuth?.isLoggedIn?.());
      mobileSignIn.textContent = loggedIn ? copy.account : copy.signIn;
    }
  }

  function switchPlatformLang(lang) {
    if (!['kk', 'ru', 'en'].includes(lang) || isSwitchingLang) return;
    isSwitchingLang = true;
    try {
      try { localStorage.setItem('vsh-lang', lang); } catch {}
      document.documentElement.setAttribute('lang', lang);
      syncUnifiedHeaderCopy();
      syncButtons(document.documentElement.getAttribute('data-theme') || getSavedTheme());

      if (typeof window.setLang === 'function') {
        try { window.setLang(lang); } catch {}
      }

      const accSel = document.getElementById('account-language');
      if (accSel && accSel.value !== lang) {
        accSel.value = lang;
        accSel.dispatchEvent(new Event('change', { bubbles: true }));
      }

      const nativeLangBtn = document.querySelector(`.lab-header [data-lang="${lang}"]`);
      if (nativeLangBtn && !nativeLangBtn.classList.contains('active')) {
        nativeLangBtn.click();
      }
    } finally {
      isSwitchingLang = false;
    }
  }

  function ensureAuthAssets() {
    if (!document.querySelector('link[href*="cloud-account.css"]')) {
      const link = document.createElement('link');
      link.rel = 'stylesheet';
      link.href = 'src/styles/cloud-account.css?v=6';
      document.head.appendChild(link);
    }
    if (!document.querySelector('script[src*="features/auth/auth.js"]')) {
      const script = document.createElement('script');
      script.src = 'src/features/auth/auth.js?v=6';
      script.defer = true;
      document.body.appendChild(script);
    }
  }

  function mountUnifiedHeader() {
    if (!document.body || document.body.classList.contains('ashyq-home-v3')) return;
    if (document.getElementById('ashyqUnifiedHeader')) return;

    const activeKey = detectActiveNavKey();
    const lang = currentLang();
    const copy = NAV_COPY[lang] || NAV_COPY.kk;
    const isSubfolder = location.pathname.includes('/src/');
    const logoSrc = isSubfolder ? '../../assets/logo-book.png' : 'assets/logo-book.png';

    const shell = document.createElement('div');
    shell.className = 'ashyq-uh-shell';
    shell.id = 'ashyqUnifiedHeader';

    const desktopLinksHtml = NAV_ITEMS.map(item => {
      const isActive = activeKey === item.key;
      return `<a href="${item.href}" class="ashyq-uh-link${isActive ? ' is-active' : ''}"${isActive ? ' aria-current="page"' : ''} data-uh-label="${item.key}">${copy[item.key]}</a>`;
    }).join('');

    shell.innerHTML = `
      <header class="ashyq-uh-header" role="banner">
        <a href="index.html" class="ashyq-uh-logo" aria-label="AshyqLab">
          <img src="${logoSrc}" alt="" width="52" height="52">
        </a>
        <nav class="ashyq-uh-pill" aria-label="AshyqLab">
          ${desktopLinksHtml}
        </nav>
        <div class="ashyq-uh-actions">
          <div class="ashyq-uh-lang" role="group" aria-label="Language">
            <button type="button" class="ashyq-uh-lang-btn${lang === 'kk' ? ' active' : ''}" data-uh-lang="kk">ҚАЗ</button>
            <button type="button" class="ashyq-uh-lang-btn${lang === 'ru' ? ' active' : ''}" data-uh-lang="ru">RU</button>
            <button type="button" class="ashyq-uh-lang-btn${lang === 'en' ? ' active' : ''}" data-uh-lang="en">EN</button>
          </div>
          <button type="button" class="ashyq-uh-theme ashyq-theme-toggle" id="ashyq-global-theme-toggle" data-theme-toggle aria-label="Theme"></button>
        </div>
        <button type="button" class="ashyq-uh-burger" id="ashyqUhBurger" aria-label="Menu" aria-controls="ashyqUnifiedMobileOverlay" aria-expanded="false">
          <span></span><span></span><span></span>
        </button>
      </header>
    `;

    // Move existing #ashyqAuthNavSlot or create one inside the unified header
    const actionsEl = shell.querySelector('.ashyq-uh-actions');
    let authSlot = document.getElementById('ashyqAuthNavSlot');
    if (!authSlot) {
      authSlot = document.createElement('div');
      authSlot.id = 'ashyqAuthNavSlot';
    }
    actionsEl.appendChild(authSlot);
    ensureAuthAssets();

    // Mobile White-Sheet Overlay Menu (1:1 identical to index.html)
    const overlay = document.createElement('div');
    overlay.className = 'ashyq-uh-overlay';
    overlay.id = 'ashyqUnifiedMobileOverlay';
    overlay.hidden = true;
    const mobileLinksHtml = NAV_ITEMS.map((item, idx) => {
      const isActive = activeKey === item.key;
      return `<a href="${item.href}" class="ashyq-uh-mobile-link${isActive ? ' is-active' : ''}" style="--ld: ${(0.03 + idx * 0.04).toFixed(2)}s;" data-uh-label="${item.key}">${copy[item.key]}</a>`;
    }).join('');

    overlay.innerHTML = `
      <div class="ashyq-uh-sheet" role="dialog" aria-modal="true" aria-label="Navigation">
        <nav class="ashyq-uh-mobile-links">
          ${mobileLinksHtml}
          <a href="history.html" class="ashyq-uh-mobile-link" style="--ld: 0.27s;" data-uh-label="history">${copy.history}</a>
        </nav>
        <div class="ashyq-uh-mobile-controls">
          <div class="ashyq-uh-mobile-lang" role="group" aria-label="Language">
            <button type="button" class="ashyq-uh-lang-btn${lang === 'kk' ? ' active' : ''}" data-uh-lang="kk">ҚАЗ</button>
            <button type="button" class="ashyq-uh-lang-btn${lang === 'ru' ? ' active' : ''}" data-uh-lang="ru">RU</button>
            <button type="button" class="ashyq-uh-lang-btn${lang === 'en' ? ' active' : ''}" data-uh-lang="en">EN</button>
          </div>
          <button type="button" class="ashyq-uh-mobile-theme ashyq-theme-toggle" data-theme-toggle aria-label="Theme"></button>
        </div>
        <button type="button" class="ashyq-uh-mobile-signin" id="ashyqUhMobileSignIn">${copy.signIn}</button>
      </div>
    `;

    const bgCanvas = document.getElementById('ashyq-ambient-bg-canvas');
    if (bgCanvas && bgCanvas.parentNode === document.body) {
      bgCanvas.insertAdjacentElement('afterend', shell);
    } else {
      document.body.prepend(shell);
    }
    document.body.appendChild(overlay);

    // Wire theme toggles
    shell.querySelectorAll('[data-theme-toggle]').forEach(btn => btn.addEventListener('click', toggleTheme));
    overlay.querySelectorAll('[data-theme-toggle]').forEach(btn => btn.addEventListener('click', toggleTheme));

    // Wire language buttons
    shell.querySelectorAll('[data-uh-lang]').forEach(btn => btn.addEventListener('click', () => switchPlatformLang(btn.dataset.uhLang)));
    overlay.querySelectorAll('[data-uh-lang]').forEach(btn => btn.addEventListener('click', () => switchPlatformLang(btn.dataset.uhLang)));

    // Wire mobile burger & overlay
    const burger = shell.querySelector('#ashyqUhBurger');
    function setMenuOpen(open) {
      burger.classList.toggle('is-open', open);
      burger.setAttribute('aria-expanded', String(open));
      overlay.hidden = !open;
      document.body.classList.toggle('ashyq-uh-menu-open', open);
    }
    burger.addEventListener('click', () => setMenuOpen(overlay.hidden));
    overlay.addEventListener('click', e => {
      if (e.target === overlay || e.target.closest('.ashyq-uh-mobile-link')) setMenuOpen(false);
    });
    document.addEventListener('keydown', e => {
      if (e.key === 'Escape' && !overlay.hidden) setMenuOpen(false);
    });
    window.addEventListener('resize', () => {
      if (window.innerWidth > 860 && !overlay.hidden) setMenuOpen(false);
    }, { passive: true });

    const mobileSignIn = overlay.querySelector('#ashyqUhMobileSignIn');
    if (mobileSignIn) {
      mobileSignIn.addEventListener('click', () => {
        setMenuOpen(false);
        if (window.AshyqAuth?.isLoggedIn?.()) {
          location.assign('account.html');
        } else if (window.AshyqAuth?.openLogin) {
          window.AshyqAuth.openLogin('', { goToAccount: true });
        } else {
          location.assign('account.html');
        }
      });
    }

    window.addEventListener('ashyq:auth-ready', syncUnifiedHeaderCopy);
    syncButtons(document.documentElement.getAttribute('data-theme') || getSavedTheme());
    syncUnifiedHeaderCopy();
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
    const next = theme === 'light' && !darkOnly ? 'light' : 'dark';
    document.documentElement.toggleAttribute('data-dark-only', darkOnly);
    document.documentElement.setAttribute('data-theme', next);
    if (persist && !darkOnly) {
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

  // =========================================================================
  // ASHYQLAB BRANDED PLATFORM DIALOG & TOAST SYSTEM (NO BROWSER POPUPS)
  // =========================================================================
  const DIALOG_COPY = {
    kk: {
      info: 'Хабарлама',
      warning: 'Назар аударыңыз',
      error: 'Қате',
      success: 'Сәтті',
      close: 'Жабу',
      cancel: 'Болдырмау',
      confirm: 'Растау'
    },
    ru: {
      info: 'Уведомление',
      warning: 'Внимание',
      error: 'Ошибка',
      success: 'Успешно',
      close: 'Закрыть',
      cancel: 'Отмена',
      confirm: 'Подтвердить'
    },
    en: {
      info: 'Notice',
      warning: 'Attention',
      error: 'Error',
      success: 'Success',
      close: 'Close',
      cancel: 'Cancel',
      confirm: 'Confirm'
    }
  };

  function detectMessageTone(text, explicit) {
    if (explicit && ['info', 'warning', 'error', 'success'].includes(explicit)) return explicit;
    const s = String(text || '').toLowerCase();
    if (/🎉|🏆|поздравля|изумительн|сәтті|успешно|керемет|success/.test(s)) return 'success';
    if (/сбой|ошибк|не удалось|қате|failed|error/.test(s)) return 'error';
    if (/дұрыс емес|дұрыс толтырылмаған|кем дегенде|алдымен|қайта|неверн|внимательн|сначала/.test(s)) return 'warning';
    return 'info';
  }

  function toneIcon(tone) {
    if (tone === 'success') return '✓';
    if (tone === 'error') return '✕';
    if (tone === 'warning') return '!';
    return 'i';
  }

  const dialogQueue = [];
  let dialogOpen = false;

  function flushDialogQueue() {
    if (dialogOpen || !dialogQueue.length) return;
    if (!document.body) {
      document.addEventListener('DOMContentLoaded', flushDialogQueue, { once: true });
      return;
    }

    dialogOpen = true;
    const req = dialogQueue.shift();
    const lang = currentLang();
    const copy = DIALOG_COPY[lang] || DIALOG_COPY.kk;
    const tone = detectMessageTone(req.message, req.tone);

    const backdrop = document.createElement('div');
    backdrop.className = 'ashyq-dialog-backdrop';
    backdrop.setAttribute('role', 'dialog');
    backdrop.setAttribute('aria-modal', 'true');

    const card = document.createElement('div');
    card.className = 'ashyq-dialog-card';

    const head = document.createElement('div');
    head.className = 'ashyq-dialog-head';

    const brand = document.createElement('div');
    brand.className = 'ashyq-dialog-brand';
    const logo = document.createElement('img');
    logo.className = 'ashyq-dialog-logo';
    logo.src = 'assets/logo-book.png';
    logo.alt = 'AshyqLab';
    const brandName = document.createElement('span');
    brandName.className = 'ashyq-dialog-brand-name';
    brandName.textContent = 'AshyqLab';
    brand.append(logo, brandName);

    const badge = document.createElement('span');
    badge.className = 'ashyq-dialog-badge tone-' + tone;
    badge.textContent = toneIcon(tone) + ' ' + (req.title || copy[tone] || copy.info);

    head.append(brand, badge);

    const msgEl = document.createElement('p');
    msgEl.className = 'ashyq-dialog-msg';
    msgEl.textContent = String(req.message ?? '');

    const actions = document.createElement('div');
    actions.className = 'ashyq-dialog-actions';

    function closeWith(val) {
      window.removeEventListener('keydown', onKey);
      backdrop.remove();
      dialogOpen = false;
      try { req.resolve(val); } catch {}
      flushDialogQueue();
    }

    function onKey(e) {
      if (e.key === 'Escape') {
        e.preventDefault();
        closeWith(false);
      } else if (e.key === 'Enter' && req.kind === 'alert') {
        e.preventDefault();
        closeWith(true);
      }
    }

    if (req.kind === 'confirm') {
      const cancelBtn = document.createElement('button');
      cancelBtn.type = 'button';
      cancelBtn.className = 'ashyq-dialog-btn ashyq-dialog-btn--secondary';
      cancelBtn.textContent = req.cancelText || copy.cancel;
      cancelBtn.addEventListener('click', () => closeWith(false));

      const okBtn = document.createElement('button');
      okBtn.type = 'button';
      okBtn.className = 'ashyq-dialog-btn ' + (req.danger ? 'ashyq-dialog-btn--danger' : 'ashyq-dialog-btn--primary');
      okBtn.textContent = req.confirmText || copy.confirm;
      okBtn.addEventListener('click', () => closeWith(true));

      actions.append(cancelBtn, okBtn);
      setTimeout(() => okBtn.focus(), 20);
    } else {
      const okBtn = document.createElement('button');
      okBtn.type = 'button';
      okBtn.className = 'ashyq-dialog-btn ashyq-dialog-btn--primary';
      okBtn.textContent = req.okText || copy.close;
      okBtn.addEventListener('click', () => closeWith(true));

      actions.append(okBtn);
      setTimeout(() => okBtn.focus(), 20);
    }

    backdrop.addEventListener('click', (e) => {
      if (e.target === backdrop) closeWith(req.kind === 'alert');
    });
    window.addEventListener('keydown', onKey);

    card.append(head, msgEl, actions);
    backdrop.appendChild(card);
    document.body.appendChild(backdrop);
  }

  function platformAlert(message, opts = {}) {
    return new Promise(resolve => {
      dialogQueue.push({
        kind: 'alert',
        message: String(message ?? ''),
        tone: opts.tone,
        title: opts.title,
        okText: opts.okText,
        resolve
      });
      flushDialogQueue();
    });
  }

  function platformConfirm(message, opts = {}) {
    return new Promise(resolve => {
      dialogQueue.push({
        kind: 'confirm',
        message: String(message ?? ''),
        tone: opts.tone || 'warning',
        title: opts.title,
        confirmText: opts.confirmText,
        cancelText: opts.cancelText,
        danger: Boolean(opts.danger),
        resolve
      });
      flushDialogQueue();
    });
  }

  function platformToast(message, tone, durationMs = 3600) {
    if (!document.body) {
      document.addEventListener('DOMContentLoaded', () => platformToast(message, tone, durationMs), { once: true });
      return;
    }
    const resolvedTone = detectMessageTone(message, tone);
    let stack = document.getElementById('ashyqToastStack');
    if (!stack) {
      stack = document.createElement('div');
      stack.id = 'ashyqToastStack';
      stack.className = 'ashyq-toast-stack';
      document.body.appendChild(stack);
    }

    const item = document.createElement('div');
    item.className = 'ashyq-toast-item tone-' + resolvedTone;

    const logo = document.createElement('img');
    logo.className = 'ashyq-dialog-logo';
    logo.src = 'assets/logo-book.png';
    logo.alt = 'AshyqLab';

    const text = document.createElement('span');
    text.textContent = String(message ?? '');

    const closeBtn = document.createElement('button');
    closeBtn.type = 'button';
    closeBtn.className = 'ashyq-toast-close';
    closeBtn.textContent = '✕';
    closeBtn.setAttribute('aria-label', 'Close');

    const removeItem = () => {
      item.remove();
      if (stack && !stack.children.length) stack.remove();
    };
    closeBtn.addEventListener('click', removeItem);

    item.append(logo, text, closeBtn);
    stack.appendChild(item);

    if (durationMs > 0) setTimeout(removeItem, durationMs);
  }

  window.AshyqNotify = {
    alert: platformAlert,
    confirm: platformConfirm,
    toast: platformToast
  };

  if (!window.__ashyqNativeAlert) {
    window.__ashyqNativeAlert = window.alert.bind(window);
    window.alert = function (msg) {
      platformAlert(msg);
    };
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
    mountUnifiedHeader();
    decorateHeroKickers();

    const observer = new MutationObserver(() => {
      if (!document.getElementById('ashyqUnifiedHeader')) {
        mountUnifiedHeader();
      }
      const uhActions = document.querySelector('#ashyqUnifiedHeader .ashyq-uh-actions');
      const slots = document.querySelectorAll('#ashyqAuthNavSlot');
      if (uhActions && slots.length > 1) {
        slots.forEach(s => { if (s.parentElement !== uhActions) s.remove(); });
      }
      decorateHeroKickers();
    });
    observer.observe(document.body, { childList: true, subtree: true });

    new MutationObserver(() => {
      syncButtons(document.documentElement.getAttribute('data-theme') || getSavedTheme());
      syncUnifiedHeaderCopy();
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
