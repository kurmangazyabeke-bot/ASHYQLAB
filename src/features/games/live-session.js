(function () {
  'use strict';

  const AVATARS = ['🎓', '🚀', '🦊', '🐱', '🦁', '🐼', '🦉', '⚡', '🔥', '🌟', '🧠', '🧪', '🎯', '🏆', '🎮', '💎'];

  const I18N = {
    kk: {
      liveTitle: 'Тікелей сессия (QR)',
      lobby: 'Күтуде',
      active: 'Ойын жүруде',
      ended: 'Аяқталды',
      tabQr: '📱 QR / Қосылу',
      tabGame: '🏆 Ойын форматы',
      tabReview: '📊 Бақылау / Кесте',
      startGame: '▶ Ойынды бастау',
      endSession: '⏹ Аяқтау',
      restartSession: '🔄 Қайта ойнау',
      copyLink: 'Сілтемені көшіру',
      copied: 'Көшірілді ✓',
      fullscreen: 'Толық экран',
      exitFullscreen: 'Қалыпты',
      close: 'Жабу',
      exportCsv: '⬇ CSV жүктеу',
      scanPrompt: 'Смартфонмен QR-кодты сканерлеңіз немесе кодты енгізіңіз',
      pinLabel: 'БӨЛМЕ КОДЫ (PIN)',
      modeLabel: 'Көрсету форматын таңдаңыз:',
      modeGameTitle: '🎮 Ойын форматы (Kahoot)',
      modeGameDesc: 'Тақтада тікелей рейтинг, подиум 🥇🥈🥉, комбо және жылдам жауап лентасы.',
      modeReviewTitle: '📊 Бақылау форматы (Quizizz)',
      modeReviewDesc: 'Кім қай сұраққа дұрыс/қате жауап бергенін көрсететін тікелей матрица.',
      participants: 'Қатысушылар',
      finished: 'Аяқтады',
      accuracy: 'Жалпы дәлдік',
      answersTotal: 'Жауаптар',
      waitingPlayers: 'Қатысушылардың қосылуын күтуде...',
      waitingPlayersSub: 'Оқушылар QR-кодты сканерлеген бойда осында пайда болады.',
      liveFeed: 'Тікелей жауаптар лентасы',
      noFeedYet: 'Жауаптар түскен бойда осында көрінеді',
      leaderboard: 'Көшбасшылар тақтасы',
      matrixTitle: 'Сұрақтар бойынша нәтижелер кестесі',
      questionBreakdown: 'Сұрақтар талдауы',
      correctAns: 'Дұрыс жауап',
      playerCol: 'Қатысушы',
      scoreCol: 'Ұпай',
      accCol: 'Дәлдік',
      progressCol: 'Прогресс',
      doneTag: 'Аяқтады',
      inProgressTag: 'Ойнауда',
      joinTitle: 'Live ойынға қосылу',
      joinSub: 'Оператор көрсеткен 6 таңбалы кодты және атыңызды енгізіңіз',
      codePlaceholder: 'БӨЛМЕ КОДЫ',
      namePlaceholder: 'Аты-жөніңіз (мысалы: Арман)',
      pickAvatar: 'Аватар таңдаңыз',
      joinBtn: '🚀 Ойынға қосылу',
      checkCodeBtn: 'Тексеру',
      waitingHostTitle: 'Сіз ойындасыз!',
      waitingHostDesc: 'Оператор ойынды бастауын күтуде...',
      connectedCount: 'Қосылған қатысушылар',
      yourResult: 'Сіздің нәтижеңіз',
      yourPlace: 'Орыныңыз',
      topBoard: 'Сынып рейтингі',
      leaveLive: 'Студияға оралу',
      hostRestartNote: 'Оператор жаңа раунд бастаса, ойын автоматты түрде ашылады.',
      sessionEndedBanner: 'Оператор сессияны аяқтады',
      localhostTip: 'Қазір localhost режиміндесіз. Басқа телефоннан сканерлеу үшін жобаны Vercel-де ашыңыз немесе осы браузерде жаңа қойындыда (tab) сілтемені ашып тексеріңіз.',
      confirmCloseHost: 'Live сессия панелін жабу керек пе? Қатысушылар байланысы үзіледі.',
      errNoName: 'Атыңызды енгізіңіз',
      errNoCode: 'Бөлме кодын енгізіңіз',
      questionsCount: 'сұрақ / тапсырма'
    },
    ru: {
      liveTitle: 'Live-сессия (QR)',
      lobby: 'Ожидание',
      active: 'Идёт игра',
      ended: 'Завершено',
      tabQr: '📱 QR / Вход',
      tabGame: '🏆 Игровой формат',
      tabReview: '📊 Просмотр / Таблица',
      startGame: '▶ Начать игру',
      endSession: '⏹ Завершить',
      restartSession: '🔄 Сыграть снова',
      copyLink: 'Копировать ссылку',
      copied: 'Скопировано ✓',
      fullscreen: 'На весь экран',
      exitFullscreen: 'Обычный',
      close: 'Закрыть',
      exportCsv: '⬇ Скачать CSV',
      scanPrompt: 'Отсканируйте QR-код с доски или введите PIN-код',
      pinLabel: 'КОД КОМНАТЫ (PIN)',
      modeLabel: 'Формат показа на доске:',
      modeGameTitle: '🎮 Игровой формат (Kahoot)',
      modeGameDesc: 'Живой рейтинг, подиум 🥇🥈🥉, серии правильных ответов и лента событий.',
      modeReviewTitle: '📊 Просмотр / Мониторинг (Quizizz)',
      modeReviewDesc: 'Таблица «Участник × Вопрос»: сразу видно, кто и на какой вопрос ответил верно.',
      participants: 'Участники',
      finished: 'Завершили',
      accuracy: 'Общая точность',
      answersTotal: 'Ответов',
      waitingPlayers: 'Ожидание подключения участников...',
      waitingPlayersSub: 'Как только ученики отсканируют QR-код или перейдут по ссылке, они появятся здесь.',
      liveFeed: 'Лента ответов в реальном времени',
      noFeedYet: 'Ответы появятся здесь по мере прохождения',
      leaderboard: 'Таблица лидеров',
      matrixTitle: 'Матрица ответов по вопросам',
      questionBreakdown: 'Аналитика по каждому вопросу',
      correctAns: 'Правильный ответ',
      playerCol: 'Участник',
      scoreCol: 'Очки',
      accCol: 'Точность',
      progressCol: 'Прогресс',
      doneTag: 'Готово',
      inProgressTag: 'В процессе',
      joinTitle: 'Вход в Live-игру',
      joinSub: 'Введите 6-значный код комнаты с доски и ваше имя',
      codePlaceholder: 'КОД КОМНАТЫ',
      namePlaceholder: 'Ваше имя (например: Арман)',
      pickAvatar: 'Выберите аватар',
      joinBtn: '🚀 Войти в игру',
      checkCodeBtn: 'Найти',
      waitingHostTitle: 'Вы в комнате!',
      waitingHostDesc: 'Ожидаем, пока оператор запустит игру...',
      connectedCount: 'Подключено участников',
      yourResult: 'Ваш результат',
      yourPlace: 'Ваше место',
      topBoard: 'Рейтинг класса',
      leaveLive: 'Вернуться в студию',
      hostRestartNote: 'Если оператор запустит новый раунд, игра откроется автоматически.',
      sessionEndedBanner: 'Оператор завершил сессию',
      localhostTip: 'Вы на localhost: для проверки с этого ПК откройте скопированную ссылку в новой вкладке браузера. На Vercel QR-код сразу сканируется с телефонов учеников.',
      confirmCloseHost: 'Закрыть панель оператора Live-сессии?',
      errNoName: 'Введите ваше имя',
      errNoCode: 'Введите код комнаты',
      questionsCount: 'вопросов / заданий'
    },
    en: {
      liveTitle: 'Live Session (QR)',
      lobby: 'Lobby',
      active: 'Live',
      ended: 'Ended',
      tabQr: '📱 QR / Join',
      tabGame: '🏆 Game Mode',
      tabReview: '📊 Review Matrix',
      startGame: '▶ Start Game',
      endSession: '⏹ End Session',
      restartSession: '🔄 Play Again',
      copyLink: 'Copy Link',
      copied: 'Copied ✓',
      fullscreen: 'Fullscreen',
      exitFullscreen: 'Exit Fullscreen',
      close: 'Close',
      exportCsv: '⬇ Export CSV',
      scanPrompt: 'Scan the QR code from the board or enter the room PIN',
      pinLabel: 'ROOM PIN CODE',
      modeLabel: 'Board Display Format:',
      modeGameTitle: '🎮 Game Format (Kahoot)',
      modeGameDesc: 'Live leaderboard, podium 🥇🥈🥉, answer streaks, and real-time feed.',
      modeReviewTitle: '📊 Review / Monitor (Quizizz)',
      modeReviewDesc: 'Live Participant × Question matrix showing who got each question right or wrong.',
      participants: 'Participants',
      finished: 'Finished',
      accuracy: 'Overall Accuracy',
      answersTotal: 'Answers',
      waitingPlayers: 'Waiting for players to join...',
      waitingPlayersSub: 'Players appear here automatically as soon as they scan the QR code.',
      liveFeed: 'Live Answer Feed',
      noFeedYet: 'Answers will appear here in real time',
      leaderboard: 'Leaderboard',
      matrixTitle: 'Question-by-Question Matrix',
      questionBreakdown: 'Per-Question Breakdown',
      correctAns: 'Correct answer',
      playerCol: 'Participant',
      scoreCol: 'Score',
      accCol: 'Accuracy',
      progressCol: 'Progress',
      doneTag: 'Done',
      inProgressTag: 'Playing',
      joinTitle: 'Join Live Game',
      joinSub: 'Enter the 6-character PIN from the board and your name',
      codePlaceholder: 'ROOM PIN',
      namePlaceholder: 'Your name',
      pickAvatar: 'Choose avatar',
      joinBtn: '🚀 Join Game',
      checkCodeBtn: 'Find',
      waitingHostTitle: "You're in!",
      waitingHostDesc: 'Waiting for the host to start the game...',
      connectedCount: 'Connected players',
      yourResult: 'Your Result',
      yourPlace: 'Your Rank',
      topBoard: 'Class Leaderboard',
      leaveLive: 'Back to Studio',
      hostRestartNote: 'If the host restarts the game, it will launch automatically.',
      sessionEndedBanner: 'The host ended this session',
      localhostTip: 'Running on localhost: open the copied link in another browser tab to test. On Vercel production, students scan this QR directly with their phones.',
      confirmCloseHost: 'Close the Live operator panel?',
      errNoName: 'Please enter your name',
      errNoCode: 'Please enter the room code',
      questionsCount: 'questions / tasks'
    }
  };

  function getLang() {
    const saved = (localStorage.getItem('ashyq_lang') || localStorage.getItem('vsh_lang') || document.documentElement.lang || 'kk').toLowerCase();
    if (saved.startsWith('ru')) return 'ru';
    if (saved.startsWith('en')) return 'en';
    return 'kk';
  }

  function t(key) {
    const lang = getLang();
    return (I18N[lang] && I18N[lang][key]) || I18N.kk[key] || key;
  }

  function esc(str) {
    return String(str ?? '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function formatPin(code) {
    const clean = String(code || '').toUpperCase().replace(/[^A-Z0-9]/g, '');
    if (clean.length === 6) return clean.slice(0, 3) + ' ' + clean.slice(3);
    return clean;
  }

  function buildJoinUrl(code) {
    const url = new URL(window.location.href);
    url.search = '';
    url.hash = '';
    if (!url.pathname.endsWith('/studio.html')) {
      url.pathname = url.pathname.replace(/[^/]*$/, 'studio.html');
    }
    url.searchParams.set('live', code);
    return url.toString();
  }

  async function apiCall(payload) {
    const res = await fetch('/api/live', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload)
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) throw new Error(data.error || 'Live API error');
    return data;
  }

  // =========================================================================
  // STATE
  // =========================================================================
  const hostState = {
    active: false,
    code: '',
    hostToken: '',
    tab: 'lobby', // 'lobby' | 'game' | 'review'
    selectedMode: 'game', // 'game' | 'review'
    qrSvg: '',
    joinUrl: '',
    data: null,
    pollTimer: null,
    copied: false,
    loading: false
  };

  const studentState = {
    active: false,
    phase: 'idle', // 'idle' | 'join' | 'waiting' | 'playing' | 'finished'
    code: '',
    playerToken: '',
    participantId: '',
    name: '',
    avatar: '🎓',
    sessionInfo: null,
    sessionPayload: null,
    me: null,
    leaderboard: [],
    participantCount: 0,
    totalItems: 0,
    pollTimer: null,
    reportedFinish: false,
    selectedAvatar: '🎓',
    error: ''
  };

  // =========================================================================
  // HOST / OPERATOR CONTROLLER
  // =========================================================================
  async function openHostLauncher(overrideGame) {
    const bridge = window.AshyqStudioBridge;
    const game = overrideGame || (bridge && bridge.getCurrentGame ? bridge.getCurrentGame() : null);
    if (!game || !game.template || !Array.isArray(game.items) || game.items.length === 0) {
      alert(getLang() === 'ru'
        ? 'Сначала выберите игру и добавьте хотя бы один вопрос.'
        : 'Алдымен ойынды таңдап, кем дегенде бір сұрақ қосыңыз.');
      return;
    }

    hostState.loading = true;
    try {
      const created = await apiCall({
        action: 'create',
        title: game.title,
        template: game.template,
        gamePayload: {
          title: game.title,
          template: game.template,
          items: game.items,
          settings: game.settings || { timer: 45, shuffle: true }
        },
        mode: 'game'
      });

      hostState.active = true;
      hostState.code = created.session.code;
      hostState.hostToken = created.hostToken;
      hostState.tab = 'lobby';
      hostState.selectedMode = 'game';
      hostState.joinUrl = buildJoinUrl(hostState.code);
      hostState.qrSvg = window.AshyqQR
        ? await window.AshyqQR.toSvg(hostState.joinUrl, { width: 280, margin: 2 })
        : '';
      hostState.data = {
        session: created.session,
        summary: { participantCount: 0, onlineCount: 0, finishedCount: 0, totalAnswers: 0, overallAccuracy: 0 },
        participants: [],
        matrix: {},
        questionStats: (created.session.itemsMeta || []).map(m => ({
          index: m.index,
          label: m.label,
          answer: m.answer,
          totalAnswered: 0,
          correctCount: 0,
          wrongCount: 0,
          accuracyPct: 0
        })),
        recentFeed: []
      };

      try {
        sessionStorage.setItem('ashyq_live_host', JSON.stringify({ code: hostState.code, hostToken: hostState.hostToken }));
      } catch (_) {}

      renderHostOverlay();
      startHostPolling();
    } catch (err) {
      alert(err.message || 'Не удалось создать Live-сессию.');
    } finally {
      hostState.loading = false;
    }
  }

  function startHostPolling() {
    stopHostPolling();
    pollHostState();
    hostState.pollTimer = setInterval(pollHostState, 1600);
  }

  function stopHostPolling() {
    if (hostState.pollTimer) {
      clearInterval(hostState.pollTimer);
      hostState.pollTimer = null;
    }
  }

  async function pollHostState() {
    if (!hostState.active || !hostState.code || !hostState.hostToken) return;
    try {
      const next = await apiCall({
        action: 'host_state',
        code: hostState.code,
        hostToken: hostState.hostToken
      });
      hostState.data = next;
      if (next.session?.mode) hostState.selectedMode = next.session.mode;
      renderHostOverlay();
    } catch (err) {
      console.warn('Live host poll error:', err.message);
    }
  }

  async function hostCommand(command, extra = {}) {
    if (!hostState.active) return;
    try {
      const res = await apiCall({
        action: 'host_control',
        code: hostState.code,
        hostToken: hostState.hostToken,
        command,
        ...extra
      });
      if (command === 'start') {
        hostState.tab = hostState.selectedMode === 'review' ? 'review' : 'game';
        if (typeof window.playSfx === 'function') window.playSfx('boost');
      } else if (command === 'end') {
        if (hostState.tab === 'lobby') hostState.tab = 'game';
        if (typeof window.playSfx === 'function') window.playSfx('win');
      } else if (command === 'restart') {
        hostState.tab = 'lobby';
      } else if (command === 'set_mode' && res.mode) {
        hostState.selectedMode = res.mode;
      }
      await pollHostState();
    } catch (err) {
      alert(err.message || 'Command failed');
    }
  }

  function setHostTab(tab) {
    hostState.tab = tab;
    if (tab === 'game' || tab === 'review') {
      hostState.selectedMode = tab;
      if (hostState.data?.session?.mode !== tab) {
        apiCall({
          action: 'host_control',
          code: hostState.code,
          hostToken: hostState.hostToken,
          command: 'set_mode',
          mode: tab
        }).catch(() => {});
      }
    }
    renderHostOverlay();
  }

  function selectHostMode(mode) {
    hostState.selectedMode = mode === 'review' ? 'review' : 'game';
    apiCall({
      action: 'host_control',
      code: hostState.code,
      hostToken: hostState.hostToken,
      command: 'set_mode',
      mode: hostState.selectedMode
    }).catch(() => {});
    renderHostOverlay();
  }

  async function copyHostLink() {
    try {
      await navigator.clipboard.writeText(hostState.joinUrl);
    } catch (_) {
      const inp = document.createElement('input');
      inp.value = hostState.joinUrl;
      document.body.appendChild(inp);
      inp.select();
      document.execCommand('copy');
      inp.remove();
    }
    hostState.copied = true;
    renderHostOverlay();
    setTimeout(() => {
      hostState.copied = false;
      if (hostState.active) renderHostOverlay();
    }, 2000);
  }

  function toggleHostFullscreen() {
    const el = document.getElementById('ashyqLiveHostOverlay');
    if (!el) return;
    if (!document.fullscreenElement) {
      el.requestFullscreen?.().catch(() => {});
    } else {
      document.exitFullscreen?.().catch(() => {});
    }
  }

  async function closeHostOverlay(force = false) {
    if (!force && hostState.data?.session?.status === 'active') {
      const ok = window.AshyqNotify
        ? await window.AshyqNotify.confirm(t('confirmCloseHost'), { danger: true })
        : confirm(t('confirmCloseHost'));
      if (!ok) return;
    }
    stopHostPolling();
    hostState.active = false;
    const el = document.getElementById('ashyqLiveHostOverlay');
    if (el) el.remove();
    document.body.style.overflow = '';
  }

  function exportHostCsv() {
    const d = hostState.data;
    if (!d) return;
    const qs = d.questionStats || [];
    const header = [
      '#',
      t('playerCol'),
      t('scoreCol'),
      t('accCol') + ' %',
      'Correct',
      'Wrong',
      ...qs.map((q, i) => `Q${i + 1}: ${String(q.label || '').replace(/"/g, '""')}`)
    ];
    const rows = [header];
    (d.participants || []).forEach((p, idx) => {
      const pMap = d.matrix?.[p.id] || {};
      const row = [
        idx + 1,
        p.name,
        p.score,
        p.accuracy,
        p.correctCount,
        p.wrongCount,
        ...qs.map(q => {
          const cell = pMap[q.index];
          if (!cell) return '-';
          return cell.isCorrect ? 'OK' : 'WRONG';
        })
      ];
      rows.push(row);
    });
    const csv = '\uFEFF' + rows.map(r => r.map(v => `"${String(v ?? '').replace(/"/g, '""')}"`).join(',')).join('\r\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `ashyqlab-live-${hostState.code}.csv`;
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }

  function renderHostOverlay() {
    if (!hostState.active || !hostState.data) return;
    let root = document.getElementById('ashyqLiveHostOverlay');
    if (!root) {
      root = document.createElement('div');
      root.id = 'ashyqLiveHostOverlay';
      root.className = 'ashyq-live-overlay';
      document.body.appendChild(root);
      document.body.style.overflow = 'hidden';
    }

    const d = hostState.data;
    const s = d.session;
    const sum = d.summary || { participantCount: 0, finishedCount: 0, overallAccuracy: 0, totalAnswers: 0 };
    const statusLabel = s.status === 'active' ? t('active') : s.status === 'ended' ? t('ended') : t('lobby');
    const statusClass = s.status === 'active' ? 'is-active' : s.status === 'ended' ? 'is-ended' : 'is-lobby';
    const isLocalhost = /^localhost$|^127\.0\.0\.1$/i.test(window.location.hostname);

    let bodyHtml = '';
    if (hostState.tab === 'lobby') {
      const chips = (d.participants || []).length > 0
        ? `<div class="live-chips-grid">
            ${d.participants.map(p => `
              <div class="live-player-chip">
                <span>${esc(p.avatar)}</span>
                <span>${esc(p.name)}</span>
                <button type="button" class="live-player-kick" title="Remove" onclick="window.AshyqLive._hostCmd('kick',{participantId:'${esc(p.id)}'})">✕</button>
              </div>
            `).join('')}
          </div>`
        : `<div class="live-empty-box">
            <div style="font-size:38px;margin-bottom:8px;">📱</div>
            <div style="font-weight:800;font-size:15px;margin-bottom:4px;color:var(--live-text);">${esc(t('waitingPlayers'))}</div>
            <div style="font-size:12.5px;">${esc(t('waitingPlayersSub'))}</div>
          </div>`;

      bodyHtml = `
        <div class="live-lobby-grid">
          <div class="live-card live-qr-panel">
            <div style="font-size:13px;font-weight:700;color:var(--live-muted);margin-bottom:14px;">${esc(t('scanPrompt'))}</div>
            <div class="live-qr-box" id="ashyqLiveQrBox">${hostState.qrSvg || ''}</div>
            <div style="font-size:11px;font-weight:800;letter-spacing:0.12em;color:var(--live-muted);">${esc(t('pinLabel'))}</div>
            <div class="live-pin-giant" id="ashyqLivePinDisplay">${esc(formatPin(s.code))}</div>
            <div class="live-url-row">
              <div class="live-url-text" title="${esc(hostState.joinUrl)}">${esc(hostState.joinUrl)}</div>
              <button type="button" class="live-icon-btn" onclick="window.AshyqLive._copyLink()">
                ${hostState.copied ? esc(t('copied')) : '📋 ' + esc(t('copyLink'))}
              </button>
            </div>
            ${isLocalhost ? `<div class="live-localhost-hint">💡 ${esc(t('localhostTip'))}</div>` : ''}
          </div>

          <div class="live-card">
            <div class="live-players-header">
              <div>
                <div style="font-size:11px;font-weight:800;text-transform:uppercase;letter-spacing:0.08em;color:var(--live-muted);margin-bottom:4px;">${esc(s.title)} · ${s.totalItems} ${esc(t('questionsCount'))}</div>
                <div class="live-players-count">
                  <span>👥</span>
                  <span id="ashyqLivePlayerCount">${sum.participantCount}</span>
                  <span style="font-size:15px;font-weight:700;color:var(--live-muted);">${esc(t('participants'))}</span>
                </div>
              </div>
              ${s.status === 'lobby'
                ? `<button type="button" id="ashyqLiveStartBtn" class="live-action-btn live-action-btn--start" style="height:46px;padding:0 24px;font-size:14.5px;" onclick="window.AshyqLive._hostCmd('start')">${esc(t('startGame'))}</button>`
                : s.status === 'active'
                  ? `<button type="button" class="live-action-btn live-action-btn--primary" onclick="window.AshyqLive._setTab('${hostState.selectedMode === 'review' ? 'review' : 'game'}')">${hostState.selectedMode === 'review' ? esc(t('tabReview')) : esc(t('tabGame'))} →</button>`
                  : `<button type="button" class="live-action-btn live-action-btn--primary" onclick="window.AshyqLive._hostCmd('restart')">${esc(t('restartSession'))}</button>`
              }
            </div>

            <div style="font-size:12px;font-weight:800;color:var(--live-muted);margin-bottom:6px;">${esc(t('modeLabel'))}</div>
            <div class="live-mode-picker">
              <button type="button" class="live-mode-card ${hostState.selectedMode === 'game' ? 'active' : ''}" onclick="window.AshyqLive._selectMode('game')">
                <p class="live-mode-card-title">${esc(t('modeGameTitle'))}</p>
                <p class="live-mode-card-desc">${esc(t('modeGameDesc'))}</p>
              </button>
              <button type="button" class="live-mode-card ${hostState.selectedMode === 'review' ? 'active' : ''}" onclick="window.AshyqLive._selectMode('review')">
                <p class="live-mode-card-title">${esc(t('modeReviewTitle'))}</p>
                <p class="live-mode-card-desc">${esc(t('modeReviewDesc'))}</p>
              </button>
            </div>

            ${chips}
          </div>
        </div>
      `;
    } else if (hostState.tab === 'game') {
      const players = d.participants || [];
      const top3 = players.slice(0, 3);
      const totalItems = Math.max(1, s.totalItems || 1);
      const podiumOrder = [
        { slot: top3[1], medal: '🥈', rankClass: 'rank-2' },
        { slot: top3[0], medal: '🥇', rankClass: 'rank-1' },
        { slot: top3[2], medal: '🥉', rankClass: 'rank-3' }
      ];

      const podiumHtml = players.length > 0 ? `
        <div class="live-podium">
          ${podiumOrder.map(p => p.slot ? `
            <div class="live-podium-slot ${p.rankClass}">
              <div class="live-podium-medal">${p.medal}</div>
              <div style="font-size:26px;line-height:1;">${esc(p.slot.avatar)}</div>
              <div class="live-podium-name">${esc(p.slot.name)}</div>
              <div class="live-podium-score">${p.slot.score}</div>
              <div style="font-size:11px;font-weight:700;color:var(--live-muted);">✓ ${p.slot.correctCount} · ${p.slot.accuracy}%</div>
            </div>
          ` : `<div class="live-podium-slot" style="opacity:0.45;"><div class="live-podium-medal">${p.medal}</div><div style="font-size:12px;color:var(--live-muted);">—</div></div>`).join('')}
        </div>
      ` : '';

      const lbRows = players.length > 0
        ? players.map(p => {
            const pct = Math.min(100, Math.round((p.answeredCount / totalItems) * 100));
            return `
              <div class="live-lb-row">
                <div class="live-lb-rank">${p.rank <= 3 ? ['🥇', '🥈', '🥉'][p.rank - 1] : p.rank}</div>
                <div style="min-width:0;">
                  <div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap;">
                    <span style="font-size:18px;">${esc(p.avatar)}</span>
                    <span style="font-weight:800;font-size:14.5px;color:var(--live-text);">${esc(p.name)}</span>
                    ${p.streak >= 2 ? `<span style="font-size:11px;font-weight:800;padding:2px 7px;border-radius:999px;background:var(--live-amber-bg);color:var(--live-amber);">🔥 x${p.streak}</span>` : ''}
                    ${p.finished ? `<span style="font-size:10.5px;font-weight:800;padding:2px 7px;border-radius:999px;background:var(--live-green-bg);color:var(--live-green);">✓ ${esc(t('doneTag'))}</span>` : ''}
                  </div>
                  <div class="live-lb-progress-track">
                    <div class="live-lb-progress-fill" style="width:${pct}%"></div>
                  </div>
                </div>
                <div style="text-align:right;">
                  <div style="font-size:19px;font-weight:900;color:var(--live-accent);">${p.score}</div>
                  <div style="font-size:11px;font-weight:700;color:var(--live-muted);">✓ ${p.correctCount} / ✗ ${p.wrongCount} (${p.accuracy}%)</div>
                </div>
              </div>
            `;
          }).join('')
        : `<div class="live-empty-box">${esc(t('waitingPlayers'))}</div>`;

      const feedRows = (d.recentFeed || []).length > 0
        ? d.recentFeed.map(ev => `
            <div class="live-feed-item">
              <div style="min-width:0;">
                <div style="font-weight:800;color:var(--live-text);white-space:nowrap;overflow:hidden;text-overflow:ellipsis;">${esc(ev.playerAvatar)} ${esc(ev.playerName)}</div>
                <div style="font-size:11px;color:var(--live-muted);white-space:nowrap;overflow:hidden;text-overflow:ellipsis;">Q${ev.itemIndex + 1}: ${esc(ev.questionLabel)}</div>
              </div>
              <span class="live-cell-badge ${ev.isCorrect ? 'is-ok' : 'is-bad'}" style="padding:0 8px;width:auto;">
                ${ev.isCorrect ? '✓ +' + ev.points : '✗'}
              </span>
            </div>
          `).join('')
        : `<div class="live-empty-box" style="padding:24px 12px;font-size:12.5px;">${esc(t('noFeedYet'))}</div>`;

      bodyHtml = `
        <div class="live-kpi-row">
          <div class="live-kpi-card"><div class="live-kpi-label">👥 ${esc(t('participants'))}</div><div class="live-kpi-value">${sum.participantCount}</div></div>
          <div class="live-kpi-card"><div class="live-kpi-label">✅ ${esc(t('finished'))}</div><div class="live-kpi-value">${sum.finishedCount} / ${sum.participantCount}</div></div>
          <div class="live-kpi-card"><div class="live-kpi-label">🎯 ${esc(t('accuracy'))}</div><div class="live-kpi-value" style="color:var(--live-green);">${sum.overallAccuracy}%</div></div>
          <div class="live-kpi-card"><div class="live-kpi-label">📝 ${esc(t('answersTotal'))}</div><div class="live-kpi-value">${sum.totalAnswers}</div></div>
        </div>
        <div class="live-board-grid">
          <div class="live-card">
            <div style="display:flex;align-items:center;justify-content:space-between;margin-bottom:14px;">
              <h3 style="margin:0;font-size:16px;font-weight:900;">🏆 ${esc(t('leaderboard'))}</h3>
              <button type="button" class="live-icon-btn" onclick="window.AshyqLive._setTab('review')">${esc(t('tabReview'))} →</button>
            </div>
            ${podiumHtml}
            <div class="live-lb-list">${lbRows}</div>
          </div>
          <div class="live-card">
            <h3 style="margin:0 0 12px;font-size:15px;font-weight:900;">⚡ ${esc(t('liveFeed'))}</h3>
            <div class="live-feed-list">${feedRows}</div>
          </div>
        </div>
      `;
    } else {
      // REVIEW / ANALYTICS MATRIX (QUIZIZZ STYLE)
      const players = d.participants || [];
      const qs = d.questionStats || [];
      const totalItems = Math.max(1, qs.length || s.totalItems || 1);

      const matrixRows = players.length > 0
        ? players.map(p => {
            const pAnswers = d.matrix?.[p.id] || {};
            const cells = qs.map(q => {
              const cell = pAnswers[q.index];
              if (!cell) {
                return `<td><span class="live-cell-badge is-empty" title="${esc(q.label)}">·</span></td>`;
              }
              const tip = `${q.label}\n${cell.isCorrect ? '✓' : '✗'}${cell.answerText ? ' — ' + cell.answerText : ''}${cell.points ? ' (+' + cell.points + ')' : ''}`;
              return `<td><span class="live-cell-badge ${cell.isCorrect ? 'is-ok' : 'is-bad'}" title="${esc(tip)}">${cell.isCorrect ? '✓' : '✗'}</span></td>`;
            }).join('');
            return `
              <tr>
                <td class="col-player">
                  <div style="display:flex;align-items:center;gap:8px;">
                    <span style="font-weight:900;color:var(--live-muted);font-size:11.5px;min-width:20px;">#${p.rank}</span>
                    <span style="font-size:17px;">${esc(p.avatar)}</span>
                    <span style="font-weight:800;color:var(--live-text);">${esc(p.name)}</span>
                  </div>
                </td>
                <td style="font-weight:900;color:var(--live-accent);">${p.score}</td>
                <td><span style="font-weight:800;color:${p.accuracy >= 70 ? 'var(--live-green)' : p.accuracy >= 40 ? 'var(--live-amber)' : 'var(--live-red)'};">${p.accuracy}%</span></td>
                <td style="font-weight:700;color:var(--live-muted);">${p.answeredCount}/${totalItems}</td>
                ${cells}
              </tr>
            `;
          }).join('')
        : `<tr><td colspan="${qs.length + 4}" style="padding:36px;color:var(--live-muted);">${esc(t('waitingPlayers'))}</td></tr>`;

      const qCards = qs.map((q, i) => `
        <div class="live-qstat-card">
          <div style="display:flex;align-items:center;justify-content:space-between;gap:8px;margin-bottom:6px;">
            <span style="font-size:11px;font-weight:900;padding:3px 8px;border-radius:8px;background:var(--live-surface-soft);color:var(--live-accent);">Q${i + 1}</span>
            <span style="font-size:12px;font-weight:900;color:${q.accuracyPct >= 70 ? 'var(--live-green)' : q.accuracyPct >= 40 ? 'var(--live-amber)' : 'var(--live-red)'};">${q.accuracyPct}% (✓ ${q.correctCount} · ✗ ${q.wrongCount})</span>
          </div>
          <div style="font-size:13px;font-weight:800;color:var(--live-text);margin-bottom:6px;line-height:1.35;">${esc(q.label)}</div>
          ${q.answer ? `<div style="font-size:11.5px;color:var(--live-green);font-weight:700;margin-bottom:8px;">✓ ${esc(t('correctAns'))}: ${esc(q.answer)}</div>` : ''}
          <div class="live-lb-progress-track">
            <div class="live-lb-progress-fill" style="width:${q.accuracyPct}%;background:${q.accuracyPct >= 70 ? '#10b981' : q.accuracyPct >= 40 ? '#f59e0b' : '#ef4444'};"></div>
          </div>
        </div>
      `).join('');

      bodyHtml = `
        <div class="live-kpi-row">
          <div class="live-kpi-card"><div class="live-kpi-label">👥 ${esc(t('participants'))}</div><div class="live-kpi-value">${sum.participantCount}</div></div>
          <div class="live-kpi-card"><div class="live-kpi-label">✅ ${esc(t('finished'))}</div><div class="live-kpi-value">${sum.finishedCount} / ${sum.participantCount}</div></div>
          <div class="live-kpi-card"><div class="live-kpi-label">🎯 ${esc(t('accuracy'))}</div><div class="live-kpi-value" style="color:var(--live-green);">${sum.overallAccuracy}%</div></div>
          <div class="live-kpi-card"><div class="live-kpi-label">📝 ${esc(t('answersTotal'))}</div><div class="live-kpi-value">${sum.totalAnswers}</div></div>
        </div>

        <div class="live-card" style="padding:18px;">
          <div style="display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:10px;margin-bottom:14px;">
            <h3 style="margin:0;font-size:16px;font-weight:900;">📊 ${esc(t('matrixTitle'))}</h3>
            <button type="button" class="live-icon-btn" onclick="window.AshyqLive._exportCsv()">${esc(t('exportCsv'))}</button>
          </div>
          <div class="live-matrix-wrap">
            <table class="live-matrix-table">
              <thead>
                <tr>
                  <th class="col-player">${esc(t('playerCol'))}</th>
                  <th>${esc(t('scoreCol'))}</th>
                  <th>${esc(t('accCol'))}</th>
                  <th>${esc(t('progressCol'))}</th>
                  ${qs.map((q, i) => `<th title="${esc(q.label)}${q.answer ? ' → ' + esc(q.answer) : ''}">Q${i + 1}<div style="font-size:10px;font-weight:700;color:var(--live-accent);">${q.totalAnswered > 0 ? q.accuracyPct + '%' : '—'}</div></th>`).join('')}
                </tr>
              </thead>
              <tbody>${matrixRows}</tbody>
            </table>
          </div>
        </div>

        <div style="margin-top:20px;">
          <h3 style="margin:0 0 10px;font-size:15px;font-weight:900;">🔎 ${esc(t('questionBreakdown'))}</h3>
          <div class="live-qstats-grid">${qCards}</div>
        </div>
      `;
    }

    root.innerHTML = `
      <div class="live-topbar">
        <div class="live-topbar-left">
          <span class="live-status-pill ${statusClass}">
            <span class="live-pulse-dot"></span>
            <span>${esc(statusLabel)}</span>
          </span>
          <div class="live-title-group">
            <h2 class="live-title-text">${esc(s.title)}</h2>
            <p class="live-subtitle-text">👥 ${sum.participantCount} · ${esc(t('accuracy'))}: ${sum.overallAccuracy}%</p>
          </div>
        </div>

        <div class="live-tabs" role="tablist">
          <button type="button" class="live-tab-btn ${hostState.tab === 'lobby' ? 'active' : ''}" onclick="window.AshyqLive._setTab('lobby')">${esc(t('tabQr'))}</button>
          <button type="button" class="live-tab-btn ${hostState.tab === 'game' ? 'active' : ''}" onclick="window.AshyqLive._setTab('game')">${esc(t('tabGame'))}</button>
          <button type="button" class="live-tab-btn ${hostState.tab === 'review' ? 'active' : ''}" onclick="window.AshyqLive._setTab('review')">${esc(t('tabReview'))}</button>
        </div>

        <div class="live-topbar-right">
          <button type="button" class="live-pin-chip" onclick="window.AshyqLive._copyLink()" title="${esc(t('copyLink'))}">
            <span>PIN:</span>
            <span>${esc(formatPin(s.code))}</span>
          </button>
          ${s.status === 'lobby'
            ? `<button type="button" class="live-action-btn live-action-btn--start" onclick="window.AshyqLive._hostCmd('start')">${esc(t('startGame'))}</button>`
            : s.status === 'active'
              ? `<button type="button" class="live-action-btn live-action-btn--end" onclick="window.AshyqLive._hostCmd('end')">${esc(t('endSession'))}</button>`
              : `<button type="button" class="live-action-btn live-action-btn--primary" onclick="window.AshyqLive._hostCmd('restart')">${esc(t('restartSession'))}</button>`
          }
          <button type="button" class="live-icon-btn" onclick="window.AshyqLive._fullscreen()" title="${esc(t('fullscreen'))}">⛶</button>
          <button type="button" class="live-icon-btn live-icon-btn--danger" onclick="window.AshyqLive._closeHost()">✕ ${esc(t('close'))}</button>
        </div>
      </div>

      <div class="live-body">
        <div class="live-container">${bodyHtml}</div>
      </div>
    `;
  }

  // =========================================================================
  // STUDENT / PARTICIPANT CONTROLLER
  // =========================================================================
  async function openJoinModal(prefillCode = '') {
    const clean = String(prefillCode || '').toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 10);
    studentState.active = true;
    studentState.phase = 'join';
    studentState.code = clean;
    studentState.error = '';
    studentState.sessionInfo = null;
    studentState.reportedFinish = false;

    try {
      const savedName = localStorage.getItem('ashyq_live_player_name');
      if (savedName && !studentState.name) studentState.name = savedName;
    } catch (_) {}

    renderStudentOverlay();

    if (clean.length >= 4) {
      await fetchSessionPreview(clean);
    }
  }

  async function fetchSessionPreview(code) {
    try {
      const res = await fetch('/api/live?code=' + encodeURIComponent(code));
      const data = await res.json().catch(() => ({}));
      if (res.ok && data.session) {
        studentState.sessionInfo = data.session;
        studentState.error = '';
      } else {
        studentState.sessionInfo = null;
        studentState.error = data.error || '';
      }
      const slot = document.getElementById('ashyqLivePreviewSlot');
      if (slot && studentState.phase === 'join') {
        slot.innerHTML = renderJoinPreviewHtml();
      } else {
        renderStudentOverlay();
      }
    } catch (_) {}
  }

  function renderJoinPreviewHtml() {
    const info = studentState.sessionInfo;
    if (!info) return '';
    return `
      <div style="padding:12px 14px;border-radius:16px;background:var(--live-surface-soft);border:1px solid var(--live-border);margin-bottom:16px;text-align:left;">
        <div style="font-size:11px;font-weight:800;color:var(--live-green);margin-bottom:2px;">● ${esc(info.status === 'active' ? t('active') : t('lobby'))} · 👥 ${info.participantCount}</div>
        <div style="font-size:15px;font-weight:900;color:var(--live-text);">${esc(info.title)}</div>
      </div>
    `;
  }

  async function submitStudentJoin(evt) {
    if (evt) evt.preventDefault();
    const codeInput = document.getElementById('ashyqLiveJoinCode');
    const nameInput = document.getElementById('ashyqLiveJoinName');
    const code = String((codeInput ? codeInput.value : studentState.code) || '').toUpperCase().replace(/[^A-Z0-9]/g, '');
    const name = String((nameInput ? nameInput.value : studentState.name) || '').trim();

    if (code.length < 4) {
      studentState.error = t('errNoCode');
      renderStudentOverlay();
      return;
    }
    if (!name) {
      studentState.error = t('errNoName');
      renderStudentOverlay();
      return;
    }

    studentState.code = code;
    studentState.name = name;
    studentState.avatar = studentState.selectedAvatar || '🎓';
    studentState.error = '';

    try {
      localStorage.setItem('ashyq_live_player_name', name);
    } catch (_) {}

    try {
      const joined = await apiCall({
        action: 'join',
        code,
        name,
        avatar: studentState.avatar
      });

      studentState.participantId = joined.participantId;
      studentState.playerToken = joined.playerToken;
      studentState.me = joined.me;
      studentState.sessionPayload = joined.session;
      studentState.totalItems = (joined.session.itemsMeta || []).length;
      studentState.reportedFinish = false;

      if (joined.session.status === 'active') {
        enterStudentGameplay();
      } else {
        studentState.phase = 'waiting';
        renderStudentOverlay();
        startStudentPolling();
      }
    } catch (err) {
      studentState.error = err.message || 'Join failed';
      renderStudentOverlay();
    }
  }

  function enterStudentGameplay() {
    studentState.phase = 'playing';
    studentState.reportedFinish = false;
    removeStudentOverlay();

    const bridge = window.AshyqStudioBridge;
    if (bridge && typeof bridge.launchLiveGame === 'function') {
      bridge.launchLiveGame(studentState.sessionPayload);
    }
    startStudentPolling();
  }

  function startStudentPolling() {
    stopStudentPolling();
    pollStudentState();
    const interval = studentState.phase === 'waiting' ? 1500 : 2800;
    studentState.pollTimer = setInterval(pollStudentState, interval);
  }

  function stopStudentPolling() {
    if (studentState.pollTimer) {
      clearInterval(studentState.pollTimer);
      studentState.pollTimer = null;
    }
  }

  async function pollStudentState() {
    if (!studentState.active || !studentState.code || !studentState.playerToken) return;
    try {
      const res = await apiCall({
        action: 'player_state',
        code: studentState.code,
        playerToken: studentState.playerToken
      });
      studentState.participantCount = res.participantCount || 0;
      studentState.me = res.me || studentState.me;
      studentState.leaderboard = res.leaderboard || [];
      studentState.totalItems = res.totalItems || studentState.totalItems;

      if (studentState.phase === 'waiting') {
        if (res.status === 'active') {
          if (typeof window.playSfx === 'function') window.playSfx('boost');
          enterStudentGameplay();
          return;
        }
        if (res.status === 'ended') {
          studentState.phase = 'finished';
          renderStudentOverlay();
          return;
        }
        renderStudentOverlay();
      } else if (studentState.phase === 'playing') {
        updateStudentHudRank();
        if (res.status === 'ended') {
          studentState.phase = 'finished';
          renderStudentOverlay();
        }
      } else if (studentState.phase === 'finished') {
        if (res.status === 'lobby') {
          studentState.phase = 'waiting';
          studentState.reportedFinish = false;
          startStudentPolling();
          renderStudentOverlay();
          return;
        }
        renderStudentOverlay();
      }
    } catch (err) {
      console.warn('Live student poll error:', err.message);
    }
  }

  function updateStudentHudRank() {
    const el = document.getElementById('ashyqLiveStudentRank');
    if (el && studentState.me && studentState.me.rank) {
      el.textContent = `#${studentState.me.rank} / ${studentState.participantCount || 1}`;
    }
  }

  function recordAnswer({ itemIndex, questionLabel, isCorrect, points, answerText, totalScore, allowRetry } = {}) {
    if (!studentState.active || studentState.phase !== 'playing' || !studentState.playerToken) return;
    const bridge = window.AshyqStudioBridge;
    const computedScore = typeof totalScore === 'number'
      ? totalScore
      : (bridge && bridge.getCurrentScore ? bridge.getCurrentScore() : 0);

    apiCall({
      action: 'answer',
      code: studentState.code,
      playerToken: studentState.playerToken,
      itemIndex: Math.max(0, Number(itemIndex) || 0),
      questionLabel: String(questionLabel || '').slice(0, 160),
      isCorrect: Boolean(isCorrect),
      points: Math.max(0, Math.floor(Number(points) || 0)),
      answerText: String(answerText || '').slice(0, 160),
      totalScore: Math.max(0, Math.floor(Number(computedScore) || 0)),
      allowRetry: Boolean(allowRetry)
    }).then(res => {
      if (res.me) studentState.me = res.me;
      if (res.participantCount) studentState.participantCount = res.participantCount;
      updateStudentHudRank();
    }).catch(err => {
      console.warn('Live answer sync error:', err.message);
    });
  }

  async function finish(totalScore) {
    if (!studentState.active || !studentState.playerToken || studentState.reportedFinish) return;
    studentState.reportedFinish = true;
    const bridge = window.AshyqStudioBridge;
    const finalScore = typeof totalScore === 'number'
      ? totalScore
      : (bridge && bridge.getCurrentScore ? bridge.getCurrentScore() : 0);

    try {
      const res = await apiCall({
        action: 'finish',
        code: studentState.code,
        playerToken: studentState.playerToken,
        totalScore: Math.max(0, Math.floor(Number(finalScore) || 0))
      });
      studentState.me = res.me || studentState.me;
      studentState.participantCount = res.participantCount || studentState.participantCount;
      studentState.leaderboard = res.leaderboard || [];
    } catch (err) {
      console.warn('Live finish sync error:', err.message);
    }

    studentState.phase = 'finished';
    renderStudentOverlay();
  }

  function leaveStudentSession() {
    stopStudentPolling();
    studentState.active = false;
    studentState.phase = 'idle';
    studentState.playerToken = '';
    studentState.code = '';
    removeStudentOverlay();
    try {
      const url = new URL(window.location.href);
      if (url.searchParams.has('live')) {
        url.searchParams.delete('live');
        window.history.replaceState({}, '', url.toString());
      }
    } catch (_) {}
    if (window.AshyqStudioBridge && typeof window.AshyqStudioBridge.goHome === 'function') {
      window.AshyqStudioBridge.goHome();
    }
  }

  function removeStudentOverlay() {
    const el = document.getElementById('ashyqLiveStudentOverlay');
    if (el) el.remove();
    document.body.style.overflow = '';
  }

  function renderStudentOverlay() {
    if (!studentState.active || studentState.phase === 'playing') {
      removeStudentOverlay();
      return;
    }

    let root = document.getElementById('ashyqLiveStudentOverlay');
    if (!root) {
      root = document.createElement('div');
      root.id = 'ashyqLiveStudentOverlay';
      root.className = 'live-student-backdrop';
      document.body.appendChild(root);
      document.body.style.overflow = 'hidden';
    }

    if (studentState.phase === 'join') {
      root.innerHTML = `
        <div class="live-student-card">
          <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:10px;">
            <span style="font-size:11px;font-weight:900;letter-spacing:0.08em;text-transform:uppercase;color:var(--live-accent);">📡 AshyqLab Live</span>
            <button type="button" class="live-icon-btn" style="height:30px;padding:0 10px;" onclick="window.AshyqLive._leaveStudent()">✕</button>
          </div>
          <h2 style="margin:0 0 6px;font-size:23px;font-weight:900;color:var(--live-text);">${esc(t('joinTitle'))}</h2>
          <p style="margin:0 0 18px;font-size:13px;color:var(--live-muted);">${esc(t('joinSub'))}</p>

          <div id="ashyqLivePreviewSlot">${renderJoinPreviewHtml()}</div>

          <form onsubmit="window.AshyqLive._submitJoin(event)" style="display:flex;flex-direction:column;gap:12px;">
            <input id="ashyqLiveJoinCode" class="live-input live-input--pin" maxlength="8" value="${esc(studentState.code)}" placeholder="${esc(t('codePlaceholder'))}" oninput="this.value=this.value.toUpperCase().replace(/[^A-Z0-9]/g,''); window.AshyqLive._onCodeInput(this.value);" required>
            <input id="ashyqLiveJoinName" class="live-input" maxlength="36" value="${esc(studentState.name)}" placeholder="${esc(t('namePlaceholder'))}" oninput="window.AshyqLive._onNameInput(this.value)" required>

            <div style="text-align:left;margin-top:4px;">
              <div style="font-size:11.5px;font-weight:800;color:var(--live-muted);margin-bottom:6px;">${esc(t('pickAvatar'))}</div>
              <div class="live-avatar-grid">
                ${AVATARS.map(av => `
                  <button type="button" class="live-avatar-btn ${studentState.selectedAvatar === av ? 'active' : ''}" onclick="window.AshyqLive._pickAvatar('${av}')">${av}</button>
                `).join('')}
              </div>
            </div>

            ${studentState.error ? `<div style="padding:10px 12px;border-radius:12px;background:var(--live-red-bg);color:var(--live-red);font-size:12.5px;font-weight:700;">${esc(studentState.error)}</div>` : ''}

            <button type="submit" id="ashyqLiveJoinSubmit" class="live-action-btn live-action-btn--primary" style="width:100%;height:48px;justify-content:center;font-size:15px;">
              ${esc(t('joinBtn'))}
            </button>
          </form>
        </div>
      `;
      return;
    }

    if (studentState.phase === 'waiting') {
      root.innerHTML = `
        <div class="live-student-card">
          <div style="font-size:56px;margin-bottom:8px;">${esc(studentState.avatar)}</div>
          <span class="live-status-pill is-lobby" style="margin-bottom:12px;">
            <span class="live-pulse-dot"></span>
            <span>PIN: ${esc(formatPin(studentState.code))}</span>
          </span>
          <h2 style="margin:6px 0;font-size:24px;font-weight:900;color:var(--live-text);">${esc(t('waitingHostTitle'))}</h2>
          <p style="margin:0 0 14px;font-size:14px;font-weight:700;color:var(--live-accent);">${esc(studentState.name)}</p>
          <div style="padding:16px;border-radius:18px;background:var(--live-surface-soft);border:1px solid var(--live-border);margin-bottom:18px;">
            <div style="font-size:14px;font-weight:800;color:var(--live-text);margin-bottom:4px;">${esc(studentState.sessionPayload?.title || '')}</div>
            <div style="font-size:13px;color:var(--live-muted);margin-bottom:10px;">${esc(t('waitingHostDesc'))}</div>
            <div style="font-size:12.5px;font-weight:800;color:var(--live-green);">👥 ${esc(t('connectedCount'))}: ${studentState.participantCount || 1}</div>
          </div>
          <button type="button" class="live-icon-btn" style="width:100%;justify-content:center;" onclick="window.AshyqLive._leaveStudent()">${esc(t('leaveLive'))}</button>
        </div>
      `;
      return;
    }

    // FINISHED PHASE
    const me = studentState.me || { score: 0, correctCount: 0, wrongCount: 0, accuracy: 0, rank: 1 };
    const top = (studentState.leaderboard || []).slice(0, 6);
    root.innerHTML = `
      <div class="live-student-card" style="max-width:520px;">
        <div style="font-size:52px;margin-bottom:4px;">${me.rank === 1 ? '🏆' : me.rank <= 3 ? '🥇' : '🎉'}</div>
        <h2 style="margin:0 0 4px;font-size:24px;font-weight:900;color:var(--live-text);">${esc(t('yourResult'))}</h2>
        <p style="margin:0 0 16px;font-size:13px;color:var(--live-muted);">${esc(studentState.avatar)} ${esc(studentState.name)} · PIN ${esc(formatPin(studentState.code))}</p>

        <div style="display:grid;grid-template-columns:repeat(3,1fr);gap:10px;margin-bottom:18px;">
          <div style="padding:12px;border-radius:16px;background:var(--live-surface-soft);border:1px solid var(--live-border);">
            <div style="font-size:10.5px;font-weight:800;color:var(--live-muted);text-transform:uppercase;">${esc(t('yourPlace'))}</div>
            <div style="font-size:24px;font-weight:900;color:var(--live-accent);">#${me.rank || 1}</div>
          </div>
          <div style="padding:12px;border-radius:16px;background:var(--live-surface-soft);border:1px solid var(--live-border);">
            <div style="font-size:10.5px;font-weight:800;color:var(--live-muted);text-transform:uppercase;">${esc(t('scoreCol'))}</div>
            <div style="font-size:24px;font-weight:900;color:var(--live-text);">${me.score || 0}</div>
          </div>
          <div style="padding:12px;border-radius:16px;background:var(--live-surface-soft);border:1px solid var(--live-border);">
            <div style="font-size:10.5px;font-weight:800;color:var(--live-muted);text-transform:uppercase;">${esc(t('accCol'))}</div>
            <div style="font-size:24px;font-weight:900;color:var(--live-green);">${me.accuracy || 0}%</div>
          </div>
        </div>

        ${top.length > 0 ? `
          <div style="text-align:left;margin-bottom:16px;">
            <div style="font-size:12px;font-weight:900;color:var(--live-muted);text-transform:uppercase;margin-bottom:8px;">🏆 ${esc(t('topBoard'))}</div>
            <div class="live-lb-list">
              ${top.map(p => `
                <div class="live-lb-row ${p.id === studentState.participantId ? 'is-me' : ''}" style="padding:9px 12px;">
                  <div class="live-lb-rank" style="width:30px;height:30px;font-size:12.5px;">${p.rank <= 3 ? ['🥇', '🥈', '🥉'][p.rank - 1] : p.rank}</div>
                  <div style="font-weight:800;font-size:13.5px;text-align:left;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;">${esc(p.avatar)} ${esc(p.name)}</div>
                  <div style="font-weight:900;font-size:15px;color:var(--live-accent);">${p.score}</div>
                </div>
              `).join('')}
            </div>
          </div>
        ` : ''}

        <p style="font-size:11.5px;color:var(--live-muted);margin:0 0 14px;">${esc(t('hostRestartNote'))}</p>
        <button type="button" class="live-icon-btn" style="width:100%;justify-content:center;height:42px;" onclick="window.AshyqLive._leaveStudent()">${esc(t('leaveLive'))}</button>
      </div>
    `;
  }

  function getStudentHudHtml() {
    if (!studentState.active || studentState.phase !== 'playing') return '';
    return `
      <div class="live-student-hud-pill">
        <span style="width:8px;height:8px;border-radius:50%;background:#10b981;display:inline-block;"></span>
        <span>LIVE · ${esc(formatPin(studentState.code))}</span>
        <span>·</span>
        <span>${esc(studentState.avatar)} ${esc(studentState.name)}</span>
        <span id="ashyqLiveStudentRank" style="color:var(--live-accent);">${studentState.me?.rank ? '#' + studentState.me.rank : ''}</span>
      </div>
    `;
  }

  window.AshyqLive = {
    openHostLauncher,
    openJoinModal,
    recordAnswer,
    finish,
    isStudentActive: () => studentState.active && studentState.phase === 'playing',
    isHostActive: () => hostState.active,
    getStudentHudHtml,
    _hostCmd: hostCommand,
    _setTab: setHostTab,
    _selectMode: selectHostMode,
    _copyLink: copyHostLink,
    _fullscreen: toggleHostFullscreen,
    _closeHost: () => closeHostOverlay(false),
    _exportCsv: exportHostCsv,
    _submitJoin: submitStudentJoin,
    _leaveStudent: leaveStudentSession,
    _pickAvatar: (av) => {
      studentState.selectedAvatar = av;
      const nameEl = document.getElementById('ashyqLiveJoinName');
      const codeEl = document.getElementById('ashyqLiveJoinCode');
      if (nameEl) studentState.name = nameEl.value;
      if (codeEl) studentState.code = codeEl.value.toUpperCase().replace(/[^A-Z0-9]/g, '');
      renderStudentOverlay();
    },
    _onCodeInput: (val) => {
      studentState.code = val;
      if (val.length === 6) fetchSessionPreview(val);
    },
    _onNameInput: (val) => {
      studentState.name = val;
    }
  };
})();
