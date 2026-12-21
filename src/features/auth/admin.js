import { renderAnalytics, renderAudit } from './admin-reports.js';
import { renderMaintenance } from './admin-maintenance.js';

const auth = window.AshyqAuth;
const $ = selector => document.querySelector(selector);
const access = $('#admin-access');
const dashboard = $('#admin-dashboard');
const list = $('#admin-list');
const results = $('#admin-list-results');
const detailPanel = $('#admin-detail');
const reportPanel = $('#admin-report');
const preview = $('#admin-preview');
const previewBody = $('#admin-preview-body');
const workTypes = {document: 'Документ', presentation: 'Презентация', game: 'Игра'};
const recordTypes = {favorites: 'Избранное', preferences: 'Настройки', 'history-atlas': 'Исторический атлас'};
const escape = value => String(value ?? '').replace(/[&<>"']/g, char => ({
  '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
})[char]);
const formatTime = value => value
  ? new Date(Number(value)).toLocaleString('ru-RU', {dateStyle: 'medium', timeStyle: 'short'})
  : 'Нет данных';
const workLabel = kind => workTypes[kind] || 'Материал';

let search = '';
let offset = 0;
let viewVersion = 0;
let detail = null;
let catalog = null;
let previewVersion = 0;

function selectedId() {
  return new URL(location.href).searchParams.get('user');
}

function changeView(userId) {
  const url = new URL(location.href);
  if (userId) url.searchParams.set('user', userId);
  else url.searchParams.delete('user');
  history.pushState(null, '', url);
  showView();
}

function statusBadge(blockedAt) {
  return '<span class="admin-status" data-blocked="' + Boolean(blockedAt) + '">'
    + (blockedAt ? 'Заблокирован' : 'Активен') + '</span>';
}

function metrics(pairs) {
  return pairs.map(([label, value]) => '<div><dt>' + escape(label) + '</dt><dd>' + escape(value) + '</dd></div>').join('');
}

function errorBox(error, retry) {
  return '<p class="account-error" role="alert">' + escape(error.message) + '</p>'
    + (retry ? '<button type="button" class="account-secondary" data-retry>Повторить</button>' : '');
}

async function loadTotals() {
  try {
    const {totals} = await auth.api('admin', {action: 'summary'});
    if (!auth.currentUser?.isAdmin) return;
    $('#admin-totals').innerHTML = metrics([
      ['Пользователи', totals.users], ['Вошли за 7 дней', totals.recent],
      ['Сохранённые работы', totals.works], ['Завершённые опыты', totals.completed]
    ]);
  } catch (error) {
    if (auth.currentUser?.isAdmin) $('#admin-totals').innerHTML = '<div>' + errorBox(error, false) + '</div>';
  }
}

async function showView() {
  const version = ++viewVersion;
  const user = auth.currentUser;
  dashboard.hidden = !user?.isAdmin;
  access.hidden = Boolean(user?.isAdmin);
  detail = null;
  if (!user?.isAdmin) {
    if (preview.open) preview.close();
    $('#admin-totals').replaceChildren();
    results.replaceChildren();
    detailPanel.replaceChildren();
    reportPanel.replaceChildren();
    access.innerHTML = '<h1>Панель администратора</h1>'
      + (user
        ? '<p>Этот раздел доступен администратору.</p><a class="account-secondary" href="account.html">В личный кабинет</a>'
        : '<p>Войдите с логином администратора.</p><button class="cloud-primary" type="button" id="admin-sign-in">Войти</button>');
    return;
  }

  const params = new URL(location.href).searchParams;
  const section = params.get('section');
  const isReport = ['analytics', 'audit', 'maintenance'].includes(section);
  const userId = selectedId();
  document.querySelectorAll('.admin-tabs a').forEach(link => {
    if (link.dataset.adminSection === (isReport ? section : 'users')) link.setAttribute('aria-current', 'page');
    else link.removeAttribute('aria-current');
  });
  reportPanel.hidden = !isReport;
  reportPanel.replaceChildren();
  if (isReport) {
    list.hidden = true;
    detailPanel.hidden = true;
    detailPanel.replaceChildren();
    if (section === 'maintenance') renderMaintenance(reportPanel, auth);
    else if (section === 'analytics') renderAnalytics(reportPanel, userId);
    else renderAudit(reportPanel, userId);
    return;
  }
  list.hidden = Boolean(userId);
  detailPanel.hidden = !userId;
  const target = userId ? detailPanel : results;
  target.innerHTML = '<p role="status">Загрузка…</p>';
  try {
    if (userId) {
      const [data, labs] = await Promise.all([
        auth.api('admin', {action: 'detail', userId}),
        catalog || import('../laboratories/catalog.js').catch(() => ({}))
      ]);
      if (version !== viewVersion) return;
      catalog = labs;
      detail = data;
      renderDetail();
    } else {
      const data = await auth.api('admin', {action: 'list', search, offset});
      if (version === viewVersion) renderUsers(data);
    }
  } catch (error) {
    if (version !== viewVersion) return;
    target.innerHTML = (userId ? '<a class="account-secondary" data-user="" href="admin.html">← Пользователи</a>' : '')
      + errorBox(error, true);
  }
}

