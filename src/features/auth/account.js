import {icon} from '../laboratories/icons.js';
import {createClasses} from './account-classes.js';

const auth = window.AshyqAuth;
const main = document.querySelector('#account-main');
const $ = selector => document.querySelector(selector);
const escape = value => String(value ?? '').replace(/[&<>"']/g, char => ({
  '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
})[char]);

const labels = {
  home: ['Басты', 'Главная', 'Home'],
  subjects: ['Пәндер', 'Предметы', 'Subjects'],
  labs: ['Зертханалар', 'Лаборатории', 'Laboratories'],
  loading: ['Кабинет жүктелуде…', 'Загружаем кабинет…', 'Loading your account…'],
  account: ['Жеке кабинет', 'Личный кабинет', 'My account'],
  library: ['Менің жұмыстарым', 'Мои работы', 'My work'],
  progress: ['Зертхана күнделігі', 'Дневник лабораторий', 'Lab journal'],
  classes: ['Сыныптар', 'Классы', 'Classes'],
  profile: ['Профиль', 'Профиль', 'Profile'],
  document: ['Құжаттар', 'Документы', 'Documents'],
  presentation: ['Презентациялар', 'Презентации', 'Presentations'],
  game: ['Ойындар', 'Игры', 'Games']
};
const types = [
  {id: 'document', icon: 'document', href: 'docs.html', action: ['Жаңа құжат', 'Новый документ', 'New document']},
  {id: 'presentation', icon: 'slides', href: 'presentation.html', action: ['Жаңа презентация', 'Новая презентация', 'New presentation']},
  {id: 'game', icon: 'game', href: 'studio.html', action: ['Жаңа ойын', 'Новая игра', 'New game']}
];
const sections = [['library', 'grid'], ['progress', 'flask'], ['classes', 'book'], ['profile', 'camera']];
const languages = ['kk', 'ru', 'en'];
const savedLanguage = localStorage.getItem('vsh-lang');
let lang = languages.includes(savedLanguage) ? savedLanguage : 'kk';
let ready = false, renderedUser, catalog, loadingCatalog = false;
let filter = 'all', search = '', sort = 'recent', visible = 24;
let avatarUpdate, avatarColor, photoVersion = 0, profileMessage = '';

const t = (...words) => words[languages.indexOf(lang)];
const label = key => t(...labels[key]);
const currentTab = () => {
  const tab = new URL(location.href).searchParams.get('tab');
  return sections.some(section => section[0] === tab) ? tab : 'library';
};
// Browsers often ship without Kazakh month names and print "2027 M01 2", so Kazakh dates are numeric.
const date = value => value ? new Date(value).toLocaleDateString(lang === 'kk' ? 'ru' : lang, lang === 'kk'
  ? {day: '2-digit', month: '2-digit', year: 'numeric'}
  : {day: 'numeric', month: 'short', year: 'numeric'}) : '';

const classes = createClasses({
  auth, t, escape, date, lang: () => lang,
  onSummary: updateClassBadge
});

function updateClassBadge() {
  const badge = $('#account-class-badge');
  if (!badge) return;
  const count = classes.pending();
  badge.hidden = !count;
  badge.textContent = count;
  badge.title = t('Орындалмаған тапсырма: ', 'Невыполненных заданий: ', 'Tasks to do: ') + count;
}

function applyLanguage() {
  document.documentElement.lang = lang;
  $('#account-language').value = lang;
  $('#account-language').setAttribute('aria-label', t('Интерфейс тілі', 'Язык интерфейса', 'Interface language'));
  document.title = 'AshyqLab · ' + label('account');
  $('.account-skip').textContent = t('Мазмұнға өту', 'Перейти к содержимому', 'Skip to content');
  document.querySelectorAll('[data-label]').forEach(node => { node.textContent = label(node.dataset.label); });
}

function works() {
  return [
    ...auth.docs.map(work => ({...work, kind: work.kind || (work.docType === 'presentation' ? 'presentation' : 'document')})),
    ...auth.games.map(work => ({...work, kind: 'game'}))
  ];
}

