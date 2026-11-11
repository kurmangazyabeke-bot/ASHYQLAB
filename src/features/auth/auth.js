(function (window) {
  'use strict';

  const $ = selector => document.querySelector(selector);
  const escape = value => String(value ?? '').replace(/[&<>"']/g, char => ({
    '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
  })[char]);
  const language = () => {
    try {
      const saved = localStorage.getItem('vsh-lang');
      return ['kk', 'ru', 'en'].includes(saved) ? saved : 'kk';
    } catch {
      return 'kk';
    }
  };
  const t = (kk, ru, en) => ({kk, ru, en})[language()];
  const emit = (name, detail) => window.dispatchEvent(new CustomEvent(name, {detail}));
  const channel = typeof BroadcastChannel !== 'undefined' ? new BroadcastChannel('ashyq-account') : null;
  const adminPage = () => document.body.hasAttribute('data-admin-page');
  const accountPage = () => document.body.hasAttribute('data-account-page') && !adminPage();
  const userIcon = '<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="1.7" aria-hidden="true"><circle cx="12" cy="8" r="3.2"/><path d="M5 20v-2a5 5 0 0 1 5-5h4a5 5 0 0 1 5 5v2"/></svg>';
  const eyeIcon = '<svg viewBox="0 0 24 24" width="19" height="19" fill="none" stroke="currentColor" stroke-width="1.7" aria-hidden="true"><path d="M2 12s3.5-6 10-6 10 6 10 6-3.5 6-10 6-10-6-10-6Z"/><circle cx="12" cy="12" r="2.7"/></svg>';
  const generationReason = () => t(
    'Материал жасау және сақтау үшін аккаунтқа кіріңіз.',
    'Для генерации и сохранения материалов войдите в аккаунт.',
    'Sign in to generate and save your work.'
  );

  let resolveReady, queueTimer, lastFocus, googleClient;
  let mode = 'login', reason = '', nextPage = false, submitting = false;
  let stateVersion = 0, libraryRequest = 0;

  function avatarMarkup(user = {}) {
    const initials = (user.name || 'Ashyq Lab').trim().split(/\s+/).slice(0, 2)
      .map(part => Array.from(part)[0] || '').join('').toUpperCase();
    const color = ['indigo', 'rose', 'teal', 'amber'].includes(user.avatarColor) ? user.avatarColor : 'indigo';
    const avatar = String(user.avatar || '');
    const validPhoto = /^data:image\/(?:jpeg|webp);base64,[A-Za-z0-9+/=]+$/.test(avatar)
      || /^https:\/\/lh[0-9]+\.googleusercontent\.com\//.test(avatar);
    return '<span class="cloud-avatar" data-avatar="' + color + '" aria-hidden="true"><span>'
      + escape(initials) + '</span>' + (validPhoto
        ? '<img src="' + escape(avatar) + '" alt="" referrerpolicy="no-referrer">'
        : '') + '</span>';
  }

  async function listAll(endpoint, key) {
    let after = null;
    const items = new Map();
    do {
      const result = await auth.api(endpoint, {action: 'list', after});
      for (const item of result[key]) items.set(item.id, item);
      after = accountPage() ? result.next : null;
    } while (after);
    return [...items.values()];
  }

  function setUser(user) {
    if (auth.currentUser?.id !== user?.id) {
      stateVersion++;
      clearTimeout(queueTimer);
      auth.docs = [];
      auth.games = [];
      auth.records = [];
      auth.libraryError = null;
    }
    auth.currentUser = user;
    auth.mountNavUi();
  }

  async function refreshSession() {
    const version = stateVersion;
    const {user} = await auth.api('auth', {action: 'session'});
    if (version !== stateVersion) return auth.currentUser;
    auth.sessionError = null;
    const changed = auth.currentUser?.id !== user?.id;
    setUser(user);
    if (changed) emit('ashyq:auth-ready', user);
    return user;
  }

  async function loadGoogleButton() {
    const target = $('#cloud-google-button');
    try {
      if (!googleClient) googleClient = fetch('/api/auth').then(response => response.json());
      const {googleClientId} = await googleClient;
      if (!googleClientId || !target.isConnected) return;
      if (!window.google?.accounts) {
        await new Promise((resolve, reject) => {
          const script = document.createElement('script');
          script.src = 'https://accounts.google.com/gsi/client';
          script.onload = resolve;
          script.onerror = reject;
          document.head.append(script);
        });
      }
      if (!target.isConnected) return;
      window.google.accounts.id.initialize({
        client_id: googleClientId,
        callback: async response => {
          try {
            await auth.establish(await auth.api('auth', {action: 'google_auth', credential: response.credential}));
          } catch (error) {
            const message = $('#cloud-auth-error');
            if (message) message.textContent = error.message;
          }
        }
      });
      window.google.accounts.id.renderButton(target, {theme: 'outline', size: 'large'});
    } catch {
      googleClient = null;
    }
  }

  function renderAuth(draft = {}) {
    const register = mode === 'register';
    const localLogin = !register && (document.body.hasAttribute('data-admin-page') || ['localhost', '127.0.0.1', '[::1]'].includes(location.hostname));
    const content = $('#cloud-auth-content');
    content.innerHTML = [
      '<div class="cloud-auth-brand"><img src="assets/logo-book.png" alt=""><span>Ashyq<b>Lab</b></span></div>',
      '<div class="cloud-auth-tabs">',
      '<button type="button" data-auth-tab="login" aria-pressed="' + !register + '">' + t('Кіру', 'Вход', 'Sign in') + '</button>',
      '<button type="button" data-auth-tab="register" aria-pressed="' + register + '">' + t('Тіркелу', 'Регистрация', 'Register') + '</button></div>',
      '<h2 id="cloud-auth-title" tabindex="-1">' + (register
        ? t('Аккаунт ашу', 'Создайте аккаунт', 'Create your account')
        : t('Қош келдіңіз', 'Войдите в AshyqLab', 'Sign in to AshyqLab')) + '</h2>',
      '<p id="cloud-auth-description" class="cloud-intro">' + escape(reason || t(
        'Жұмыстарыңызға кез келген құрылғыдан оралыңыз.',
        'Открывайте свои работы с любого устройства.',
        'Access your work from any device.'
      )) + '</p>',
      '<form id="cloud-auth-form">',
      register ? '<label>' + t('Аты-жөні', 'Имя', 'Name')
        + '<input name="name" autocomplete="name" minlength="2" maxlength="100" required value="' + escape(draft.name) + '"></label>' : '',
      '<label>' + (localLogin ? t('Пошта немесе логин', 'Почта или логин', 'Email or username') : t('Электрондық пошта', 'Электронная почта', 'Email'))
        + '<input name="email" type="' + (localLogin ? 'text' : 'email') + '" autocomplete="username" autocapitalize="none" maxlength="254" required value="' + escape(draft.email) + '"></label>',
      '<label for="cloud-password">' + t('Құпиясөз', 'Пароль', 'Password') + '</label>',
      '<div class="cloud-password-field"><input id="cloud-password" name="password" type="password"' + (localLogin ? '' : ' minlength="8"') + ' maxlength="128" required autocomplete="'
        + (register ? 'new-password' : 'current-password') + '"' + (register ? ' aria-describedby="cloud-password-note"' : '') + '>',
      '<button type="button" data-show-password aria-pressed="false" aria-label="' + t('Құпиясөзді көрсету', 'Показать пароль', 'Show password') + '">' + eyeIcon + '</button></div>',
      register ? '<small id="cloud-password-note">' + t('Кемінде 8 таңба', 'Не менее 8 символов', 'At least 8 characters') + '</small>' : '',
      '<p id="cloud-auth-error" class="cloud-form-error" role="alert"></p>',
      '<button class="cloud-primary" type="submit">' + (register
        ? t('Аккаунт жасау', 'Создать аккаунт', 'Create account')
        : t('Кіру', 'Войти', 'Sign in')) + '<span aria-hidden="true">↗</span></button>',
      '</form><div id="cloud-google-button"></div>'
    ].join('');
    loadGoogleButton();
  }

  function injectUI() {
    if ($('#ashyqAuthModal')) return;
    if (!document.querySelector('link[href*="cloud-account.css"]')) {
      const style = document.createElement('link');
      style.rel = 'stylesheet';
      style.href = 'src/styles/cloud-account.css?v=3';
      document.head.append(style);
    }
    const host = document.createElement('div');
    host.className = 'notranslate';
    host.setAttribute('translate', 'no');
    host.innerHTML = '<dialog id="ashyqAuthModal" class="cloud-dialog" aria-labelledby="cloud-auth-title" aria-describedby="cloud-auth-description">'
      + '<div class="cloud-auth-layout"><aside class="cloud-auth-art" aria-hidden="true"><div class="cloud-auth-orbit">'
      + '<i></i><i></i><i></i><span><img src="assets/logo-book.png" alt=""></span></div>'
      + '<div><small>ASHYQLAB</small><strong>' + t('Жеке кеңістік', 'Ваше пространство', 'Your workspace') + '</strong>'
      + '<p>' + t('Құжаттар, слайдтар, ойындар және зертханалар.', 'Документы, слайды, игры и лаборатории.', 'Documents, slides, games and labs.') + '</p></div></aside>'
      + '<section class="cloud-auth-pane"><button class="cloud-close" type="button" data-cloud-close>×</button>'
      + '<div id="cloud-auth-content"></div></section></div></dialog><div id="cloud-account-toast" role="status"></div>';
    document.body.append(host);
    const dialog = $('#ashyqAuthModal');
    const content = $('#cloud-auth-content');
    const close = $('[data-cloud-close]');
    close.addEventListener('click', () => dialog.close());
    let startedOnBackdrop = false;
    const outside = event => {
      const rect = dialog.getBoundingClientRect();
      return event.target === dialog && (event.clientX < rect.left || event.clientX > rect.right
        || event.clientY < rect.top || event.clientY > rect.bottom);
    };
    dialog.addEventListener('pointerdown', event => { startedOnBackdrop = outside(event); });
    dialog.addEventListener('click', event => { if (startedOnBackdrop && outside(event)) dialog.close(); });
    dialog.addEventListener('close', () => {
      document.documentElement.classList.remove('cloud-auth-open');
      content.querySelector('form')?.reset();
      if (lastFocus?.isConnected) lastFocus.focus({preventScroll: true});
      else $('#cloud-open-account')?.focus({preventScroll: true});
    });
    dialog.addEventListener('cancel', () => { startedOnBackdrop = false; });

    content.addEventListener('click', event => {
      const tab = event.target.closest('[data-auth-tab]');
      if (tab && !submitting && tab.dataset.authTab !== mode) {
        const draft = Object.fromEntries(new FormData($('#cloud-auth-form')));
        mode = tab.dataset.authTab;
        renderAuth(draft);
        content.querySelector('[aria-pressed="true"]').focus();
      }
      const toggle = event.target.closest('[data-show-password]');
      if (toggle) {
        const password = $('#cloud-password');
        const show = password.type === 'password';
        password.type = show ? 'text' : 'password';
        toggle.setAttribute('aria-pressed', String(show));
        toggle.setAttribute('aria-label', show
          ? t('Құпиясөзді жасыру', 'Скрыть пароль', 'Hide password')
          : t('Құпиясөзді көрсету', 'Показать пароль', 'Show password'));
      }
    });

    content.addEventListener('submit', async event => {
      event.preventDefault();
      if (submitting) return;
      const form = event.target;
      const submit = form.querySelector('[type="submit"]');
      const errorBox = $('#cloud-auth-error');
      const values = Object.fromEntries(new FormData(form));
      submitting = true;
      submit.disabled = true;
      submit.firstChild.textContent = t('Күте тұрыңыз…', 'Подождите…', 'Please wait…');
      errorBox.textContent = '';
      try {
        if (mode === 'register') await auth.register(values);
        else await auth.login(values.email, values.password);
      } catch (error) {
        if (dialog.open) errorBox.textContent = error.message;
      } finally {
        submitting = false;
        submit.disabled = false;
        submit.firstChild.textContent = mode === 'register'
          ? t('Аккаунт жасау', 'Создать аккаунт', 'Create account')
          : t('Кіру', 'Войти', 'Sign in');
      }
    });
  }

  const auth = window.AshyqAuth = {
    currentUser: null, docs: [], games: [], records: [], sessionError: null, libraryError: null,
    ready: new Promise(resolve => { resolveReady = resolve; }),
    avatarMarkup,

    async api(endpoint, body) {
      const version = stateVersion;
      const response = await fetch('/api/' + endpoint, {
        method: 'POST', credentials: 'same-origin',
        headers: {'Content-Type': 'application/json'}, body: JSON.stringify(body)
      });
      const data = await response.json().catch(() => ({}));
      if (!response.ok || !Object.keys(data).length) {
        const error = new Error(data.error || t('Сервер қолжетімсіз.', 'Сервер недоступен.', 'The server is unavailable.'));
        error.status = response.status;
        if (response.status === 401 && endpoint !== 'auth' && version === stateVersion) {
          setUser(null);
          emit('ashyq:auth-ready', null);
        }
        throw error;
      }
      return data;
    },

    getCurrentUser() { return this.currentUser; },
    isLoggedIn() { return Boolean(this.currentUser); },
    getDocuments() { return this.currentUser ? this.docs : []; },
    getGames() { return this.currentUser ? this.games : []; },

    async init() {
      injectUI();
      this.mountNavUi();
      try {
        localStorage.removeItem('ashyq_user_session');
        localStorage.removeItem('ashyq_cloud_users');
      } catch {}
      try {
        await refreshSession();
        await this.syncWithCloud();
      } catch (error) {
        if (!this.currentUser) this.sessionError = error;
      } finally {
        resolveReady(this.currentUser);
      }
      channel?.addEventListener('message', async event => {
        try {
          const previous = this.currentUser?.id;
          await refreshSession();
          if (this.currentUser && (this.currentUser.id !== previous || event.data === 'works')) {
            await this.syncWithCloud();
          }
        } catch {}
      });
      new MutationObserver(() => this.mountNavUi()).observe(document.documentElement, {
        attributes: true, attributeFilter: ['lang']
      });
    },

    async requireAuth() {
      await this.ready;
      try {
        await refreshSession();
      } catch (error) {
        this.showToast(error.message, 'error');
        return false;
      }
      if (this.currentUser) return true;
      this.openLogin(generationReason());
      return false;
    },

    async syncWithCloud() {
      if (!this.currentUser) return;
      const version = stateVersion;
      const request = ++libraryRequest;
      this.libraryError = null;
      const [docs, games, records] = await Promise.allSettled([
        listAll('documents', 'docs'), listAll('games', 'games'), this.api('records', {action: 'list'})
      ]);
      if (version !== stateVersion || request !== libraryRequest) return;
      if (docs.status === 'fulfilled') this.docs = docs.value;
      if (games.status === 'fulfilled') this.games = games.value;
      if (records.status === 'fulfilled') {
        this.records = records.value.records;
        emit('ashyq:records-ready', this.records);
      }
      this.libraryError = [docs, games, records].find(result => result.status === 'rejected')?.reason || null;
      emit('ashyq:library-ready');
    },

    async establish(data) {
      setUser(data.user);
      this.sessionError = null;
      const goToAccount = nextPage && $('#ashyqAuthModal')?.open;
      this.closeAuthModal();
      channel?.postMessage('session');
      emit('ashyq:auth-ready', data.user);
      if (data.user.isAdmin && !adminPage()) {
        location.assign('admin.html');
        return data.user;
      }
      if (goToAccount && !accountPage()) {
        location.assign('account.html');
        return data.user;
      }
      await this.syncWithCloud();
      this.showToast(t('Аккаунтқа кірдіңіз.', 'Вы вошли в аккаунт.', 'You are signed in.'), 'success');
      return data.user;
    },

    async register(data) { return this.establish(await this.api('auth', {...data, action: 'register'})); },
    async login(email, password) { return this.establish(await this.api('auth', {action: 'login', email, password})); },

    async logout() {
      try {
        await this.api('auth', {action: 'logout'});
        setUser(null);
        channel?.postMessage('session');
        emit('ashyq:auth-ready', null);
        return true;
      } catch (error) {
        this.showToast(error.message, 'error');
        return false;
      }
    },

    async updateProfile(fields) {
      const {user} = await this.api('auth', {...fields, action: 'profile'});
      setUser(user);
      channel?.postMessage('profile');
      emit('ashyq:profile-ready', user);
      return user;
    },

    async saveDocument(doc) {
      if (!this.currentUser) { this.openLogin(); return false; }
      const version = stateVersion;
      try {
        const {doc: saved} = await this.api('documents', {action: 'save', doc});
        if (version !== stateVersion) return false;
        this.docs = [saved, ...this.docs.filter(item => item.id !== saved.id)];
        emit('ashyq:library-ready');
        channel?.postMessage('works');
        return saved;
      } catch (error) {
        this.showToast(error.message, 'error');
        return false;
      }
    },

    async saveGame(game) {
      if (!this.currentUser) { this.openLogin(); return false; }
      const version = stateVersion;
      try {
        const {game: saved} = await this.api('games', {action: 'save', game});
        if (version !== stateVersion) return false;
        this.games = [saved, ...this.games.filter(item => item.id !== saved.id)];
        emit('ashyq:library-ready');
        channel?.postMessage('works');
        return saved;
      } catch (error) {
        this.showToast(error.message, 'error');
        return false;
      }
    },

    async getDocument(id) { return (await this.api('documents', {action: 'get', docId: id})).doc; },

    async deleteDocument(id) {
      await this.api('documents', {action: 'delete', docId: id});
      this.docs = this.docs.filter(item => item.id !== id);
      emit('ashyq:library-ready');
      channel?.postMessage('works');
    },

    async deleteGame(id) {
      await this.api('games', {action: 'delete', gameId: id});
      this.games = this.games.filter(item => item.id !== id);
      emit('ashyq:library-ready');
      channel?.postMessage('works');
    },

    async saveRecord(key, value) {
      if (!this.currentUser) return false;
      try {
        await this.api('records', {action: 'save', key, value});
        return true;
      } catch (error) {
        this.showToast(error.message, 'error');
        return false;
      }
    },

    queueDocument(doc) {
      clearTimeout(queueTimer);
      if (this.currentUser) queueTimer = setTimeout(() => this.saveDocument(doc), 1200);
    },

    async copyGameLink(id) {
      try {
        const {shareToken} = await this.api('games', {action: 'share', gameId: id});
        const url = new URL('studio.html', location.href);
        url.search = new URLSearchParams({gameId: id, share: shareToken, auto: '1'});
        await navigator.clipboard.writeText(url.href);
        this.showToast(t('Сілтеме көшірілді.', 'Ссылка скопирована.', 'Link copied.'), 'success');
      } catch (error) {
        this.showToast(error.message, 'error');
      }
    },

    async importDrafts() {
      if (!await this.requireAuth()) return 0;
      const drafts = JSON.parse(localStorage.getItem('ashyq_doc_history') || '[]');
      let count = 0;
      for (const doc of drafts.slice(0, 30)) {
        if (await this.saveDocument({...doc, id: crypto.randomUUID()})) count++;
      }
      const raw = localStorage.getItem('vsh_presentation_state:guest') || localStorage.getItem('vsh_presentation_state');
      if (raw) {
        const data = JSON.parse(raw);
        if (data.slides?.length && await this.saveDocument({
          id: crypto.randomUUID(), title: data.title, docType: 'presentation', data
        })) count++;
      }
      return count;
    },

    mountNavUi() {
      let slot = $('#ashyqAuthNavSlot');
      if (!slot) {
        slot = document.createElement('div');
        slot.id = 'ashyqAuthNavSlot';
        slot.className = 'cloud-nav-slot notranslate';
        slot.setAttribute('translate', 'no');
        const target = $('.nav-actions,.pres-nav-actions,.header-actions,.header-right,.header-controls,[data-account-nav]');
        if (target) target.prepend(slot);
        else {
          slot.classList.add('cloud-nav-floating');
          document.body.append(slot);
        }
      }
      slot.classList.add('cloud-nav-slot', 'notranslate');
      slot.setAttribute('translate', 'no');
      const label = t('Жеке кабинет', 'Личный кабинет', 'My account');
      const entry = document.createElement(this.currentUser ? 'a' : 'button');
      entry.className = 'cloud-account-button';
      entry.id = 'cloud-open-account';
      if (this.currentUser) {
        entry.href = 'account.html';
        if (accountPage()) entry.setAttribute('aria-current', 'page');
        entry.setAttribute('aria-label', label + ' · ' + this.currentUser.name);
        entry.innerHTML = avatarMarkup(this.currentUser) + '<span>' + escape(this.currentUser.name) + '</span>';
      } else {
        entry.type = 'button';
        entry.setAttribute('aria-label', t('Кіру', 'Войти', 'Sign in'));
        entry.innerHTML = userIcon + '<span>' + t('Кіру', 'Войти', 'Sign in') + '</span>';
        entry.addEventListener('click', () => this.openLogin('', {goToAccount: true}));
      }
      const hadFocus = slot.contains(document.activeElement);
      slot.replaceChildren(entry);
      if (hadFocus) entry.focus({preventScroll: true});
    },

    openLogin(message = '', options = {}) {
      const dialog = $('#ashyqAuthModal');
      if (!dialog || submitting || dialog.open) return;
      reason = message;
      mode = options.register ? 'register' : 'login';
      nextPage = Boolean(options.goToAccount);
      lastFocus = document.activeElement;
      $('[data-cloud-close]').setAttribute('aria-label', t('Жабу', 'Закрыть', 'Close'));
      renderAuth();
      document.documentElement.classList.add('cloud-auth-open');
      dialog.showModal();
      $('#cloud-auth-title').focus({preventScroll: true});
    },

    openRegister() { this.openLogin('', {register: true, goToAccount: true}); },
    closeAuthModal() { $('#ashyqAuthModal')?.close(); },

    showToast(message, type = 'info') {
      const node = $('#cloud-account-toast');
      if (!node) return;
      node.textContent = message;
      node.dataset.type = type;
      node.classList.add('visible');
      clearTimeout(this.toastTimer);
      this.toastTimer = setTimeout(() => node.classList.remove('visible'), 5000);
    }
  };

  document.addEventListener('error', event => {
    if (event.target.matches?.('.cloud-avatar img')) event.target.remove();
  }, true);

  document.addEventListener('click', event => {
    const button = event.target.closest('#btn-generate,#btn-generate-doc,[onclick*="aiOpenGenerator"],[onclick*="sendAIMsg"],#btn-ai-enhance,#btn-ai-add-slide,#btn-ai-add-quiz');
    if (button && !auth.isLoggedIn()) {
      event.preventDefault();
      event.stopImmediatePropagation();
      auth.requireAuth();
    }
  }, true);

  const nativeFetch = window.fetch.bind(window);
  window.AshyqCloud = {
    async fetch(url, options = {}) {
      if (!await auth.requireAuth()) throw new Error(generationReason());
      const provider = String(url).includes('generativelanguage') ? 'gemini' : 'openai';
      const page = location.pathname.split('/').filter(Boolean).at(-1)?.replace(/\.html$/, '');
      const section = {docs: 'documents', studio: 'games', presentation: 'presentations'}[page];
      return nativeFetch('/api/generate', {
        method: 'POST', credentials: 'same-origin',
        headers: {'Content-Type': 'application/json'},
        body: JSON.stringify({provider, section, request: JSON.parse(options.body || '{}')}),
        signal: options.signal
      });
    }
  };

  window.fetch = function (resource, options) {
    let host;
    try { host = new URL(typeof resource === 'string' ? resource : resource?.url, location.href).hostname; }
    catch {}
    if (['generativelanguage.googleapis.com', 'api.openai.com', 'gen.pollinations.ai'].includes(host)) {
      return window.AshyqCloud.fetch(resource, options);
    }
    return nativeFetch(resource, options);
  };

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', () => auth.init());
  else auth.init();
})(window);
