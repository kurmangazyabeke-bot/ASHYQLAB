// Bottom navigation for phones. Editors and single-page tools keep the full
// screen height, so the bar is mounted only on the pages listed here.
const COPY = {
  kk: { nav: 'Төменгі мәзір', home: 'Басты', labs: 'Зертхана', subjects: 'Пәндер', tools: 'Құралдар', account: 'Кабинет' },
  ru: { nav: 'Нижнее меню', home: 'Главная', labs: 'Опыты', subjects: 'Предметы', tools: 'Сервисы', account: 'Кабинет' },
  en: { nav: 'Bottom menu', home: 'Home', labs: 'Labs', subjects: 'Subjects', tools: 'Tools', account: 'Account' }
};
const TABS = [
  ['home', 'index.html', '<path d="m3 11 9-8 9 8v9a1 1 0 0 1-1 1h-5v-6H9v6H4a1 1 0 0 1-1-1z"/>'],
  ['labs', 'laboratories.html', '<path d="M9 3h6M10 3v6l-5.2 9.3A1.8 1.8 0 0 0 6.4 21h11.2a1.8 1.8 0 0 0 1.6-2.7L14 9V3M7.5 15h9"/>'],
  ['subjects', 'subjects.html', '<path d="M12 6C10 4.5 7 4 3 4v14c4 0 7 .5 9 2 2-1.5 5-2 9-2V4c-4 0-7 .5-9 2zm0 0v14"/>'],
  ['tools', 'index.html#aiTools', '<path d="m12 3 1.9 5.1L19 10l-5.1 1.9L12 17l-1.9-5.1L5 10l5.1-1.9zM19 16v5M16.5 18.5h5"/>'],
  ['account', 'account.html', '<circle cx="12" cy="8" r="4"/><path d="M4 21c0-4 3.5-6.5 8-6.5s8 2.5 8 6.5"/>']
];
const ACTIVE = { index: 'home', laboratories: 'labs', subjects: 'subjects', history: 'subjects', 'photo-credits': '', checker: 'tools', account: 'account' };

const page = (location.pathname.split('/').pop() || 'index').replace(/\.html$/, '');

if (Object.hasOwn(ACTIVE, page)) {
  const nav = document.createElement('nav');
  nav.className = 'ashyq-tabbar';
  nav.innerHTML = TABS.map(([key, href, icon]) =>
    `<a href="${href}" data-tab="${key}"${ACTIVE[page] === key ? ' aria-current="page"' : ''}><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${icon}</svg><span></span></a>`).join('');

  const translate = () => {
    let lang = document.documentElement.lang;
    try { lang = localStorage.getItem('vsh-lang') || lang; } catch { /* storage can be blocked */ }
    const copy = COPY[lang] || COPY.kk;
    nav.setAttribute('aria-label', copy.nav);
    nav.querySelectorAll('[data-tab]').forEach(tab => { tab.lastElementChild.textContent = copy[tab.dataset.tab]; });
  };
  translate();
  new MutationObserver(translate).observe(document.documentElement, { attributes: true, attributeFilter: ['lang'] });

  document.body.append(nav);
  document.body.classList.add('has-tabbar');
}