function newLinks() {
  return types.map(type => '<a href="' + type.href + '">' + icon(type.icon) + '<span>'
    + t(...type.action) + '</span>' + icon('arrow') + '</a>').join('');
}

function renderGuest() {
  const error = auth.sessionError;
  const invited = currentTab() === 'classes' && new URL(location.href).searchParams.has('join');
  main.innerHTML = '<section class="account-welcome"><div class="account-welcome-copy">'
    + '<p class="account-kicker">ASHYQLAB · ' + label('account') + '</p>'
    + '<h1>' + (invited ? t('Сізді сыныпқа шақырды', 'Вас пригласили в класс', 'You are invited to a class')
      : t('Жұмыстарыңыз бір жерде', 'Все ваши работы в одном месте', 'All your work in one place')) + '</h1>'
    + '<p>' + (invited ? t('Сыныпқа қосылу үшін кіріңіз немесе тіркеліңіз.', 'Войдите или зарегистрируйтесь, чтобы вступить в класс.',
      'Sign in or create an account to join the class.') : t('Сақталған құжаттарға, презентацияларға және ойындарға кез келген құрылғыдан оралыңыз.',
      'Открывайте сохранённые документы, презентации и игры с любого устройства.',
      'Open your saved documents, presentations and games from any device.')) + '</p>'
    + (error
      ? '<p class="account-error" role="alert">' + escape(error.message) + '</p><button type="button" class="cloud-primary" data-action="reload">'
        + t('Қайталау', 'Повторить', 'Try again') + '</button>'
      : '<div class="account-buttons"><button class="cloud-primary" type="button" data-action="login">'
        + t('Кіру', 'Войти', 'Sign in') + icon('arrow') + '</button><button class="account-secondary" type="button" data-action="register">'
        + t('Тіркелу', 'Создать аккаунт', 'Create account') + '</button></div>')
    + '</div><div class="account-welcome-art" aria-hidden="true">'
    + types.map(type => '<span class="account-type" data-kind="' + type.id + '">' + icon(type.icon) + '</span>').join('')
    + '</div></section>';
}