function renderUsers({users, next}) {
  const rows = users.map(user => {
    const href = 'admin.html?user=' + encodeURIComponent(user.id);
    return '<tr><td><a class="admin-user-link" data-user="' + escape(user.id) + '" href="' + href + '">'
      + auth.avatarMarkup(user) + '<span><strong>' + escape(user.name) + '</strong><small>' + escape(user.email)
      + '</small></span></a></td><td>' + formatTime(user.last_login_at) + '</td><td>' + user.works
      + '</td><td>' + statusBadge(user.blocked_at) + '</td></tr>';
  }).join('');
  results.innerHTML = (rows
    ? '<div class="admin-table-scroll"><table class="admin-table"><thead><tr><th>Пользователь</th>'
      + '<th>Последний вход</th><th>Работы</th><th>Статус</th></tr></thead><tbody>' + rows + '</tbody></table></div>'
    : '<p>Пользователи не найдены.</p>')
    + '<div class="admin-pager">'
    + (offset > 0 ? '<button type="button" class="account-secondary" data-offset="' + Math.max(0, offset - 25) + '">← Назад</button>' : '')
    + (next !== null ? '<button type="button" class="account-secondary" data-offset="' + next + '">Дальше →</button>' : '')
    + '</div>';
}

function recordName(key) {
  if (!key.startsWith('lab:')) return recordTypes[key] || key;
  const id = key.slice(4);
  const lab = catalog?.labs?.find(item => item.id === id);
  return lab?.title?.ru || id;
}

function renderWorks() {
  const root = $('#admin-works');
  root.innerHTML = detail.works.map(work =>
    '<div class="admin-item"><div><strong>' + escape(work.title) + '</strong><small>'
    + workLabel(work.kind) + ' · ' + formatTime(work.updated_at) + '</small></div>'
    + '<button type="button" class="account-secondary" data-work="' + escape(work.id) + '">Просмотр</button></div>'
  ).join('') || '<p>Работ пока нет.</p>';
  if (detail.next !== null) {
    root.insertAdjacentHTML('beforeend', '<button type="button" class="account-secondary account-more" data-more-works>Показать ещё</button>');
  }
}

function profileField(field, label, maxLength) {
  const value = escape(detail.user[field]);
  const required = field === 'name' ? ' required minlength="2"' : '';
  return '<label>' + label + '<input name="' + field + '" value="' + value + '" maxlength="' + maxLength + '"' + required + '></label>';
}

