(function () {
  'use strict';

  const HERO_COPY = {
    kk: {
      trust: '237 зертхана · 1–11 сынып · AshyqLab 2.0',
      line1: 'AshyqLab',
      line2: 'Виртуалды Зертхана',
      subhead: '3D интерактивті тәжірибелер, Қазақстан тарихының атласы, AI-презентациялар, оқу құжаттары және ойын студиясы — бір платформада.',
      ctaPrimary: 'Зертханаларды ашу',
      ctaSecondary: 'Платформаны шолу',
      statLabs: '3D зертхана',
      statSubjects: 'Негізгі пән',
      statGames: 'Ойын үлгісі',
      statBrowser: 'Браузерде орнатусыз',
      navHome: 'Басты',
      navLabs: 'Зертханалар',
      navSubjects: 'Пәндер',
      navSlides: 'Слайдтар',
      navGames: 'Ойындар',
      navDocs: 'Құжаттар',
      navHistory: 'Тарих атласы',
      navAI: 'Нейро-Көмекші',
      mobileSignIn: 'Кіру / Тіркелу',
      mobileAccount: 'Жеке кабинет',
      workspaceKicker: 'ASHYQLAB 2.0 · ИНТЕРАКТИВТІ КЕҢІСТІК',
      workspaceTitle: 'Іздеу және құралдар'
    },
    ru: {
      trust: '237 лабораторий · 1–11 класс · AshyqLab 2.0',
      line1: 'AshyqLab',
      line2: 'Лаборатория Будущего',
      subhead: '3D виртуальные эксперименты, исторический атлас Казахстана, AI-презентации, учебные документы и студия игр — на одной платформе.',
      ctaPrimary: 'Открыть лаборатории',
      ctaSecondary: 'Все разделы',
      statLabs: '3D лабораторий',
      statSubjects: 'Предметов',
      statGames: 'Шаблонов игр',
      statBrowser: 'Прямо в браузере',
      navHome: 'Главная',
      navLabs: 'Лаборатории',
      navSubjects: 'Предметы',
      navSlides: 'Слайды',
      navGames: 'Игры',
      navDocs: 'Документы',
      navHistory: 'Атлас истории',
      navAI: 'Нейро-Ассистент',
      mobileSignIn: 'Войти / Регистрация',
      mobileAccount: 'Личный кабинет',
      workspaceKicker: 'ASHYQLAB 2.0 · ИНТЕРАКТИВНОЕ ПРОСТРАНСТВО',
      workspaceTitle: 'Поиск и инструменты'
    },
    en: {
      trust: '237 Virtual Labs · Grades 1–11 · AshyqLab 2.0',
      line1: 'AshyqLab',
      line2: 'Science Built To Explore',
      subhead: 'Interactive 3D laboratories, Kazakhstan historical atlas, AI presentations, lesson documents and game studio — in one modular platform.',
      ctaPrimary: 'Get Started',
      ctaSecondary: 'Browse Platform',
      statLabs: '3D Experiments',
      statSubjects: 'Core Subjects',
      statGames: 'Game Templates',
      statBrowser: 'Browser-Ready',
      navHome: 'Home',
      navLabs: 'Labs',
      navSubjects: 'Subjects',
      navSlides: 'Slides',
      navGames: 'Games',
      navDocs: 'Docs',
      navHistory: 'History Atlas',
      navAI: 'AI Assistant',
      mobileSignIn: 'Sign in / Register',
      mobileAccount: 'My Account',
      workspaceKicker: 'ASHYQLAB 2.0 · INTERACTIVE WORKSPACE',
      workspaceTitle: 'Search & Tools'
    }
  };

  function currentLang() {
    const raw = document.documentElement.getAttribute('lang') || localStorage.getItem('vsh-lang') || 'kk';
    return ['kk', 'ru', 'en'].includes(raw) ? raw : 'kk';
  }

  function applyHeroCopy() {
    const lang = currentLang();
    const copy = HERO_COPY[lang] || HERO_COPY.kk;
    document.querySelectorAll('[data-hero-i18n]').forEach(el => {
      const key = el.dataset.heroI18n;
      if (copy[key] !== undefined) el.textContent = copy[key];
    });
    syncMobileAuthButton();
  }

  // --------------------------------------------------------------------------
  // 1. Bespoke Dark Atmospheric Fluid Light-Field Canvas (replaces external video)
  // --------------------------------------------------------------------------
  function initAmbientBackground() {
    const canvas = document.getElementById('hero-ambient-canvas');
    if (!canvas) return;
    const ctx = canvas.getContext('2d', { alpha: false });
    if (!ctx) return;

    const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
    let width = 0, height = 0, dpr = 1;
    let rafId = null;
    let visible = true;
    let startTime = performance.now();

    // Subtle drifting light motes
    const motes = Array.from({ length: 42 }, (_, i) => ({
      x: (i * 0.6180339887) % 1,
      y: ((i * 0.3819660113) + 0.13) % 1,
      r: 0.7 + (i % 5) * 0.35,
      vx: ((i % 7) - 3) * 0.000018,
      vy: -0.000025 - (i % 4) * 0.000012,
      phase: i * 1.37
    }));

    // Subtle floating ambient bokeh rings (spread across top, mid, and lower horizon)
    const bokehRings = Array.from({ length: 11 }, (_, i) => ({
      x: (0.08 + i * 0.095) % 0.94,
      y: i < 7 ? (0.16 + ((i * 0.29) % 0.56)) : (0.76 + ((i - 7) * 0.055)),
      r: 22 + (i % 4) * 16,
      speed: 0.14 + (i % 3) * 0.06,
      phase: i * 1.15
    }));

    // Bottom constellation nodes gently drifting behind the lower hero stats
    const lowerNodes = Array.from({ length: 14 }, (_, i) => ({
      x: (0.05 + i * 0.072) % 0.96,
      y: 0.77 + ((i * 0.19) % 0.2),
      vx: ((i % 2 === 0 ? 1 : -1) * (0.000018 + (i % 4) * 0.000008)),
      vy: ((i % 3) - 1) * 0.000012,
      r: 1.4 + (i % 3) * 0.65,
      phase: i * 0.92
    }));

    function resize() {
      dpr = Math.min(window.devicePixelRatio || 1, 1.75);
      width = Math.max(1, Math.floor(window.innerWidth));
      height = Math.max(1, Math.floor(window.innerHeight));
      canvas.width = Math.floor(width * dpr);
      canvas.height = Math.floor(height * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      drawFrame((performance.now() - startTime) * 0.001);
    }

    function drawSilkBand(t, baseY, amp, freq, phase, colorInner, colorOuter, thickness) {
      ctx.save();
      ctx.beginPath();
      const step = Math.max(24, width / 26);
      ctx.moveTo(-40, height + 60);
      for (let x = -40; x <= width + 60; x += step) {
        const nx = x / width;
        const wave =
          Math.sin(nx * freq + t * 0.42 + phase) * amp +
          Math.cos(nx * (freq * 1.7) - t * 0.28 + phase * 0.7) * (amp * 0.48) +
          Math.sin(nx * 2.1 + t * 0.19) * (amp * 0.3);
        ctx.lineTo(x, baseY + wave);
      }
      ctx.lineTo(width + 60, height + 60);
      ctx.closePath();

      const grad = ctx.createLinearGradient(0, baseY - amp - thickness, 0, baseY + amp + thickness * 1.4);
      grad.addColorStop(0, 'rgba(0,0,0,0)');
      grad.addColorStop(0.32, colorOuter);
      grad.addColorStop(0.54, colorInner);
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

      // Volumetric breathing light orbs (cinema dark / luminous pearl-rose light)
      const orbs = isLight
        ? [
            {
              x: width * (0.24 + Math.sin(t * 0.16) * 0.11),
              y: height * (0.34 + Math.cos(t * 0.13) * 0.1),
              r: Math.max(width, height) * 0.48,
              c1: 'rgba(199, 210, 254, 0.55)',
              c2: 'rgba(224, 231, 255, 0.18)'
            },
            {
              x: width * (0.52 + Math.cos(t * 0.12) * 0.07),
              y: height * (0.43 + Math.sin(t * 0.14) * 0.05),
              r: Math.max(width, height) * 0.40,
              c1: 'rgba(235, 168, 200, 0.42)',
              c2: 'rgba(251, 207, 232, 0.16)'
            },
            {
              x: width * (0.76 + Math.cos(t * 0.14) * 0.12),
              y: height * (0.46 + Math.sin(t * 0.18) * 0.09),
              r: Math.max(width, height) * 0.46,
              c1: 'rgba(249, 168, 212, 0.42)',
              c2: 'rgba(252, 231, 243, 0.14)'
            },
            {
              x: width * (0.50 + Math.sin(t * 0.11 + 1.5) * 0.14),
              y: height * (0.68 + Math.cos(t * 0.15) * 0.08),
              r: Math.max(width, height) * 0.42,
              c1: 'rgba(186, 230, 253, 0.42)',
              c2: 'rgba(224, 242, 254, 0.12)'
            }
          ]
        : [
            {
              x: width * (0.24 + Math.sin(t * 0.16) * 0.11),
              y: height * (0.34 + Math.cos(t * 0.13) * 0.1),
              r: Math.max(width, height) * 0.48,
              c1: 'rgba(109, 40, 217, 0.42)',
              c2: 'rgba(30, 27, 75, 0.16)'
            },
            {
              x: width * (0.76 + Math.cos(t * 0.14) * 0.12),
              y: height * (0.44 + Math.sin(t * 0.18) * 0.09),
              r: Math.max(width, height) * 0.46,
              c1: 'rgba(219, 39, 119, 0.28)',
              c2: 'rgba(49, 46, 129, 0.13)'
            },
            {
              x: width * (0.50 + Math.sin(t * 0.11 + 1.5) * 0.14),
              y: height * (0.64 + Math.cos(t * 0.15) * 0.08),
              r: Math.max(width, height) * 0.42,
              c1: 'rgba(14, 165, 233, 0.24)',
              c2: 'rgba(15, 23, 42, 0.10)'
            }
          ];

      for (const orb of orbs) {
        const g = ctx.createRadialGradient(orb.x, orb.y, 0, orb.x, orb.y, orb.r);
        g.addColorStop(0, orb.c1);
        g.addColorStop(0.55, orb.c2);
        g.addColorStop(1, isLight ? 'rgba(255, 255, 255, 0)' : 'rgba(0, 0, 0, 0)');
        ctx.fillStyle = g;
        ctx.fillRect(0, 0, width, height);
      }

      // Flowing silky wave ribbons (mid + lower horizon)
      if (isLight) {
        drawSilkBand(t, height * 0.46, height * 0.08, 3.2, 0.4, 'rgba(99, 102, 241, 0.12)', 'rgba(165, 180, 252, 0.03)', height * 0.18);
        drawSilkBand(t * 0.85, height * 0.56, height * 0.07, 4.1, 2.1, 'rgba(236, 72, 153, 0.09)', 'rgba(249, 168, 212, 0.025)', height * 0.15);
        drawSilkBand(t * 1.1, height * 0.68, height * 0.055, 5.0, 4.0, 'rgba(14, 165, 233, 0.09)', 'rgba(125, 211, 252, 0.02)', height * 0.13);
        drawSilkBand(t * 0.72, height * 0.87, height * 0.05, 3.6, 1.3, 'rgba(236, 72, 153, 0.11)', 'rgba(199, 210, 254, 0.035)', height * 0.14);
      } else {
        drawSilkBand(t, height * 0.46, height * 0.08, 3.2, 0.4, 'rgba(129, 140, 248, 0.14)', 'rgba(67, 56, 202, 0.04)', height * 0.18);
        drawSilkBand(t * 0.85, height * 0.56, height * 0.07, 4.1, 2.1, 'rgba(244, 114, 182, 0.11)', 'rgba(131, 24, 67, 0.03)', height * 0.15);
        drawSilkBand(t * 1.1, height * 0.68, height * 0.055, 5.0, 4.0, 'rgba(56, 189, 248, 0.10)', 'rgba(14, 116, 144, 0.025)', height * 0.13);
        drawSilkBand(t * 0.72, height * 0.87, height * 0.05, 3.6, 1.3, 'rgba(167, 139, 250, 0.15)', 'rgba(219, 39, 119, 0.045)', height * 0.14);
      }

      // Subtle glowing horizon filaments (mid + lower floor wave)
      ctx.globalCompositeOperation = 'source-over';
      const filaments = [
        { baseY: 0.52, ampA: 0.045, ampB: 0.03, freqA: 4.5, freqB: 2.2, speedA: 0.5, speedB: -0.3, lw: 1.25 },
        { baseY: 0.84, ampA: 0.032, ampB: 0.02, freqA: 5.2, freqB: 2.8, speedA: -0.42, speedB: 0.26, lw: 1.1 },
        { baseY: 0.91, ampA: 0.024, ampB: 0.016, freqA: 3.8, freqB: 1.9, speedA: 0.34, speedB: -0.22, lw: 0.9 }
      ];
      for (const fl of filaments) {
        ctx.beginPath();
        const segs = 40;
        for (let i = 0; i <= segs; i++) {
          const nx = i / segs;
          const x = nx * width;
          const y =
            height * fl.baseY +
            Math.sin(nx * fl.freqA + t * fl.speedA) * (height * fl.ampA) +
            Math.cos(nx * fl.freqB + t * fl.speedB) * (height * fl.ampB);
          if (i === 0) ctx.moveTo(x, y);
          else ctx.lineTo(x, y);
        }
        const lineGrad = ctx.createLinearGradient(0, 0, width, 0);
        if (isLight) {
          lineGrad.addColorStop(0, 'rgba(15,23,42,0)');
          lineGrad.addColorStop(0.25, 'rgba(99,102,241,0.18)');
          lineGrad.addColorStop(0.5, 'rgba(190,24,93,0.16)');
          lineGrad.addColorStop(0.75, 'rgba(14,165,233,0.16)');
          lineGrad.addColorStop(1, 'rgba(15,23,42,0)');
        } else {
          lineGrad.addColorStop(0, 'rgba(255,255,255,0)');
          lineGrad.addColorStop(0.25, 'rgba(165,180,252,0.22)');
          lineGrad.addColorStop(0.5, 'rgba(244,114,182,0.24)');
          lineGrad.addColorStop(0.75, 'rgba(56,189,248,0.20)');
          lineGrad.addColorStop(1, 'rgba(255,255,255,0)');
        }
        ctx.strokeStyle = lineGrad;
        ctx.lineWidth = fl.lw;
        ctx.stroke();
      }

      // Gentle lower constellation lattice behind bottom hero stats
      ctx.save();
      const maxDist = Math.min(210, width * 0.22);
      for (let i = 0; i < lowerNodes.length; i++) {
        const n = lowerNodes[i];
        if (!reduceMotion.matches) {
          n.x = (n.x + n.vx + 1) % 1;
          n.y += n.vy;
          if (n.y < 0.75 || n.y > 0.97) n.vy *= -1;
        }
        const nx = n.x * width;
        const ny = n.y * height;
        for (let j = i + 1; j < lowerNodes.length; j++) {
          const m = lowerNodes[j];
          const dx = nx - m.x * width;
          const dy = ny - m.y * height;
          const dist = Math.hypot(dx, dy);
          if (dist < maxDist) {
            const a = (1 - dist / maxDist) * (isLight ? 0.16 : 0.19);
            ctx.beginPath();
            ctx.moveTo(nx, ny);
            ctx.lineTo(m.x * width, m.y * height);
            ctx.strokeStyle = isLight
              ? `rgba(190, 24, 93, ${a.toFixed(3)})`
              : `rgba(196, 181, 253, ${a.toFixed(3)})`;
            ctx.lineWidth = 0.85;
            ctx.stroke();
          }
        }
        const pulse = 0.45 + 0.55 * Math.sin(t * 1.5 + n.phase);
        ctx.beginPath();
        ctx.arc(nx, ny, n.r, 0, Math.PI * 2);
        ctx.fillStyle = isLight
          ? `rgba(190, 24, 93, ${(0.18 + pulse * 0.22).toFixed(3)})`
          : `rgba(244, 114, 182, ${(0.24 + pulse * 0.34).toFixed(3)})`;
        ctx.fill();
      }
      ctx.restore();

      // Delicate slow-orbiting scientific ellipses + subtle drifting bokeh rings
      ctx.save();
      const cx = width * 0.5;
      const cy = height * 0.48;
      const orbitRx = Math.min(width * 0.36, 440);
      const orbitRy = Math.min(height * 0.17, 130);
      const orbitConfigs = [
        { tilt: -0.22 + Math.sin(t * 0.09) * 0.04, speed: 0.24, offset: 0.4, scale: 1.0 },
        { tilt: 0.26 + Math.cos(t * 0.08) * 0.04, speed: -0.19, offset: 2.5, scale: 0.84 }
      ];
      for (const orb of orbitConfigs) {
        const rx = orbitRx * orb.scale;
        const ry = orbitRy * orb.scale;
        ctx.save();
        ctx.translate(cx, cy);
        ctx.rotate(orb.tilt);
        ctx.beginPath();
        ctx.ellipse(0, 0, rx, ry, 0, 0, Math.PI * 2);
        ctx.strokeStyle = isLight ? 'rgba(190, 24, 93, 0.095)' : 'rgba(255, 255, 255, 0.065)';
        ctx.lineWidth = 1;
        ctx.stroke();

        // Tiny soft pearl node gliding along the orbit
        const a = t * orb.speed + orb.offset;
        const px = Math.cos(a) * rx;
        const py = Math.sin(a) * ry;
        const glow = ctx.createRadialGradient(px, py, 0, px, py, 10);
        if (isLight) {
          glow.addColorStop(0, 'rgba(219, 39, 119, 0.32)');
          glow.addColorStop(1, 'rgba(219, 39, 119, 0)');
        } else {
          glow.addColorStop(0, 'rgba(244, 114, 182, 0.42)');
          glow.addColorStop(1, 'rgba(244, 114, 182, 0)');
        }
        ctx.fillStyle = glow;
        ctx.beginPath();
        ctx.arc(px, py, 10, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }

      // Soft floating translucent rings
      for (const ring of bokehRings) {
        const bx = ring.x * width + Math.sin(t * ring.speed + ring.phase) * 26;
        const by = ring.y * height + Math.cos(t * ring.speed * 0.8 + ring.phase) * 20;
        const pulse = 0.5 + 0.5 * Math.sin(t * 0.65 + ring.phase);
        const strokeAlpha = (isLight ? 0.055 : 0.045) + pulse * 0.04;
        ctx.beginPath();
        ctx.arc(bx, by, ring.r, 0, Math.PI * 2);
        ctx.strokeStyle = isLight
          ? `rgba(219, 112, 165, ${strokeAlpha.toFixed(3)})`
          : `rgba(196, 181, 253, ${strokeAlpha.toFixed(3)})`;
        ctx.lineWidth = 1;
        ctx.stroke();
      }
      ctx.restore();

      // Delicate drifting motes
      for (const m of motes) {
        if (!reduceMotion.matches) {
          m.x = (m.x + m.vx + 1) % 1;
          m.y = (m.y + m.vy + 1) % 1;
        }
        const alpha = (isLight ? 0.08 : 0.12) + (isLight ? 0.14 : 0.22) * (0.5 + 0.5 * Math.sin(t * 1.4 + m.phase));
        ctx.fillStyle = isLight
          ? `rgba(30, 41, 59, ${alpha.toFixed(3)})`
          : `rgba(255, 255, 255, ${alpha.toFixed(3)})`;
        ctx.beginPath();
        ctx.arc(m.x * width, m.y * height, m.r, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    function loop(now) {
      if (!visible || document.hidden || reduceMotion.matches) {
        rafId = null;
        return;
      }
      drawFrame((now - startTime) * 0.001);
      rafId = requestAnimationFrame(loop);
    }

    function start() {
      if (reduceMotion.matches || rafId || !visible || document.hidden) return;
      rafId = requestAnimationFrame(loop);
    }

    resize();
    if (!reduceMotion.matches) start();

    window.addEventListener('resize', resize, { passive: true });
    document.addEventListener('visibilitychange', () => {
      if (!document.hidden) start();
    });

    // Immediately redraw static frame on theme toggle when reduced motion is active
    new MutationObserver(() => {
      drawFrame((performance.now() - startTime) * 0.001);
    }).observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] });
  }

  // --------------------------------------------------------------------------
  // 4. Light / Dark Theme Toggle (synced with vsh-theme)
  // --------------------------------------------------------------------------
  function syncThemeButtons() {
    const isLight = document.documentElement.getAttribute('data-theme') === 'light';
    const lang = currentLang();
    const label = isLight
      ? ({ kk: 'Қараңғы режим', ru: 'Тёмная тема', en: 'Dark mode' }[lang])
      : ({ kk: 'Жарық режим', ru: 'Светлая тема', en: 'Light mode' }[lang]);

    document.querySelectorAll('[data-theme-toggle]').forEach(btn => {
      btn.setAttribute('aria-label', label);
      btn.setAttribute('title', label);
      btn.setAttribute('aria-pressed', String(isLight));
      const icon = btn.querySelector('i');
      if (icon) {
        icon.className = isLight ? 'fa-solid fa-moon' : 'fa-solid fa-sun';
      }
    });

    const metaTheme = document.querySelector('meta[name="theme-color"]');
    if (metaTheme) metaTheme.setAttribute('content', isLight ? '#fafafa' : '#000000');
  }

  function setHomeTheme(theme) {
    const next = theme === 'light' ? 'light' : 'dark';
    document.documentElement.setAttribute('data-theme', next);
    try { localStorage.setItem('vsh-theme', next); } catch {}
    syncThemeButtons();
  }

  function initThemeToggle() {
    let initial = 'dark';
    try {
      const saved = localStorage.getItem('vsh-theme');
      if (saved === 'light' || saved === 'dark') initial = saved;
    } catch {}
    setHomeTheme(initial);

    document.querySelectorAll('[data-theme-toggle]').forEach(btn => {
      btn.addEventListener('click', () => {
        const isLight = document.documentElement.getAttribute('data-theme') === 'light';
        setHomeTheme(isLight ? 'dark' : 'light');
      });
    });
  }

  // --------------------------------------------------------------------------
  // 2. Stats Count-Up (easeOutCubic, duration 1500+i*80ms, offset 480+i*90ms)
  // --------------------------------------------------------------------------
  function initStatsCounters() {
    const container = document.getElementById('heroStats');
    if (!container) return;
    const nodes = [...container.querySelectorAll('[data-count-target]')];
    if (!nodes.length) return;

    const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const formatValue = (val, decimals, suffix) =>
      (decimals > 0 ? val.toFixed(decimals) : String(Math.round(val))) + suffix;

    if (reduceMotion) {
      nodes.forEach(el => {
        const target = Number(el.dataset.countTarget || 0);
        const decimals = Number(el.dataset.countDecimals || 0);
        const suffix = el.dataset.countSuffix || '';
        el.textContent = formatValue(target, decimals, suffix);
      });
      return;
    }

    let started = false;
    const runCounters = () => {
      if (started) return;
      started = true;
      nodes.forEach((el, i) => {
        const target = Number(el.dataset.countTarget || 0);
        const decimals = Number(el.dataset.countDecimals || 0);
        const suffix = el.dataset.countSuffix || '';
        const duration = 1500 + i * 80;
        const delay = 480 + i * 90;
        el.textContent = formatValue(0, decimals, suffix);
        setTimeout(() => {
          const t0 = performance.now();
          const tick = now => {
            const p = Math.min(1, (now - t0) / duration);
            const eased = 1 - Math.pow(1 - p, 3);
            el.textContent = formatValue(target * eased, decimals, suffix);
            if (p < 1) requestAnimationFrame(tick);
          };
          requestAnimationFrame(tick);
        }, delay);
      });
    };

    if ('IntersectionObserver' in window) {
      const io = new IntersectionObserver(entries => {
        if (entries.some(e => e.isIntersecting)) {
          runCounters();
          io.disconnect();
        }
      }, { threshold: 0.25 });
      io.observe(container);
    } else {
      runCounters();
    }
  }

  // --------------------------------------------------------------------------
  // 3. Mobile White-Sheet Menu Controller
  // --------------------------------------------------------------------------
  function syncMobileAuthButton() {
    const btn = document.getElementById('heroMobileSignIn');
    if (!btn) return;
    const copy = HERO_COPY[currentLang()] || HERO_COPY.kk;
    const user = window.AshyqAuth?.getCurrentUser?.();
    if (user) {
      btn.textContent = user.name || copy.mobileAccount;
      btn.dataset.mode = 'account';
    } else {
      btn.textContent = copy.mobileSignIn;
      btn.dataset.mode = 'login';
    }
  }

  function initMobileMenu() {
    const burger = document.getElementById('heroBurgerBtn');
    const overlay = document.getElementById('heroMobileOverlay');
    if (!burger || !overlay) return;

    function setOpen(open) {
      burger.classList.toggle('is-open', open);
      burger.setAttribute('aria-expanded', String(open));
      overlay.hidden = !open;
      document.body.classList.toggle('menu-open', open);
    }

    burger.addEventListener('click', () => setOpen(overlay.hidden));

    overlay.addEventListener('click', event => {
      if (event.target === overlay) setOpen(false);
      if (event.target.closest('.hero-mobile-link')) setOpen(false);
    });

    document.addEventListener('keydown', event => {
      if (event.key === 'Escape' && !overlay.hidden) setOpen(false);
    });

    window.addEventListener('resize', () => {
      if (window.innerWidth > 720 && !overlay.hidden) setOpen(false);
    }, { passive: true });

    const mobileSignIn = document.getElementById('heroMobileSignIn');
    if (mobileSignIn) {
      mobileSignIn.addEventListener('click', () => {
        setOpen(false);
        if (window.AshyqAuth?.isLoggedIn?.()) {
          location.assign('account.html');
        } else {
          window.AshyqAuth?.openLogin?.('', { goToAccount: true });
        }
      });
    }

    window.addEventListener('ashyq:auth-ready', syncMobileAuthButton);
  }

  // --------------------------------------------------------------------------
  // Init
  // --------------------------------------------------------------------------
  function boot() {
    initThemeToggle();
    applyHeroCopy();
    initAmbientBackground();
    initStatsCounters();
    initMobileMenu();

    new MutationObserver(() => {
      applyHeroCopy();
      syncThemeButtons();
    }).observe(document.documentElement, {
      attributes: true,
      attributeFilter: ['lang']
    });
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
  else boot();
})();