function renderShell() {
  if (!ready) return;
  const user = auth.currentUser;
  if (!user) {
    renderedUser = null;
    renderGuest();
    return;
  }
  renderedUser = user.id;
  const tab = currentTab();
  const profileMeta = [user.role, user.school, user.subject].filter(Boolean).map(escape).join(' · ');
  const c = user.credits || {balance: 200, unlimited: Boolean(user.isAdmin), maxFree: 200, monthlyRefill: 100, instagramBonusClaimed: false};
  const igUrl = 'https://www.instagram.com/ashyqlab?srtk=Y3owb205MGZkemNs&utm_source=qr';
  const creditsStrip = '<section class="ashyq-credits-hero" id="account-credits-card" style="margin:0 0 20px;">'
    + '<div class="ashyq-credits-balance-row" style="flex-wrap:wrap;">'
    + '<div><div style="font-size:11px;font-weight:800;text-transform:uppercase;opacity:.7;margin-bottom:4px;">🪙 '
    + t('Менің кредиттерім (токендер)', 'Мои кредиты (токены)', 'My Credits (Tokens)') + '</div>'
    + '<div class="ashyq-credits-big" style="font-size:30px;">' + (c.unlimited ? '∞' : escape(String(c.balance ?? 200)))
    + (c.unlimited ? ' <span style="font-size:14px;opacity:.7;font-weight:700;">' + t('Шексіз (Админ)', 'Безлимит (Админ)', 'Unlimited (Admin)') + '</span>'
      : ' <span style="font-size:14px;opacity:.65;font-weight:700;">/ ' + (c.maxFree || 200) + ' · ' + t('ай сайын +100 (макс. 200)', 'каждый месяц +100 (макс. 200)', '+100 monthly (max 200)') + '</span>')
    + '</div></div>'
    + '<button type="button" class="account-secondary" id="account-open-credits-modal">🪙 ' + t('Тарифтер мен тарих', 'Тарифы и история', 'Pricing & History') + '</button>'
    + '</div>'
    + (!c.unlimited ? '<div class="ashyq-ig-bonus-box" style="margin:12px 0 0;">'
      + '<div style="flex:1;min-width:200px;font-size:12.5px;font-weight:700;">📸 '
      + (c.instagramBonusClaimed
        ? t('Instagram бонусы (+50 кредит) алынды ✓', 'Бонус за Instagram (+50 кредитов) уже начислен ✓', 'Instagram +50 bonus credits claimed ✓')
        : t('50 бонустық кредит алу үшін Instagram сілтемесіне өтіңіз', 'Перейди по ссылке на Instagram, чтобы получить бонусные 50 кредитов', 'Visit our Instagram link to get 50 bonus credits'))
      + '</div><a href="' + igUrl + '" target="_blank" rel="noopener noreferrer" class="ashyq-ig-bonus-cta">'
      + (c.instagramBonusClaimed ? '✓ @ashyqlab' : 'Instagram (+50 🪙) →') + '</a></div>' : '')
    + '</section>';

  main.innerHTML = '<section class="account-hero"><div class="account-hero-person">' + auth.avatarMarkup(user)
    + '<div><p class="account-kicker">' + label('account') + '</p><h1>' + escape(user.name) + '</h1>'
    + '<p class="account-hero-email">' + escape(user.email) + '</p>'
    + (profileMeta ? '<p class="account-hero-meta">' + profileMeta + '</p>' : '')
    + '</div></div><a class="account-hero-link" data-tab="profile" href="?tab=profile">'
    + t('Профильді өңдеу', 'Редактировать профиль', 'Edit profile') + icon('arrow') + '</a></section>'
    + creditsStrip
    + '<div class="account-layout"><aside class="account-sidebar"><nav aria-label="' + label('account') + '">'
    + sections.map(([id, symbol]) => '<a data-tab="' + id + '" href="?tab=' + id + '"'
      + (tab === id ? ' aria-current="page"' : '') + '>' + icon(symbol) + '<span>' + label(id) + '</span>'
      + (id === 'classes' ? '<b class="class-badge" id="account-class-badge" hidden></b>' : '') + '</a>').join('')
    + (user.isAdmin ? '<a href="admin.html">' + icon('chart') + '<span>'
      + t('Басқару панелі', 'Панель администратора', 'Admin dashboard') + '</span></a>' : '')
    + '</nav><div class="account-create"><h2>' + t('Жаңа жұмыс', 'Создать работу', 'Create work') + '</h2>'
    + newLinks() + '</div><button class="account-logout" type="button" data-action="logout">'
    + icon('back') + t('Аккаунттан шығу', 'Выйти из аккаунта', 'Sign out') + '</button></aside>'
    + '<section class="account-content" id="account-panel" aria-labelledby="account-section-title"></section></div>';
  $('#account-open-credits-modal')?.addEventListener('click', () => auth.openCreditsModal());
  updateClassBadge();
  if (tab === 'classes') classes.render($('#account-panel'));
  else if (tab === 'profile') renderProfile();
  else if (tab === 'progress') renderProgress();
  else renderLibrary();
}

function renderLibrary() {
  const panel = $('#account-panel');
  panel.innerHTML = '<div class="account-section-heading"><div><h2 id="account-section-title" tabindex="-1">' + label('library')
    + '</h2><p>' + t('Құжаттар, интерактивті презентациялар және ойындар.',
      'Документы, интерактивные презентации и игры.',
      'Documents, interactive presentations and games.') + '</p></div>'
    + '<button class="account-secondary" type="button" data-action="refresh">' + icon('rotate')
    + t('Жаңарту', 'Обновить', 'Refresh') + '</button></div>'
    + '<div id="account-stats" class="account-stats"></div>'
    + '<div class="account-toolbar"><label class="account-search">' + icon('search') + '<input type="search" id="work-search" value="'
    + escape(search) + '" aria-label="' + t('Жұмыстарды іздеу', 'Поиск по работам', 'Search your work') + '" placeholder="'
    + t('Атау немесе тақырып…', 'Название или тема…', 'Title or topic…') + '"></label>'
    + '<select id="work-sort" aria-label="' + t('Сұрыптау', 'Сортировка', 'Sort') + '">'
    + '<option value="recent">' + t('Алдымен жаңа', 'Сначала новые', 'Newest first') + '</option>'
    + '<option value="old">' + t('Алдымен ескі', 'Сначала старые', 'Oldest first') + '</option>'
    + '<option value="name">' + t('Атауы бойынша', 'По названию', 'By title') + '</option></select></div>'
    + '<div class="account-filters" id="work-filters" aria-label="' + t('Жұмыс түрі', 'Тип работы', 'Work type') + '"></div>'
    + '<div id="work-results" aria-live="polite"></div>';
  $('#work-sort').value = sort;
  $('#work-search').addEventListener('input', event => {
    search = event.target.value;
    visible = 24;
    renderWorkResults();
  });
  $('#work-sort').addEventListener('change', event => {
    sort = event.target.value;
    visible = 24;
    renderWorkResults();
  });
  renderWorkResults();
}