function renderDetail() {
  const {user, counts, records} = detail;
  const workCounts = Object.fromEntries(counts.map(item => [item.kind, item.count]));
  const labs = records.filter(record => record.key.startsWith('lab:'));
  const completed = labs.filter(record => record.completed).length;
  const favorites = records.find(record => record.key === 'favorites')?.favorites || 0;
  const latest = [user.lastLoginAt, ...counts.map(item => item.latest), ...records.map(item => item.updated_at)]
    .reduce((max, value) => Math.max(max, Number(value) || 0), 0);
  const history = records.map(record =>
    '<div class="admin-item"><div><strong>' + escape(recordName(record.key)) + '</strong><small>'
    + (record.completed ? 'Завершено · ' : '') + formatTime(record.updated_at) + '</small></div>'
    + '<button type="button" class="account-secondary" data-record="' + escape(record.key) + '">Данные</button></div>'
  ).join('');
  detailPanel.innerHTML = '<div class="admin-detail-top"><a href="admin.html" class="account-secondary" data-user="">← Пользователи</a>'
    + '<a class="account-secondary" href="admin.html?section=analytics&amp;user=' + encodeURIComponent(user.id)
    + '" data-admin-section="analytics">Аналитика пользователя</a>'
    + '<a class="account-secondary" href="admin.html?section=audit&amp;user=' + encodeURIComponent(user.id)
    + '" data-admin-section="audit">Журнал пользователя</a>'
    + '<button type="button" class="' + (user.blockedAt ? 'account-secondary' : 'account-danger') + '" data-block-account>'
    + (user.blockedAt ? 'Разблокировать' : 'Заблокировать') + '</button></div>'
    + '<div class="admin-person">' + auth.avatarMarkup(user) + '<div><h2>' + escape(user.name) + '</h2><p>' + escape(user.email)
    + '</p>' + statusBadge(user.blockedAt) + '</div></div>'
    + '<p class="admin-detail-meta">Регистрация ' + formatTime(Date.parse(user.createdAt))
    + ' · Последний вход ' + formatTime(user.lastLoginAt) + ' · Последняя активность ' + formatTime(latest) + '</p>'
    + '<dl class="admin-metrics">' + metrics([
      ['Документы', workCounts.document || 0], ['Презентации', workCounts.presentation || 0],
      ['Игры', workCounts.game || 0], ['Завершённые опыты', completed + ' / ' + labs.length]
    ]) + '</dl><details class="admin-profile"><summary>Редактировать профиль</summary><form id="admin-profile-form">'
    + '<div class="account-profile-fields">' + profileField('name', 'Имя', 100) + profileField('school', 'Школа или организация', 160)
    + profileField('subject', 'Предмет', 80) + profileField('role', 'Роль в профиле', 40)
    + '</div><button class="cloud-primary" type="submit">Сохранить профиль</button></form></details>'
    + '<div class="admin-detail-sections"><section><h3>Сохранённые работы</h3><div id="admin-works"></div></section>'
    + '<section><h3>Данные и лаборатории</h3><p class="admin-detail-meta">Опытов в избранном: ' + favorites + '</p>'
    + (history || '<p>Записей пока нет.</p>') + '</section></div>';
  renderWorks();
}

function dataPreview(value) {
  const pre = document.createElement('pre');
  pre.textContent = JSON.stringify(value, null, 2);
  return pre;
}

async function showPreview(workId, key) {
  const userId = detail.user.id;
  const version = ++previewVersion;
  $('#admin-preview-title').textContent = 'Просмотр';
  previewBody.textContent = 'Загрузка…';
  if (!preview.open) preview.showModal();
  try {
    const data = await auth.api('admin', {
      action: workId ? 'work' : 'record', userId, workId, key
    });
    if (!preview.open || version !== previewVersion || !auth.currentUser?.isAdmin) return;
    $('#admin-preview-title').textContent = data.work?.title || recordName(key);
    previewBody.replaceChildren();
    if (data.record) {
      previewBody.append(dataPreview(data.record.value));
      return;
    }
    const {kind, payload} = data.work;
    if (kind === 'document' && payload.html) {
      const frame = document.createElement('iframe');
      frame.setAttribute('sandbox', '');
      frame.title = 'Сохранённый документ';
      frame.srcdoc = '<!doctype html><meta charset="utf-8">'
        + '<meta http-equiv="Content-Security-Policy" content="default-src \'none\'; img-src data:; style-src \'unsafe-inline\'; form-action \'none\'; base-uri \'none\'">'
        + '<style>body{font:15px/1.5 system-ui;padding:18px;overflow-wrap:anywhere}img{max-width:100%}table{max-width:100%}</style>'
        + payload.html;
      previewBody.append(frame);
    } else if (kind === 'presentation') {
      const slides = payload.data?.slides || payload.presentationData?.slides;
      if (Array.isArray(slides)) {
        const items = document.createElement('ol');
        for (const slide of slides) {
          const item = document.createElement('li');
          item.textContent = slide?.title || 'Слайд';
          items.append(item);
        }
        previewBody.append(items);
      }
    } else if (kind === 'game' && Array.isArray(payload.items)) {
      const count = document.createElement('p');
      count.textContent = 'Элементов в игре: ' + payload.items.length;
      previewBody.append(count);
    }
    const source = document.createElement('details');
    const label = document.createElement('summary');
    label.textContent = 'Все сохранённые данные';
    source.append(label, dataPreview(payload));
    previewBody.append(source);
  } catch (error) {
    if (version === previewVersion && preview.open) previewBody.textContent = error.message;
  }
}

