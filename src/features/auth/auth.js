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
  const googleLogo = '<svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true"><path fill="#4285F4" d="M23.49 12.27c0-.79-.07-1.54-.2-2.27H12v4.3h6.45a5.52 5.52 0 0 1-2.39 3.62v3h3.87c2.26-2.08 3.56-5.15 3.56-8.65Z"/><path fill="#34A853" d="M12 24c3.24 0 5.96-1.07 7.94-2.91l-3.87-3c-1.07.72-2.44 1.15-4.07 1.15-3.13 0-5.78-2.11-6.73-4.96H1.28v3.1A12 12 0 0 0 12 24Z"/><path fill="#FBBC05" d="M5.27 14.28A7.2 7.2 0 0 1 4.9 12c0-.79.14-1.56.37-2.28v-3.1H1.28A12 12 0 0 0 0 12c0 1.94.46 3.77 1.28 5.38l3.99-3.1Z"/><path fill="#EA4335" d="M12 4.76c1.76 0 3.34.61 4.58 1.8l3.44-3.44C17.95 1.19 15.23 0 12 0A12 12 0 0 0 1.28 6.62l3.99 3.1c.95-2.85 3.6-4.96 6.73-4.96Z"/></svg>';
  const generationReason = () => t(
    'Материал жасау және сақтау үшін аккаунтқа кіріңіз.',
    'Для генерации и сохранения материалов войдите в аккаунт.',
    'Sign in to generate and save your work.'
  );

  let resolveReady, queueTimer, lastFocus, authConfigPromise, resendTimer;
  let mode = 'login', reason = '', nextPage = false, submitting = false;
  let pendingOtp = null;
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

  function clearOtpTimer() {
    clearInterval(resendTimer);
    resendTimer = null;
  }

  function updateResendButton() {
    const button = $('[data-otp-resend]');
    if (!button || !pendingOtp) return;
    const remaining = Math.ceil((pendingOtp.resendUntil - Date.now()) / 1000);
    if (remaining > 0) {
      button.disabled = true;
      button.textContent = t(
        'Қайта жіберу (' + remaining + ' с)',
        'Отправить повторно (' + remaining + ' с)',
        'Resend code (' + remaining + 's)'
      );
    } else {
      button.disabled = submitting;
      button.textContent = t('Кодты қайта жіберу', 'Отправить код повторно', 'Resend code');
      clearOtpTimer();
    }
  }

  function startOtpTimer() {
    clearOtpTimer();
    updateResendButton();
    if (pendingOtp && pendingOtp.resendUntil > Date.now()) {
      resendTimer = setInterval(updateResendButton, 500);
    }
  }

  function renderGoogleFallback(target, register, configuredError = '') {
    if (!target || !target.isConnected) return;
    target.innerHTML = '<button type="button" class="cloud-google-fallback" data-google-fallback>'
      + googleLogo + '<span>'
      + (register
        ? t('Google арқылы тіркелу', 'Зарегистрироваться через Google', 'Sign up with Google')
        : t('Google арқылы кіру', 'Войти через Google', 'Continue with Google'))
      + '</span></button>';
    target.dataset.googleNotice = configuredError || t(
      'Google арқылы кіруді қосу үшін .env.local файлына Google Cloud Console ішінен GOOGLE_CLIENT_ID қосыңыз.',
      'Чтобы включить вход через Google, добавьте GOOGLE_CLIENT_ID из Google Cloud Console в файл .env.local.',
      'To enable Google Sign-In, add GOOGLE_CLIENT_ID from Google Cloud Console to .env.local.'
    );
  }

  async function loadGoogleButton() {
    const target = $('#cloud-google-button');
    if (!target) return;
    const register = mode === 'register';
    try {
      if (!authConfigPromise) {
        authConfigPromise = fetch('/api/auth', {credentials: 'same-origin'}).then(response => response.json());
      }
      const config = await authConfigPromise;
      const googleClientId = String(config?.googleClientId || '').trim();
      if (!target.isConnected) return;
      if (!googleClientId) {
        renderGoogleFallback(target, register);
        return;
      }
      if (!window.google?.accounts?.id) {
        await new Promise((resolve, reject) => {
          const existing = document.querySelector('script[data-google-gsi]');
          if (existing) {
            existing.addEventListener('load', resolve, {once: true});
            existing.addEventListener('error', reject, {once: true});
            return;
          }
          const script = document.createElement('script');
          script.src = 'https://accounts.google.com/gsi/client?hl=' + encodeURIComponent(language());
          script.async = true;
          script.defer = true;
          script.dataset.googleGsi = '1';
          script.onload = resolve;
          script.onerror = reject;
          document.head.append(script);
        });
      }
      if (!target.isConnected || !window.google?.accounts?.id) return;
      target.innerHTML = '';
      delete target.dataset.googleNotice;
      const isDark = document.documentElement.getAttribute('data-theme') === 'dark';
      const width = Math.min(368, Math.max(240, Math.floor(target.clientWidth || 320)));
      window.google.accounts.id.initialize({
        client_id: googleClientId,
        ux_mode: 'popup',
        auto_select: false,
        callback: async response => {
          const errorBox = $('#cloud-auth-error');
          if (errorBox) errorBox.textContent = '';
          try {
            const data = await auth.api('auth', {
              action: 'google_auth',
              credential: response.credential,
              lang: language()
            });
            await auth.establish(data);
          } catch (error) {
            if (errorBox) errorBox.textContent = error.message;
          }
        }
      });
      window.google.accounts.id.renderButton(target, {
        theme: isDark ? 'filled_black' : 'outline',
        size: 'large',
        shape: 'rectangular',
        text: register ? 'signup_with' : 'continue_with',
        logo_alignment: 'left',
        width,
        locale: language()
      });
    } catch {
      authConfigPromise = null;
      renderGoogleFallback(target, register, t(
        'Google қызметін жүктеу мүмкін болмады. Интернет байланысын тексеріңіз.',
        'Не удалось загрузить Google Sign-In. Проверьте подключение к интернету.',
        'Unable to load Google Sign-In. Please check your connection.'
      ));
    }
  }

  function renderOtpStep() {
    const content = $('#cloud-auth-content');
    if (!content || !pendingOtp) return;
    const isRegister = pendingOtp.purpose === 'register';
    const devBanner = pendingOtp.delivery === 'local-preview' && pendingOtp.devCode
      ? '<div class="cloud-otp-dev"><span>'
        + t('Localhost тест режимі (SMTP бапталмаған) · Код: ', 'Тестовый режим localhost (SMTP не настроен) · Код: ', 'Localhost test mode (SMTP not configured) · Code: ')
        + '<strong>' + escape(pendingOtp.devCode) + '</strong></span>'
        + '<button type="button" data-otp-fill="' + escape(pendingOtp.devCode) + '">'
        + t('Енгізу', 'Вставить', 'Fill') + '</button></div>'
      : '';
    content.innerHTML = [
      '<div class="cloud-auth-brand"><img src="assets/logo-book.png" alt=""><span>Ashyq<b>Lab</b></span></div>',
      '<h2 id="cloud-auth-title" tabindex="-1">' + t('Поштаны растау', 'Подтвердите почту', 'Verify your email') + '</h2>',
      '<p id="cloud-auth-description" class="cloud-intro">' + (isRegister
        ? t('Тіркелуді аяқтау үшін поштаңызға жіберілген 6 таңбалы кодты енгізіңіз.',
            'Для завершения регистрации введите 6-значный код, отправленный на вашу почту.',
            'Enter the 6-digit code sent to your email to finish creating your account.')
        : t('Кіруді растау үшін поштаңызға жіберілген 6 таңбалы кодты енгізіңіз.',
            'Для подтверждения входа введите 6-значный код, отправленный на вашу почту.',
            'Enter the 6-digit code sent to your email to finish signing in.')) + '</p>',
      '<div class="cloud-otp-target">' + escape(pendingOtp.email) + '</div>',
      devBanner,
      '<form id="cloud-otp-form">',
      '<label for="cloud-otp-code">' + t('Бір реттік код (6 цифр)', 'Одноразовый код (6 цифр)', 'One-time code (6 digits)') + '</label>',
      '<input id="cloud-otp-code" class="cloud-otp-input" name="code" type="text" inputmode="numeric" autocomplete="one-time-code" maxlength="6" pattern="[0-9]{6}" placeholder="••••••" required>',
      '<p id="cloud-auth-error" class="cloud-form-error" role="alert"></p>',
      '<button class="cloud-primary" type="submit">' + (isRegister
        ? t('Растау және аккаунт ашу', 'Подтвердить и создать', 'Verify & create account')
        : t('Растау және кіру', 'Подтвердить и войти', 'Verify & sign in')) + '<span aria-hidden="true">↗</span></button>',
      '<div class="cloud-otp-actions">',
      '<button type="button" class="cloud-link-button" data-otp-resend></button>',
      '<button type="button" class="cloud-link-button" data-otp-back>' + t('← Поштаны өзгерту', '← Изменить почту', '← Change email') + '</button>',
      '</div>',
      '</form>'
    ].join('');
    startOtpTimer();
    $('#cloud-otp-code')?.focus({preventScroll: true});
  }

  function renderAuth(draft = {}) {
    clearOtpTimer();
    if (pendingOtp) {
      renderOtpStep();
      return;
    }
    const register = mode === 'register';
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
      '<div class="cloud-google-wrap"><div id="cloud-google-button"></div></div>',
      '<div class="cloud-auth-divider"><span>' + t('немесе электрондық пошта арқылы', 'или через электронную почту', 'or continue with email') + '</span></div>',
      '<form id="cloud-auth-form">',
      register ? '<label>' + t('Аты-жөні', 'Имя', 'Name')
        + '<input name="name" autocomplete="name" minlength="2" maxlength="100" required value="' + escape(draft.name) + '"></label>' : '',
      '<label>' + t('Электрондық пошта', 'Электронная почта', 'Email')
        + '<input name="email" type="email" autocomplete="username" autocapitalize="none" maxlength="254" required value="' + escape(draft.email) + '"></label>',
      '<small class="cloud-field-note">' + t(
        'Пошта арқылы кіру/тіркелу кезінде бір реттік растау коды жіберіледі.',
        'При входе и регистрации по почте отправляется одноразовый код подтверждения.',
        'A one-time confirmation code will be sent to your email.'
      ) + '</small>',
      '<label for="cloud-password">' + t('Құпиясөз', 'Пароль', 'Password') + '</label>',
      '<div class="cloud-password-field"><input id="cloud-password" name="password" type="password" minlength="8" maxlength="128" required autocomplete="'
        + (register ? 'new-password' : 'current-password') + '"' + (register ? ' aria-describedby="cloud-password-note"' : '') + '>',
      '<button type="button" data-show-password aria-pressed="false" aria-label="' + t('Құпиясөзді көрсету', 'Показать пароль', 'Show password') + '">' + eyeIcon + '</button></div>',
      register ? '<small id="cloud-password-note">' + t('Кемінде 8 таңба', 'Не менее 8 символов', 'At least 8 characters') + '</small>' : '',
      '<p id="cloud-auth-error" class="cloud-form-error" role="alert"></p>',
      '<button class="cloud-primary" type="submit">' + (register
        ? t('Код алу және тіркелу', 'Получить код и создать', 'Send code & register')
        : t('Кіру', 'Войти', 'Sign in')) + '<span aria-hidden="true">↗</span></button>',
      '</form>'
    ].join('');
    loadGoogleButton();
  }

  function injectUI() {
    if ($('#ashyqAuthModal')) return;
    if (!document.querySelector('link[href*="cloud-account.css"]')) {
      const style = document.createElement('link');
      style.rel = 'stylesheet';
      style.href = 'src/styles/cloud-account.css?v=5';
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
      clearOtpTimer();
      pendingOtp = null;
      content.querySelector('form')?.reset();
      if (lastFocus?.isConnected) lastFocus.focus({preventScroll: true});
      else $('#cloud-open-account')?.focus({preventScroll: true});
    });
    dialog.addEventListener('cancel', () => { startedOnBackdrop = false; });

    content.addEventListener('input', event => {
      if (event.target.id === 'cloud-otp-code') {
        const cleaned = event.target.value.replace(/\D+/g, '').slice(0, 6);
        if (event.target.value !== cleaned) event.target.value = cleaned;
      }
    });

    content.addEventListener('click', async event => {
      const tab = event.target.closest('[data-auth-tab]');
      if (tab && !submitting && tab.dataset.authTab !== mode) {
        const draft = $('#cloud-auth-form') ? Object.fromEntries(new FormData($('#cloud-auth-form'))) : {};
        mode = tab.dataset.authTab;
        pendingOtp = null;
        renderAuth(draft);
        content.querySelector('[aria-pressed="true"]')?.focus();
        return;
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
        return;
      }
      const fallback = event.target.closest('[data-google-fallback]');
      if (fallback) {
        const box = $('#cloud-google-button');
        const errorBox = $('#cloud-auth-error');
        if (errorBox) errorBox.textContent = box?.dataset.googleNotice || '';
        return;
      }
      const fill = event.target.closest('[data-otp-fill]');
      if (fill) {
        const input = $('#cloud-otp-code');
        if (input) {
          input.value = fill.dataset.otpFill || '';
          input.focus();
        }
        return;
      }
      const back = event.target.closest('[data-otp-back]');
      if (back && !submitting) {
        const draft = pendingOtp?.draft || {email: pendingOtp?.email || ''};
        pendingOtp = null;
        renderAuth(draft);
        return;
      }
      const resend = event.target.closest('[data-otp-resend]');
      if (resend && !submitting && pendingOtp && !resend.disabled) {
        const errorBox = $('#cloud-auth-error');
        submitting = true;
        resend.disabled = true;
        if (errorBox) errorBox.textContent = '';
        try {
          const result = await auth.resendOtp(pendingOtp.challengeId);
          pendingOtp = {
            ...pendingOtp,
            challengeId: result.challengeId,
            resendUntil: Date.now() + (Number(result.resendAfter) || 45) * 1000,
            delivery: result.delivery,
            devCode: result.devCode || ''
          };
          renderOtpStep();
          auth.showToast(t('Жаңа код жіберілді.', 'Новый код отправлен.', 'A new code has been sent.'), 'success');
        } catch (error) {
          if (errorBox) errorBox.textContent = error.message;
        } finally {
          submitting = false;
          updateResendButton();
        }
      }
    });

    content.addEventListener('submit', async event => {
      event.preventDefault();
      if (submitting) return;
      const form = event.target;
      const submit = form.querySelector('[type="submit"]');
      const errorBox = $('#cloud-auth-error');
      const values = Object.fromEntries(new FormData(form));
      const originalLabel = submit.firstChild.textContent;
      submitting = true;
      submit.disabled = true;
      submit.firstChild.textContent = t('Күте тұрыңыз…', 'Подождите…', 'Please wait…');
      if (errorBox) errorBox.textContent = '';
      try {
        if (form.id === 'cloud-otp-form' && pendingOtp) {
          await auth.verifyOtp(pendingOtp.challengeId, values.code);
        } else {
          const result = mode === 'register'
            ? await auth.register(values)
            : await auth.login(values.email, values.password);
          if (result?.requiresOtp) {
            pendingOtp = {
              challengeId: result.challengeId,
              email: result.email,
              purpose: result.purpose,
              resendUntil: Date.now() + (Number(result.resendAfter) || 45) * 1000,
              delivery: result.delivery,
              devCode: result.devCode || '',
              draft: {name: values.name || '', email: values.email || ''}
            };
            renderOtpStep();
            return;
          }
        }
      } catch (error) {
        if (dialog.open && errorBox) errorBox.textContent = error.message;
      } finally {
        submitting = false;
        if (submit.isConnected) {
          submit.disabled = false;
          submit.firstChild.textContent = originalLabel;
        }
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
      const remainingHeader = response.headers.get('X-Ashyq-Credits-Remaining');
      if (data.credits) this.applyCreditsUpdate(data.credits);
      else if (remainingHeader !== null && remainingHeader !== '') this.applyCreditsBalance(Number(remainingHeader));
      if (!response.ok || !Object.keys(data).length) {
        const error = new Error(data.error || t('Сервер қолжетімсіз.', 'Сервер недоступен.', 'The server is unavailable.'));
        error.status = response.status;
        if (data.code) error.code = data.code;
        if (response.status === 402 && data.code === 'INSUFFICIENT_CREDITS') {
          if (typeof data.available === 'number') this.applyCreditsBalance(data.available);
          this.showInsufficientCreditsNotice(error.message);
        }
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
      pendingOtp = null;
      clearOtpTimer();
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

    async register(data) {
      const response = await this.api('auth', {...data, action: 'register', lang: language()});
      if (response.requiresOtp) return response;
      return this.establish(response);
    },

    async login(email, password) {
      const response = await this.api('auth', {action: 'login', email, password, lang: language()});
      if (response.requiresOtp) return response;
      return this.establish(response);
    },

    async verifyOtp(challengeId, code) {
      const response = await this.api('auth', {action: 'verify_otp', challengeId, code: String(code || '').trim(), lang: language()});
      return this.establish(response);
    },

    async resendOtp(challengeId) {
      return this.api('auth', {action: 'resend_otp', challengeId, lang: language()});
    },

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

    applyCreditsUpdate(credits) {
      if (!this.currentUser || !credits) return;
      this.currentUser.credits = {...(this.currentUser.credits || {}), ...credits};
      this.mountNavUi();
      emit('ashyq:credits-updated', this.currentUser.credits);
    },

    applyCreditsBalance(balance) {
      if (!this.currentUser || this.currentUser.isAdmin || !Number.isFinite(balance)) return;
      this.currentUser.credits = {
        ...(this.currentUser.credits || {unlimited: false, maxFree: 200, monthlyRefill: 100, instagramBonusAmount: 50}),
        balance: Math.max(0, Math.floor(balance))
      };
      this.mountNavUi();
      emit('ashyq:credits-updated', this.currentUser.credits);
    },

    showInsufficientCreditsNotice(message) {
      if (window.AshyqNotify?.alert) {
        window.AshyqNotify.alert(message, {
          tone: 'warning',
          title: t('Кредит жеткіліксіз', 'Недостаточно кредитов', 'Insufficient credits')
        });
      } else {
        this.showToast(message, 'error');
      }
    },

    async refreshCredits() {
      if (!this.currentUser) return null;
      const res = await this.api('auth', {action: 'credits'});
      if (res.credits) this.applyCreditsUpdate(res.credits);
      return res;
    },

    async claimInstagramBonus() {
      if (!this.currentUser) {
        this.showToast(
          t(
            '50 бонустық кредит алу үшін аккаунтқа кіріңіз!',
            'Войдите в аккаунт, чтобы получить бонусные 50 кредитов за Instagram!',
            'Sign in to claim your +50 Instagram bonus credits!'
          ),
          'info'
        );
        return null;
      }
      if (this.currentUser.isAdmin || this.currentUser.credits?.instagramBonusClaimed) return null;
      try {
        const res = await this.api('auth', {action: 'claim_instagram_bonus'});
        if (res.credits) this.applyCreditsUpdate(res.credits);
        if (res.awarded) {
          const msg = t(
            '🎉 Instagram сілтемесіне өткеніңіз үшін +50 бонустық кредит берілді!',
            '🎉 Вам начислено +50 бонусных кредитов за переход в Instagram @ashyqlab!',
            '🎉 You received +50 bonus credits for visiting @ashyqlab on Instagram!'
          );
          if (window.AshyqNotify?.toast) window.AshyqNotify.toast(msg, 'success', 4800);
          else this.showToast(msg, 'success');
        }
        return res;
      } catch (err) {
        console.warn('Instagram bonus claim error:', err?.message);
        return null;
      }
    },

    async openCreditsModal() {
      if (!this.currentUser) {
        this.openLogin();
        return;
      }
      const existing = $('#ashyqCreditsBackdrop');
      if (existing) existing.remove();

      const backdrop = document.createElement('div');
      backdrop.id = 'ashyqCreditsBackdrop';
      backdrop.className = 'ashyq-credits-backdrop';
      backdrop.setAttribute('role', 'dialog');
      backdrop.setAttribute('aria-modal', 'true');

      const close = () => {
        window.removeEventListener('keydown', onKey);
        backdrop.remove();
      };
      const onKey = e => { if (e.key === 'Escape') close(); };
      backdrop.addEventListener('click', e => { if (e.target === backdrop) close(); });
      window.addEventListener('keydown', onKey);

      const reasonLabel = reason => {
        const map = {
          registration_bonus: t('Тіркелу бонусы', 'Бонус за регистрацию', 'Registration bonus'),
          monthly_refill: t('Ай сайынғы толықтыру', 'Ежемесячное пополнение', 'Monthly auto-refill'),
          instagram_bonus: t('Instagram бонусы (@ashyqlab)', 'Бонус за Instagram (@ashyqlab)', 'Instagram bonus (@ashyqlab)'),
          presentation_create: t('Презентация генерациясы', 'Генерация презентации', 'Presentation generation'),
          document_create: t('Құжат жасау (AI)', 'Создание документа (AI)', 'Document creation (AI)'),
          game_create: t('Интерактивті ойын жасау', 'Создание интерактивной игры', 'Interactive game creation'),
          ai_game_generate: t('Ойынға AI тест генерациясы', 'AI-генерация теста для игры', 'AI game test generation'),
          ai_doc_edit: t('Құжатты AI өңдеу', 'AI-редактирование документа', 'AI document edit'),
          ai_slide_regenerate: t('Слайдты AI жаңарту', 'AI-перегенерация слайда', 'AI slide regeneration'),
          ai_image_generate: t('AI сурет генерациясы', 'AI-генерация изображения', 'AI image generation'),
          ai_notebook_check: t('AI дәптер тексеру', 'AI-проверка тетради', 'AI notebook check'),
          ai_action: t('AI көмекші / Чат-бот', 'AI-функция / Чат-бот', 'AI assistant / Chatbot')
        };
        if (String(reason || '').startsWith('refund:')) {
          return t('Қайтару (қате)', 'Возврат (ошибка генерации)', 'Refund (error)');
        }
        return map[reason] || String(reason || '');
      };

      const renderModal = (credits, history = []) => {
        const c = credits || this.currentUser.credits || {balance: 200, unlimited: false, maxFree: 200, monthlyRefill: 100};
        const pct = c.unlimited ? 100 : Math.min(100, Math.round(((c.balance || 0) / (c.maxFree || 200)) * 100));
        const igClaimed = Boolean(c.instagramBonusClaimed);
        const igUrl = 'https://www.instagram.com/ashyqlab?srtk=Y3owb205MGZkemNs&utm_source=qr';

        backdrop.innerHTML = '<div class="ashyq-credits-card">'
          + '<div class="ashyq-credits-head">'
          + '<h2 class="ashyq-credits-title">🪙 ' + t('Кредиттер (Токендер)', 'Кредиты (Токены)', 'Credits (Tokens)') + '</h2>'
          + '<button type="button" class="ashyq-credits-close" id="ashyqCreditsClose" aria-label="' + t('Жабу', 'Закрыть', 'Close') + '">✕</button>'
          + '</div>'
          + '<div class="ashyq-credits-hero">'
          + '<div class="ashyq-credits-balance-row">'
          + '<div><div style="font-size:11.5px;font-weight:800;text-transform:uppercase;opacity:.7;margin-bottom:4px;">'
          + (c.unlimited ? t('Админ · Шексіз баланс', 'Админ · Безлимитный баланс', 'Admin · Unlimited balance') : t('Қолжетімді баланс', 'Доступный баланс', 'Available balance'))
          + '</div><div class="ashyq-credits-big">' + (c.unlimited ? '∞' : escape(String(c.balance))) + (c.unlimited ? '' : ' <span style="font-size:15px;opacity:.6;font-weight:700;">/ ' + (c.maxFree || 200) + '</span>') + '</div></div>'
          + '<span style="font-size:12px;font-weight:800;padding:5px 10px;border-radius:999px;background:rgba(79,70,229,.12);color:#4f46e5;">'
          + (c.unlimited ? t('Безлимит', 'Безлимит', 'Unlimited') : t('Тегін тариф', 'Бесплатный тариф', 'Free plan'))
          + '</span></div>'
          + '<div class="ashyq-credits-bar"><span style="width:' + pct + '%"></span></div>'
          + '<div style="font-size:12px;opacity:.8;line-height:1.45;">'
          + (c.unlimited
            ? t('Администратор аккаунты үшін барлық AI функциялар мен генерациялар шектеусіз.', 'Для аккаунта администратора все функции и генерации безлимитны.', 'Admin account has unlimited credits across all features.')
            : t('Тіркелгенде 200 кредит беріледі. Ай сайын +100 кредит автоматты қосылады (тегін аккаунт лимиті — 200 кредит).',
                'При регистрации выдаётся 200 кредитов. Каждый месяц автоматически добавляется +100 кредитов (лимит бесплатного аккаунта — максимум 200).',
                'You start with 200 credits on sign-up and automatically receive +100 every month (capped at 200 for free accounts).'))
          + '</div></div>'
          + (!c.unlimited ? '<div class="ashyq-ig-bonus-box">'
            + '<div style="flex:1;min-width:210px;">'
            + '<div style="font-size:13px;font-weight:800;margin-bottom:3px;">📸 Instagram @ashyqlab · +50 🪙</div>'
            + '<div style="font-size:12px;opacity:.85;line-height:1.4;">'
            + (igClaimed
              ? t('Бонустық 50 кредит аккаунтыңызға сәтті есептелді ✓', 'Бонусные 50 кредитов уже начислены на ваш аккаунт ✓', 'Your +50 Instagram bonus credits have been claimed ✓')
              : t('50 бонустық кредит алу үшін Instagram сілтемесіне өтіңіз', 'Перейди по ссылке на Instagram, чтобы получить бонусные 50 кредитов', 'Visit our Instagram link to get 50 bonus credits'))
            + '</div></div>'
            + '<a href="' + igUrl + '" target="_blank" rel="noopener noreferrer" class="ashyq-ig-bonus-cta">'
            + (igClaimed ? '✓ @ashyqlab' : 'Instagram (+50 🪙) →')
            + '</a></div>' : '')
          + '<div style="font-size:11.5px;font-weight:800;text-transform:uppercase;opacity:.65;margin-bottom:8px;">'
          + t('Функциялар құны', 'Стоимость функций', 'Credit Pricing') + '</div>'
          + '<div class="ashyq-credits-rates">'
          + '<div class="ashyq-rate-row"><span>🧪 ' + t('Зертханалар (237)', 'Лаборатории (237)', 'Labs (237)') + '</span><span style="color:#059669;">' + t('Тегін (0)', 'Бесплатно (0)', 'Free (0)') + '</span></div>'
          + '<div class="ashyq-rate-row"><span>🤖 ' + t('AI-чат / AI-тест', 'AI-функции и чат', 'AI Tools & Chat') + '</span><span>5 🪙</span></div>'
          + '<div class="ashyq-rate-row"><span>📸 ' + t('AI дәптер тексеру', 'AI-проверка тетради', 'AI Notebook Check') + '</span><span>5 🪙</span></div>'
          + '<div class="ashyq-rate-row"><span>📄 ' + t('Құжат жасау', 'Создание документа', 'Document Creation') + '</span><span>15 🪙</span></div>'
          + '<div class="ashyq-rate-row"><span>🎮 ' + t('Ойын жасау', 'Создание игры', 'Game Creation') + '</span><span>15 🪙</span></div>'
          + '<div class="ashyq-rate-row"><span>📊 ' + t('Презентация (SlideAI)', 'Презентация (SlideAI)', 'Presentation (SlideAI)') + '</span><span>20 🪙</span></div>'
          + '</div>'
          + (history.length ? '<div style="font-size:11.5px;font-weight:800;text-transform:uppercase;opacity:.65;margin-bottom:8px;">'
            + t('Соңғы операциялар', 'История операций', 'Recent Activity') + '</div>'
            + '<div class="ashyq-credits-history">'
            + history.slice(0, 12).map(row => '<div class="ashyq-ledger-row"><span>' + escape(reasonLabel(row.reason)) + '</span>'
              + '<span style="font-weight:900;color:' + (row.delta >= 0 ? '#059669' : '#dc2626') + ';">'
              + (row.delta >= 0 ? '+' : '') + row.delta + ' 🪙</span></div>').join('')
            + '</div>' : '')
          + '</div>';

        $('#ashyqCreditsClose')?.addEventListener('click', close);
      };

      renderModal(this.currentUser.credits, []);
      document.body.appendChild(backdrop);

      try {
        const fresh = await this.refreshCredits();
        if (backdrop.isConnected && fresh) {
          renderModal(fresh.credits, fresh.history || []);
        }
      } catch {}
    },

    async saveGame(game) {
      if (!this.currentUser) { this.openLogin(); return false; }
      const version = stateVersion;
      try {
        const {game: saved, credits, charged} = await this.api('games', {action: 'save', game});
        if (version !== stateVersion) return false;
        if (credits) this.applyCreditsUpdate(credits);
        this.games = [saved, ...this.games.filter(item => item.id !== saved.id)];
        emit('ashyq:library-ready');
        channel?.postMessage('works');
        if (charged > 0) {
          this.showToast(
            t(`Ойын жасалды (-${charged} кредит).`, `Игра создана (-${charged} кредитов).`, `Game created (-${charged} credits).`),
            'success'
          );
        }
        return saved;
      } catch (error) {
        if (error.code !== 'INSUFFICIENT_CREDITS') this.showToast(error.message, 'error');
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
      if (this.currentUser) {
        const c = this.currentUser.credits || {balance: 200, unlimited: Boolean(this.currentUser.isAdmin)};
        const pill = document.createElement('button');
        pill.type = 'button';
        pill.id = 'ashyqCreditsPill';
        pill.className = 'cloud-credits-pill'
          + (c.unlimited ? ' is-unlimited' : (Number(c.balance) < 20 ? ' is-low' : ''));
        pill.setAttribute('aria-label', t('Кредиттер балансы', 'Баланс кредитов', 'Credits balance'));
        pill.title = c.unlimited
          ? t('Админ · Шексіз кредит', 'Админ · Безлимитные кредиты', 'Admin · Unlimited credits')
          : t('Кредиттер: ', 'Кредиты: ', 'Credits: ') + c.balance + ' / ' + (c.maxFree || 200);
        pill.innerHTML = '<span>🪙</span><span>' + (c.unlimited ? '∞' : escape(String(c.balance ?? 200))) + '</span>';
        pill.addEventListener('click', () => this.openCreditsModal());
        slot.replaceChildren(pill, entry);
      } else {
        slot.replaceChildren(entry);
      }
      if (hadFocus) entry.focus({preventScroll: true});
    },

    openLogin(message = '', options = {}) {
      const dialog = $('#ashyqAuthModal');
      if (!dialog || submitting || dialog.open) return;
      reason = message;
      mode = options.register ? 'register' : 'login';
      pendingOtp = null;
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
    const igLink = event.target.closest?.('a[href*="instagram.com/ashyqlab"]');
    if (igLink) {
      auth.claimInstagramBonus();
    }
    const button = event.target.closest('#btn-generate,#btn-generate-doc,[onclick*="aiOpenGenerator"],[onclick*="sendAIMsg"],#btn-ai-enhance,#btn-ai-add-slide,#btn-ai-add-quiz');
    if (button && !auth.isLoggedIn()) {
      event.preventDefault();
      event.stopImmediatePropagation();
      auth.requireAuth();
    }
  }, true);

  const nativeFetch = window.fetch.bind(window);
  function syncCreditsFromFetch(response) {
    try {
      const rem = response.headers?.get?.('X-Ashyq-Credits-Remaining');
      if (rem !== null && rem !== undefined && rem !== '') {
        auth.applyCreditsBalance(Number(rem));
      }
      if (response.status === 402) {
        response.clone().json().then(d => {
          if (d?.code === 'INSUFFICIENT_CREDITS') {
            if (typeof d.available === 'number') auth.applyCreditsBalance(d.available);
            auth.showInsufficientCreditsNotice(d.error);
          }
        }).catch(() => {});
      }
    } catch {}
    return response;
  }

  window.AshyqCloud = {
    async fetch(url, options = {}) {
      if (!await auth.requireAuth()) throw new Error(generationReason());
      const provider = String(url).includes('generativelanguage') ? 'gemini' : 'openai';
      const page = location.pathname.split('/').filter(Boolean).at(-1)?.replace(/\.html$/, '');
      const section = {docs: 'documents', studio: 'games', presentation: 'presentations'}[page];
      const feature = window.__ashyqGenerateFeature
        || (section === 'games' ? 'ai_game_generate' : section === 'documents' ? 'ai_doc_edit' : 'ai_action');
      const res = await nativeFetch('/api/generate', {
        method: 'POST', credentials: 'same-origin',
        headers: {'Content-Type': 'application/json'},
        body: JSON.stringify({provider, section, feature, request: JSON.parse(options.body || '{}')}),
        signal: options.signal
      });
      return syncCreditsFromFetch(res);
    }
  };

  window.fetch = function (resource, options) {
    let urlObj;
    try { urlObj = new URL(typeof resource === 'string' ? resource : resource?.url, location.href); }
    catch {}
    if (urlObj && ['generativelanguage.googleapis.com', 'api.openai.com', 'gen.pollinations.ai'].includes(urlObj.hostname)) {
      return window.AshyqCloud.fetch(resource, options);
    }
    const promise = nativeFetch(resource, options);
    if (urlObj && urlObj.origin === location.origin && urlObj.pathname.startsWith('/api/')) {
      return promise.then(syncCreditsFromFetch);
    }
    return promise;
  };

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', () => auth.init());
  else auth.init();
})(window);