function renderWorkResults() {
  const root = $('#work-results');
  if (!root) return;
  const all = works();
  const words = search.toLocaleLowerCase(lang).trim().split(/\s+/);
  const filtered = all.filter(work => {
    const haystack = [work.title, work.topic, work.subject, work.grade].join(' ').toLocaleLowerCase(lang);
    return (filter === 'all' || work.kind === filter) && words.every(word => haystack.includes(word));
  }).sort((a, b) => {
    if (sort === 'name') return String(a.title).localeCompare(String(b.title), lang);
    const order = String(b.updatedAt || b.createdAt).localeCompare(String(a.updatedAt || a.createdAt));
    return sort === 'old' ? -order : order;
  });
  $('#account-stats').innerHTML = types.map(type => '<button type="button" class="account-stat" data-filter="' + type.id
    + '"><span class="account-type" data-kind="' + type.id + '">' + icon(type.icon)
    + '</span><span><strong>' + all.filter(work => work.kind === type.id).length + '</strong><small>'
    + label(type.id) + '</small></span></button>').join('');
  $('#work-filters').innerHTML = [
    ['all', t('Барлығы', 'Все работы', 'All work')],
    ...types.map(type => [type.id, label(type.id)])
  ].map(([id, title]) => '<button type="button" data-filter="' + id + '" aria-pressed="' + (filter === id) + '">' + title + '</button>').join('');
  const error = auth.libraryError ? '<p class="account-error" role="alert">'
    + t('Кейбір деректер жүктелмеді. Қайта жаңартыңыз.', 'Часть данных не загрузилась. Нажмите «Обновить».',
      'Some data could not load. Try refreshing.') + '</p>' : '';
  if (!filtered.length) {
    const isFiltered = filter !== 'all' || search.trim();
    root.innerHTML = error + '<div class="account-empty"><span class="account-type" data-kind="presentation">' + icon(isFiltered ? 'search' : 'book')
      + '</span><h3>' + (isFiltered ? t('Жұмыс табылмады', 'Работы не найдены', 'No matching work')
        : t('Алғашқы жұмысыңызды жасаңыз', 'Создайте первую работу', 'Create your first work')) + '</h3><p>'
      + (isFiltered ? t('Іздеуді өзгертіңіз немесе сүзгіні алып тастаңыз.', 'Измените запрос или сбросьте фильтр.', 'Change your search or reset the filter.')
        : t('Сақталған материалдар осы жерде көрінеді.', 'Сохранённые материалы появятся здесь.', 'Saved materials will appear here.')) + '</p>'
      + (isFiltered ? '<button class="account-secondary" type="button" data-action="reset">' + t('Сүзгіні тазарту', 'Сбросить фильтр', 'Reset filters') + '</button>'
        : '<div class="account-empty-links">' + newLinks() + '</div>') + '</div>';
    return;
  }
  root.innerHTML = error + '<div class="account-work-grid">' + filtered.slice(0, visible).map(workCard).join('') + '</div>'
    + (filtered.length > visible ? '<button class="account-secondary account-more" type="button" data-action="more">'
      + t('Тағы көрсету', 'Показать ещё', 'Show more') + ' · ' + Math.min(visible, filtered.length) + ' / ' + filtered.length + '</button>' : '');
}

