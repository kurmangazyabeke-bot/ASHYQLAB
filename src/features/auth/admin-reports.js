const labels = {
  registrations: 'Регистрации', signins: 'Пользователи с входом', documents: 'Документы',
  presentations: 'Презентации', games: 'Игры', completed: 'Первые завершения опытов'
};
const actions = {
  profile: 'Изменение профиля', block: 'Блокировка', unblock: 'Разблокировка',
  view_work: 'Просмотр работы', view_record: 'Просмотр записи'
};
const escape = value => String(value ?? '').replace(/[&<>"']/g, char => ({
  '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
})[char]);
const date = day => new Date(day * 86400000).toLocaleDateString('ru-RU', {
  timeZone: 'UTC', day: 'numeric', month: 'short'
});

function backLink(userId) {
  return userId ? '<a class="account-secondary" href="admin.html?user=' + encodeURIComponent(userId) + '">← Профиль пользователя</a>' : '';
}

function showError(target, error) {
  target.innerHTML = '<p class="account-error" role="alert">' + escape(error.message) + '</p>';
}

function renderSeries(chart, days, metric) {
  const max = Math.max(1, ...days.map(day => day[metric]));
  const step = days.length === 30 ? 5 : 1;
  chart.innerHTML = '<div class="admin-chart-caption"><strong>' + labels[metric] + '</strong><small>Максимум за день: '
    + Math.max(...days.map(day => day[metric])) + '</small></div><div class="admin-bars" role="list">'
    + days.map((day, index) => {
      const value = day[metric];
      const hint = date(day.day) + ' · ' + value;
      return '<div role="listitem" title="' + hint + '" aria-label="' + hint + '" class="admin-bar">'
        + '<span style="--bar-height:' + (value / max * 100) + '%"></span><small aria-hidden="true">'
        + (index % step === 0 ? date(day.day) : '') + '</small></div>';
    }).join('') + '</div>';
}

function analyticsResult(target, report) {
  const days = report.days;
  const total = key => days.reduce((count, day) => count + day[key], 0);
  const metrics = [
    ['Регистрации', total('registrations')], ['Пользователи с входом', report.active],
    ['Созданные работы', total('documents') + total('presentations') + total('games')],
    ['Первые завершения опытов', total('completed')]
  ];
  target.innerHTML = '<dl class="admin-metrics">' + metrics.map(([label, value]) =>
    '<div><dt>' + label + '</dt><dd>' + value + '</dd></div>').join('') + '</dl>'
    + '<label class="admin-metric-select">Показатель <select>' + Object.entries(labels).map(([key, label]) =>
      '<option value="' + key + '">' + label + '</option>').join('') + '</select></label>'
    + '<div class="admin-chart"></div>'
    + '<details class="admin-report-table"><summary>Данные по дням</summary><div class="admin-table-scroll">'
    + '<table class="admin-table"><thead><tr><th scope="col">Дата</th>'
    + Object.values(labels).map(label => '<th scope="col">' + label + '</th>').join('')
    + '</tr></thead><tbody>' + days.map(day => '<tr><th scope="row">' + date(day.day) + '</th>'
      + Object.keys(labels).map(key => '<td>' + day[key] + '</td>').join('') + '</tr>').join('')
    + '</tbody></table></div></details>';
  const selector = target.querySelector('select');
  const chart = target.querySelector('.admin-chart');
  selector.addEventListener('change', () => renderSeries(chart, days, selector.value));
  renderSeries(chart, days, selector.value);
}

export function renderAnalytics(root, userId) {
  root.innerHTML = '<div class="account-section-heading"><div><h2>'
    + (userId ? 'Аналитика пользователя' : 'Аналитика платформы') + '</h2></div>' + backLink(userId) + '</div>'
    + '<form class="admin-report-controls"><label>Период<select name="days">'
    + '<option value="7">Последние 7 дней</option><option value="30">Последние 30 дней</option></select></label>'
    + '<label>Предмет работ<input name="subject" maxlength="80" placeholder="Все предметы"></label>'
    + '<label>Класс работ<input name="grade" maxlength="40" placeholder="Все классы"></label>'
    + '<button class="cloud-primary">Применить</button></form>'
    + '<p class="admin-detail-meta">Даты по времени Казахстана. Первые завершения опытов и ежедневные входы учитываются с момента включения аналитики.</p>'
    + '<div class="admin-report-results" aria-live="polite"></div>';
  const form = root.querySelector('form');
  const target = root.querySelector('.admin-report-results');
  let request = 0;
  async function load() {
    const version = ++request;
    const fields = Object.fromEntries(new FormData(form));
    target.textContent = 'Загрузка…';
    try {
      const report = await window.AshyqAuth.api('admin', {...fields, action: 'analytics', userId});
      if (version === request && target.isConnected) analyticsResult(target, report);
    } catch (error) {
      if (version === request && target.isConnected) showError(target, error);
    }
  }
  form.addEventListener('submit', event => { event.preventDefault(); load(); });
  form.querySelector('select').addEventListener('change', load);
  load();
}

export function renderAudit(root, userId) {
  root.innerHTML = '<div class="account-section-heading"><div><h2>Журнал действий'
    + (userId ? ' по аккаунту' : '') + '</h2><p>Действия AYALI с профилями и сохранёнными данными.</p></div>'
    + backLink(userId) + '</div><div class="admin-report-controls"><label>Действие<select id="audit-filter"><option value="">Все действия</option>'
    + Object.entries(actions).map(([key, label]) => '<option value="' + key + '">' + label + '</option>').join('')
    + '</select></label></div><div class="admin-report-results" aria-live="polite"></div>';
  const filter = root.querySelector('select');
  const target = root.querySelector('.admin-report-results');
  let request = 0;
  let entries = [];
  let next = null;
  function show() {
    target.innerHTML = entries.length
      ? '<div class="admin-table-scroll"><table class="admin-table admin-audit-table"><thead><tr><th>Дата и время</th>'
        + '<th>Действие</th><th>Пользователь</th></tr></thead><tbody>' + entries.map(entry => {
          const time = new Date(Number(entry.created_at)).toLocaleString('ru-RU', {timeZone: 'Asia/Qyzylorda', dateStyle: 'medium', timeStyle: 'short'});
          const name = entry.target_name
            ? '<a href="admin.html?user=' + encodeURIComponent(entry.target_id) + '">' + escape(entry.target_name) + '</a>'
            : 'Удалённый аккаунт';
          return '<tr><td>' + time + '</td><td>' + escape(actions[entry.action] || entry.action) + '</td><td>' + name + '</td></tr>';
        }).join('') + '</tbody></table></div>'
      : '<p>Действий по этому фильтру пока нет.</p>';
    if (next) target.insertAdjacentHTML('beforeend', '<button class="account-secondary account-more" type="button" data-audit-more>Показать ещё</button>');
  }
  async function load(before = null) {
    const version = ++request;
    if (!before) target.textContent = 'Загрузка…';
    try {
      const page = await window.AshyqAuth.api('admin', {action: 'audit', filter: filter.value, before, userId});
      if (version !== request || !target.isConnected) return;
      entries = before ? [...entries, ...page.entries] : page.entries;
      next = page.next;
      show();
    } catch (error) {
      if (version === request && target.isConnected) showError(target, error);
    }
  }
  filter.addEventListener('change', () => load());
  target.addEventListener('click', event => {
    const button = event.target.closest('[data-audit-more]');
    if (button && next) {
      button.disabled = true;
      load(next);
    }
  });
  load();
}
