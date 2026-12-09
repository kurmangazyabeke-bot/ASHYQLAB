const copy = {
  kk: {
    title: 'AshyqLab телефоныңызда', sub: 'Басты экраннан бірден ашыңыз', install: 'Орнату', menu: 'Қосымшаны орнату',
    heading: 'AshyqLab орнату', intro: 'Платформа бөлек терезеде ашылады. Зертханалар, AI және материалдарыңыз — бір жерде.',
    steps: ['AshyqLab сайтын Safari арқылы ашыңыз.', '«Бөлісу» (Поделиться) түймесін басыңыз.', '«Басты экранға» (На экран «Домой») тармағын таңдаңыз.', '«Веб-қолданба ретінде ашу» параметрі болса, қосып, «Қосу» түймесін басыңыз.'],
    other: ['Браузер мәзірін ашыңыз.', '«Қолданбаны орнату» немесе «Басты экранға қосу» тармағын таңдаңыз.'],
    hint: 'Орнатқаннан кейін басты экрандағы AshyqLab белгішесін басыңыз.', done: 'Түсінікті', close: 'Жабу'
  },
  ru: {
    title: 'AshyqLab на вашем телефоне', sub: 'Открывайте прямо с главного экрана', install: 'Установить', menu: 'Установить приложение',
    heading: 'Установить AshyqLab', intro: 'Платформа откроется в отдельном окне. Лаборатории, ИИ и ваши материалы — в одном месте.',
    steps: ['Откройте сайт AshyqLab в Safari.', 'Нажмите «Поделиться» — квадрат со стрелкой вверх.', 'Выберите «На экран „Домой“».', 'Если есть переключатель «Открыть как веб-приложение», включите его и нажмите «Добавить».'],
    other: ['Откройте меню браузера.', 'Выберите «Установить приложение» или «Добавить на главный экран».'],
    hint: 'После установки нажмите значок AshyqLab на главном экране.', done: 'Понятно', close: 'Закрыть'
  },
  en: {
    title: 'AshyqLab on your phone', sub: 'Open directly from your Home Screen', install: 'Install', menu: 'Install app',
    heading: 'Install AshyqLab', intro: 'The platform opens in its own window. Laboratories, AI and your work, all in one place.',
    steps: ['Open AshyqLab in Safari.', 'Tap Share — the square with an upward arrow.', 'Choose “Add to Home Screen”.', 'If “Open as Web App” is available, enable it and tap “Add”.'],
    other: ['Open your browser menu.', 'Choose “Install app” or “Add to Home Screen”.'],
    hint: 'After installing, tap the AshyqLab icon on your Home Screen.', done: 'Got it', close: 'Close'
  }
};
const isIOS = /iPhone|iPad|iPod/i.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
const standalone = () => window.matchMedia('(display-mode: standalone)').matches || navigator.standalone === true;
const lang = () => {
  let value;
  try { value = localStorage.getItem('vsh-lang'); } catch {}
  return copy[value] ? value : (copy[document.documentElement.lang] ? document.documentElement.lang : 'kk');
};
let promptEvent, card, dialog, returnFocus;

function update() {
  document.documentElement.dataset.appMode = standalone() ? 'standalone' : 'browser';
  const text = copy[lang()];
  document.querySelectorAll('[data-install-app]').forEach(button => {
    button.hidden = standalone();
    button.querySelector('.pwa-menu-label').textContent = text.menu;
  });
  if (!card) return;
  card.hidden = standalone() || !(isIOS || promptEvent);
  card.querySelector('strong').textContent = text.title;
  card.querySelector('span').textContent = text.sub;
  card.querySelector('button').textContent = text.install;
}

function close() { dialog?.close(); }
async function install() {
  if (standalone()) return;
  if (promptEvent && !isIOS) {
    const pending = promptEvent;
    promptEvent = undefined;
    await pending.prompt();
    const {outcome} = await pending.userChoice;
    if (outcome === 'accepted') { if (card) card.hidden = true; return; }
  }
  const text = copy[lang()];
  if (!dialog) {
    dialog = document.createElement('dialog');
    dialog.className = 'pwa-install-dialog';
    dialog.setAttribute('aria-labelledby', 'pwa-install-title');
    dialog.addEventListener('click', event => {
      if (event.target !== dialog) return;
      const rect = dialog.getBoundingClientRect();
      if (event.clientX < rect.left || event.clientX > rect.right || event.clientY < rect.top || event.clientY > rect.bottom) close();
    });
    dialog.addEventListener('close', () => {
      document.documentElement.classList.remove('pwa-modal-open');
      returnFocus?.focus({preventScroll: true});
    });
    document.body.append(dialog);
  }
  dialog.replaceChildren();
  const closeButton = document.createElement('button');
  closeButton.className = 'pwa-close'; closeButton.type = 'button'; closeButton.textContent = '×';
  closeButton.setAttribute('aria-label', text.close); closeButton.addEventListener('click', close);
  const icon = document.createElement('img'); icon.src = '/assets/app/icon-192.png'; icon.alt = ''; icon.className = 'pwa-app-icon';
  const heading = document.createElement('h2'); heading.id = 'pwa-install-title'; heading.textContent = text.heading;
  const intro = document.createElement('p'); intro.textContent = text.intro;
  const steps = document.createElement('ol');
  for (const item of isIOS ? text.steps : text.other) { const li = document.createElement('li'); li.textContent = item; steps.append(li); }
  const hint = document.createElement('p'); hint.className = 'pwa-hint'; hint.textContent = text.hint;
  const done = document.createElement('button'); done.type = 'button'; done.className = 'pwa-done'; done.textContent = text.done; done.addEventListener('click', close);
  dialog.append(closeButton, icon, heading, intro, steps, hint, done);
  returnFocus = document.activeElement;
  document.documentElement.classList.add('pwa-modal-open');
  dialog.showModal();
  closeButton.focus({preventScroll: true});
}

window.addEventListener('beforeinstallprompt', event => { event.preventDefault(); promptEvent = event; update(); });
window.addEventListener('appinstalled', () => { promptEvent = undefined; if (card) card.hidden = true; close(); });
window.matchMedia('(display-mode: standalone)').addEventListener('change', update);
new MutationObserver(update).observe(document.documentElement, {attributes: true, attributeFilter: ['lang']});
window.AshyqInstall = {open: install};
document.querySelectorAll('[data-install-app]').forEach(button => button.addEventListener('click', () => {
  if (button.closest('#mobileDrawer')) window.toggleMobileDrawer?.(false);
  install().catch(() => update());
}));
const hero = document.querySelector('.dashboard-header');
if (hero) {
  card = document.createElement('section'); card.id = 'pwa-install-card'; card.className = 'pwa-install-card'; card.hidden = true;
  card.innerHTML = '<img src="/assets/app/icon-192.png" alt="" width="46" height="46"><div class="pwa-install-copy"><strong></strong><span></span></div><button type="button" aria-haspopup="dialog"></button>';
  card.querySelector('button').addEventListener('click', () => install().catch(() => update()));
  hero.after(card);
}
update();
if ('serviceWorker' in navigator && window.isSecureContext) {
  const register = () => navigator.serviceWorker.register('/sw.js', {scope: '/', updateViaCache: 'none'}).catch(() => {});
  if (document.readyState === 'complete') register();
  else window.addEventListener('load', register, {once: true});
}