function workCard(work) {
  const type = types.find(item => item.id === work.kind) || types[0];
  const game = work.kind === 'game';
  const id = encodeURIComponent(work.id);
  const href = type.href + (game ? '?gameId=' : '?cloud=') + id;
  const meta = [work.topic !== work.title ? work.topic : '', work.subject, work.grade].filter(Boolean).map(escape).join(' · ');
  return '<article class="account-work-card" data-kind="' + type.id + '"><a class="account-work-cover" href="' + href + '">'
    + '<span class="account-type" data-kind="' + type.id + '">' + icon(type.icon) + '</span><span class="account-cover-label">'
    + label(type.id) + '</span>' + icon('arrow') + '</a><div class="account-work-info"><h3><a href="' + href + '">'
    + escape(work.title) + '</a></h3><p>' + (meta ? meta + ' · ' : '') + date(work.updatedAt || work.createdAt) + '</p></div>'
    + '<div class="account-work-actions"><a data-work-open href="' + href + '">' + t('Ашу', 'Открыть', 'Open') + icon('arrow') + '</a>'
    + (game ? '<a href="' + href + '&amp;auto=1">' + t('Ойнау', 'Играть', 'Play') + '</a>'
      + '<button type="button" data-share="' + escape(work.id) + '" aria-label="' + t('Сілтемені көшіру', 'Скопировать ссылку', 'Copy link')
      + '" title="' + t('Сілтемені көшіру', 'Скопировать ссылку', 'Copy link') + '">↗</button>' : '')
    + '<button type="button" class="account-delete" data-delete="' + escape(work.id) + '" aria-label="'
    + t('Жұмысты жою', 'Удалить работу', 'Delete work') + '" title="' + t('Жұмысты жою', 'Удалить работу', 'Delete work') + '">×</button></div></article>';
}

function renderProgress() {
  const panel = $('#account-panel');
  if (!catalog && !loadingCatalog) {
    loadingCatalog = true;
    import('../laboratories/catalog.js').then(module => { catalog = module; }).catch(() => { catalog = {}; }).finally(() => {
      loadingCatalog = false;
      if (auth.currentUser && currentTab() === 'progress') renderProgress();
    });
  }
  const byId = new Map((catalog?.labs || []).map(lab => [lab.id, lab]));
  const records = auth.records.filter(record => record.key.startsWith('lab:') && record.value);
  const favoriteIds = auth.records.find(record => record.key === 'favorites')?.value;
  const favorites = Array.isArray(favoriteIds) ? favoriteIds : [];
  const completed = records.filter(record => record.value.completed).length;
  const row = (id, note) => {
    const lab = byId.get(id);
    return '<a class="account-lab-row" href="laboratories.html?lab=' + encodeURIComponent(id) + '">'
      + '<span class="account-type" data-kind="document">' + icon('flask') + '</span><span><strong>'
      + escape(lab?.title?.[lang] || id) + '</strong><small>' + escape(note) + '</small></span>' + icon('arrow') + '</a>';
  };
  panel.innerHTML = '<div class="account-section-heading"><div><h2 id="account-section-title" tabindex="-1">' + label('progress')
    + '</h2><p>' + t('Зерттеулеріңіз бен таңдаулыларыңыз.', 'Ваши исследования и избранные опыты.', 'Your investigations and favorites.')
    + '</p></div><a class="account-secondary" href="laboratories.html">' + label('labs') + icon('arrow') + '</a></div>'
    + '<div class="account-lab-summary"><span><strong>' + records.length + '</strong>' + t('Сақталған', 'Сохранено', 'Saved')
    + '</span><span><strong>' + completed + '</strong>' + t('Аяқталған', 'Завершено', 'Completed')
    + '</span><span><strong>' + favorites.length + '</strong>' + t('Таңдаулы', 'В избранном', 'Favorites') + '</span></div>'
    + (records.length ? '<h3>' + t('Соңғы зерттеулер', 'Последние исследования', 'Recent investigations') + '</h3><div class="account-lab-list">'
      + records.map(record => row(record.key.slice(4), record.value.completed
        ? t('Аяқталды', 'Завершено', 'Completed') : t('Сақталды', 'Сохранено', 'Saved'))).join('') + '</div>' : '')
    + (favorites.length ? '<h3>' + t('Таңдаулылар', 'Избранные опыты', 'Favorite experiments') + '</h3><div class="account-lab-list">'
      + favorites.map(id => row(id, t('Таңдаулы', 'В избранном', 'Favorite'))).join('') + '</div>' : '')
    + (!records.length && !favorites.length ? '<div class="account-empty"><h3>'
      + t('Күнделік әзірге бос', 'Дневник пока пуст', 'Your journal is empty') + '</h3><p>'
      + t('Зертхананы ашып, алғашқы тәжірибені бастаңыз.', 'Откройте лабораторию и начните первый опыт.',
        'Open a lab and start your first experiment.') + '</p></div>' : '');
}