$('#admin-search').addEventListener('submit', event => {
  event.preventDefault();
  search = $('#admin-query').value;
  offset = 0;
  showView();
});
$('#admin-sign-out').addEventListener('click', () => auth.logout());
preview.addEventListener('close', () => {
  previewVersion++;
  previewBody.replaceChildren();
});
$('#admin-main').addEventListener('click', async event => {
  const reportLink = event.target.closest('[data-admin-section]');
  if (reportLink && !event.ctrlKey && !event.metaKey && !event.shiftKey && !event.altKey) {
    event.preventDefault();
    history.pushState(null, '', reportLink.href);
    showView();
    return;
  }
  const link = event.target.closest('[data-user]');
  if (link && !event.ctrlKey && !event.metaKey && !event.shiftKey && !event.altKey) {
    event.preventDefault();
    changeView(link.dataset.user);
    return;
  }
  const button = event.target.closest('button');
  if (!button || button.disabled) return;
  if (button.id === 'admin-sign-in') auth.openLogin();
  if (button.hasAttribute('data-retry')) showView();
  if (button.hasAttribute('data-offset')) {
    offset = Number(button.dataset.offset);
    showView();
  }
  if (!detail) return;
  if (button.dataset.work || button.dataset.record) {
    showPreview(button.dataset.work, button.dataset.record);
    return;
  }
  if (button.hasAttribute('data-more-works')) {
    const current = detail;
    button.disabled = true;
    try {
      const data = await auth.api('admin', {action: 'works', userId: current.user.id, offset: current.next});
      if (detail !== current) return;
      current.works.push(...data.works);
      current.next = data.next;
      renderWorks();
    } catch (error) {
      auth.showToast(error.message, 'error');
      button.disabled = false;
    }
  }
  if (button.hasAttribute('data-block-account')) {
    const user = detail.user;
    const blocked = !user.blockedAt;
    if (blocked) {
  const ok = window.AshyqNotify
   ? await window.AshyqNotify.confirm('Заблокировать «' + user.name + '» и завершить активные сессии?', { danger: true })
   : confirm('Заблокировать «' + user.name + '» и завершить активные сессии?');
  if (!ok) return;
 }
    button.disabled = true;
    try {
      await auth.api('admin', {action: 'status', userId: user.id, blocked});
      await showView();
    } catch (error) {
      auth.showToast(error.message, 'error');
      button.disabled = false;
    }
  }
});

detailPanel.addEventListener('submit', async event => {
  if (event.target.id !== 'admin-profile-form' || !detail) return;
  event.preventDefault();
  const submit = event.target.querySelector('[type="submit"]');
  const fields = Object.fromEntries(new FormData(event.target));
  submit.disabled = true;
  try {
    await auth.api('admin', {...fields, action: 'profile', userId: detail.user.id});
    await showView();
    auth.showToast('Профиль сохранён.', 'success');
  } catch (error) {
    auth.showToast(error.message, 'error');
    submit.disabled = false;
  }
});

function refreshAccess() {
  showView();
  if (auth.currentUser?.isAdmin) loadTotals();
}

await auth.ready;
window.addEventListener('ashyq:auth-ready', refreshAccess);
window.addEventListener('popstate', showView);
refreshAccess();