function renderProfile() {
  const user = auth.currentUser;
  avatarUpdate = undefined;
  avatarColor = user.avatarColor || 'indigo';
  $('#account-panel').innerHTML = '<div class="account-section-heading"><div><h2 id="account-section-title" tabindex="-1">'
    + label('profile') + '</h2><p>' + t('Атыңыз бен аватарыңызды өзгертіңіз.', 'Измените имя, аватар и сведения о себе.',
      'Edit your name, avatar and details.') + '</p></div></div>'
    + '<form class="account-profile-form" id="account-profile-form"><div class="account-profile-avatar">'
    + '<div id="profile-avatar-preview">' + auth.avatarMarkup(user) + '</div><div><strong>'
    + t('Профиль суреті', 'Фото профиля', 'Profile photo') + '</strong><div class="account-photo-actions">'
    + '<label class="account-secondary account-photo-picker">' + icon('camera') + t('Фото жүктеу', 'Загрузить фото', 'Upload photo')
    + '<input type="file" id="profile-photo" accept="image/jpeg,image/png,image/webp"></label>'
    + '<button class="account-secondary" type="button" data-action="remove-photo" ' + (user.avatar ? '' : 'hidden') + '>'
    + t('Алып тастау', 'Убрать фото', 'Remove photo') + '</button></div>'
    + '<small>' + t('JPEG, PNG немесе WebP · 10 МБ дейін', 'JPEG, PNG или WebP · до 10 МБ', 'JPEG, PNG or WebP · up to 10 MB')
    + '</small></div></div><fieldset class="account-avatar-colors"><legend>'
    + t('Инициалдардың түсі', 'Цвет инициалов', 'Initials color') + '</legend>'
    + [['indigo', t('Күлгін', 'Фиолетовый', 'Indigo')], ['rose', t('Қызғылт', 'Розовый', 'Rose')],
      ['teal', t('Көгілдір', 'Бирюзовый', 'Teal')], ['amber', t('Кәріптас', 'Янтарный', 'Amber')]]
      .map(([id, name]) => '<label title="' + name + '"><input type="radio" name="avatarColor" aria-label="' + name
        + '" value="' + id + '"' + (avatarColor === id ? ' checked' : '') + '><span data-avatar="' + id + '"></span></label>').join('')
    + '</fieldset><div class="account-profile-fields">'
    + field('name', t('Аты-жөні', 'Имя', 'Name'), user.name, 100, ' minlength="2" required autocomplete="name"')
    + field('email', t('Электрондық пошта', 'Электронная почта', 'Email'), user.email, 254, ' readonly')
    + field('school', t('Мектеп немесе ұйым', 'Школа или организация', 'School or organization'), user.school, 160, ' autocomplete="organization"')
    + field('subject', t('Пән', 'Предмет', 'Subject'), user.subject, 80)
    + field('role', t('Рөл', 'Роль', 'Role'), user.role, 40)
    + '</div><p id="account-profile-status" role="status">' + escape(profileMessage) + '</p>'
    + '<button type="submit" class="cloud-primary">' + t('Сақтау', 'Сохранить изменения', 'Save changes') + icon('check')
    + '</button></form><div class="account-import"><div><h3>' + t('Жергілікті нобайлар', 'Черновики в браузере', 'Browser drafts') + '</h3><p>'
    + t('Бұрын сақталған құжаттар мен презентацияны осы аккаунтқа көшіріңіз.',
      'Перенесите старые документы и презентацию из этого браузера в аккаунт.',
      'Import older documents and the presentation stored in this browser.') + '</p></div>'
    + '<button class="account-secondary" type="button" data-action="import">' + t('Импорттау', 'Импортировать', 'Import drafts') + '</button></div>';
  $('#account-profile-form').addEventListener('input', event => {
    if (event.target.name === 'avatarColor') avatarColor = event.target.value;
    if (['avatarColor', 'name'].includes(event.target.name)) updateAvatarPreview();
  });
  $('#profile-photo').addEventListener('change', selectPhoto);
  $('#account-profile-form').addEventListener('submit', saveProfile);
}

function field(name, title, value, max, attributes = '') {
  return '<label>' + title + '<input type="text" name="' + name + '" maxlength="' + max + '" value="' + escape(value) + '"' + attributes + '></label>';
}

function updateAvatarPreview() {
  const user = auth.currentUser;
  $('#profile-avatar-preview').innerHTML = auth.avatarMarkup({
    name: $('#account-profile-form [name="name"]').value || user.name,
    avatarColor,
    avatar: avatarUpdate ?? user.avatar
  });
  $('[data-action="remove-photo"]').hidden = !(avatarUpdate ?? user.avatar);
}

async function selectPhoto(event) {
  const file = event.target.files[0];
  if (!file) return;
  const version = ++photoVersion;
  const form = event.target.form;
  const submit = form.querySelector('[type="submit"]');
  const status = $('#account-profile-status');
  submit.disabled = true;
  status.textContent = '';
  let image;
  try {
    if (!['image/jpeg', 'image/png', 'image/webp'].includes(file.type) || file.size > 10 * 1024 * 1024) throw new Error();
    image = await createImageBitmap(file);
    if (version !== photoVersion || !form.isConnected) return;
    const canvas = document.createElement('canvas');
    canvas.width = canvas.height = 256;
    const size = Math.min(image.width, image.height);
    canvas.getContext('2d').drawImage(image, (image.width - size) / 2, (image.height - size) / 2, size, size, 0, 0, 256, 256);
    avatarUpdate = canvas.toDataURL('image/webp', .84);
    if (!avatarUpdate.startsWith('data:image/webp;')) avatarUpdate = canvas.toDataURL('image/jpeg', .88);
    updateAvatarPreview();
  } catch {
    if (version === photoVersion) status.textContent = t('Суретті ашу мүмкін болмады.', 'Выберите корректное изображение до 10 МБ.', 'Choose a valid image under 10 MB.');
  } finally {
    image?.close();
    if (version === photoVersion) submit.disabled = false;
    event.target.value = '';
  }
}

async function saveProfile(event) {
  event.preventDefault();
  const form = event.target;
  const submit = form.querySelector('[type="submit"]');
  const status = $('#account-profile-status');
  const {name, school, subject, role, avatarColor} = Object.fromEntries(new FormData(form));
  if (name.trim().length < 2) {
    status.textContent = t('Атыңызды енгізіңіз.', 'Введите имя из двух или более символов.', 'Enter a name with at least two characters.');
    return;
  }
  const fields = {name, school, subject, role, avatarColor};
  if (avatarUpdate !== undefined) fields.avatar = avatarUpdate;
  submit.disabled = true;
  status.textContent = t('Сақталуда…', 'Сохраняем…', 'Saving…');
  try {
    await auth.updateProfile(fields);
    if (!form.isConnected) return;
    profileMessage = t('Профиль сақталды.', 'Профиль сохранён.', 'Profile saved.');
    renderShell();
    $('#account-profile-form [type="submit"]')?.focus({preventScroll: true});
    profileMessage = '';
  } catch (error) {
    status.textContent = error.message;
  } finally {
    submit.disabled = false;
  }
}

function confirmDelete(work) {
  const dialog = document.createElement('dialog');
  dialog.className = 'account-confirm';
  dialog.setAttribute('aria-labelledby', 'account-delete-title');
  dialog.innerHTML = '<form method="dialog"><h2 id="account-delete-title">' + t('Жұмысты жою?', 'Удалить работу?', 'Delete this work?')
    + '</h2><p>' + escape(work.title) + '</p><div class="account-buttons"><button class="account-secondary" value="cancel" autofocus>'
    + t('Бас тарту', 'Отмена', 'Cancel') + '</button><button class="account-danger" value="delete">'
    + t('Жою', 'Удалить', 'Delete') + '</button></div></form>';
  document.body.append(dialog);
  return new Promise(resolve => {
    dialog.addEventListener('close', () => {
      const confirmed = dialog.returnValue === 'delete';
      dialog.remove();
      resolve(confirmed);
    }, {once: true});
    dialog.showModal();
  });
}

main.addEventListener('click', async event => {
  const tab = event.target.closest('[data-tab]');
  if (tab && !event.ctrlKey && !event.metaKey && !event.shiftKey && !event.altKey) {
    event.preventDefault();
    if (tab.href !== location.href) history.pushState(null, '', tab.href);
    renderShell();
    $('#account-section-title')?.focus({preventScroll: true});
    return;
  }
  const filterButton = event.target.closest('[data-filter]');
  if (filterButton) {
    filter = filterButton.dataset.filter;
    visible = 24;
    renderWorkResults();
    $('#work-filters [aria-pressed="true"]')?.focus({preventScroll: true});
    return;
  }
  const button = event.target.closest('button');
  if (!button || button.disabled) return;
  const action = button.dataset.action;
  if (action === 'login') auth.openLogin();
  if (action === 'register') auth.openRegister();
  if (action === 'reload') location.reload();
  if (action === 'more') {
    visible += 24;
    renderWorkResults();
  }
  if (action === 'reset') {
    search = '';
    filter = 'all';
    $('#work-search').value = '';
    renderWorkResults();
    $('#work-search').focus();
  }
  if (action === 'remove-photo') {
    photoVersion++;
    avatarUpdate = '';
    $('#account-profile-form [type="submit"]').disabled = false;
    updateAvatarPreview();
    $('#profile-photo').focus();
  }
  if (!['logout', 'refresh', 'import'].includes(action) && !button.dataset.share && !button.dataset.delete) return;
  button.disabled = true;
  try {
    if (action === 'logout') {
      if (await auth.logout()) {
        window.scrollTo(0, 0);
        $('[data-action="login"]')?.focus();
      }
    }
    if (action === 'refresh') await auth.syncWithCloud();
    if (action === 'import') {
      const count = await auth.importDrafts();
      auth.showToast(t('Импортталды: ', 'Импортировано: ', 'Imported: ') + count, 'success');
    }
    if (button.dataset.share) await auth.copyGameLink(button.dataset.share);
    if (button.dataset.delete) {
      const work = works().find(item => item.id === button.dataset.delete);
      if (work && await confirmDelete(work)) {
        if (work.kind === 'game') await auth.deleteGame(work.id);
        else await auth.deleteDocument(work.id);
        auth.showToast(t('Жұмыс жойылды.', 'Работа удалена.', 'Work deleted.'), 'success');
        $('#work-search')?.focus({preventScroll: true});
      }
    }
  } catch (error) {
    auth.showToast(error.message, 'error');
  } finally {
    button.disabled = false;
  }
});

window.addEventListener('ashyq:credits-updated', () => {
  if (ready && auth.currentUser) renderShell();
});

$('#account-language').addEventListener('change', event => {
  lang = event.target.value;
  localStorage.setItem('vsh-lang', lang);
  applyLanguage();
  renderShell();
});
window.addEventListener('popstate', renderShell);
window.addEventListener('ashyq:auth-ready', userEvent => {
  if (userEvent.detail?.id === renderedUser) return;
  renderShell();
  if (ready && userEvent.detail && currentTab() !== 'classes') classes.load();
});
window.addEventListener('ashyq:library-ready', () => {
  if (!ready || !auth.currentUser) return;
  if (currentTab() === 'library') renderWorkResults();
  if (currentTab() === 'progress') renderProgress();
});
applyLanguage();
await auth.ready;
ready = true;
renderShell();
if (auth.currentUser && currentTab() !== 'classes') classes.load();
