const durations = [[0, 'До ручного открытия'], [30, '30 минут'], [120, '2 часа'], [1440, '24 часа']];
const dateFormat = new Intl.DateTimeFormat('ru-RU', {dateStyle: 'medium', timeStyle: 'short', timeZone: 'Asia/Qyzylorda'});

function sectionForm(section) {
  const form = document.createElement('form');
  form.className = 'admin-maintenance-section';
  form.dataset.section = section.id;
  form.innerHTML = `
    <div class="admin-maintenance-description">
      <h3><a></a></h3>
      <p class="admin-maintenance-state"></p>
    </div>
    <fieldset class="admin-maintenance-actions">
      <select name="minutes"></select>
      <button type="submit"></button>
    </fieldset>`;
  const link = form.querySelector('a');
  link.href = section.url;
  link.textContent = section.label;
  const state = form.querySelector('.admin-maintenance-state');
  state.dataset.closed = section.closed;
  state.textContent = section.closed
    ? section.until ? 'Закрыт до ' + dateFormat.format(section.until) + ' (UTC+5)' : 'Закрыт до ручного открытия'
    : 'Открыт для всех';
  const select = form.elements.minutes;
  select.setAttribute('aria-label', 'Срок закрытия · ' + section.label);
  select.hidden = section.closed;
  for (const [minutes, label] of durations) select.add(new Option(label, minutes));
  const button = form.querySelector('button');
  button.className = section.closed ? 'cloud-primary' : 'account-secondary';
  button.textContent = section.closed ? 'Открыть раздел' : 'Закрыть раздел';
  return form;
}

export async function renderMaintenance(panel, auth) {
  const content = document.createElement('div');
  content.innerHTML = `<div class="account-section-heading"><div>
    <h2>Режим обслуживания</h2>
    <p>Закройте раздел для посетителей на время работ. Администратор сможет пользоваться им и открыть его раньше срока.</p>
  </div></div>
  <div class="admin-maintenance-list"><p role="status">Загрузка разделов…</p></div>
  <p class="account-error" role="alert"></p>`;
  panel.replaceChildren(content);
  const list = content.querySelector('.admin-maintenance-list');
  const errorBox = content.querySelector('.account-error');
  function render(sections) {
    list.replaceChildren(...sections.map(section => {
      const form = sectionForm(section);
      form.addEventListener('submit', async event => {
        event.preventDefault();
        const controls = list.querySelectorAll('fieldset');
        controls.forEach(control => { control.disabled = true; });
        errorBox.textContent = '';
        try {
          const {sections: updated} = await auth.api('admin', {
            action: 'maintenance-save', section: section.id, closed: !section.closed, minutes: Number(form.elements.minutes.value)
          });
          if (!content.isConnected) return;
          render(updated);
          list.querySelector('[data-section="' + section.id + '"] button')?.focus();
          auth.showToast(section.closed ? 'Раздел снова открыт.' : 'Раздел переведён на обслуживание.', 'success');
        } catch (error) {
          errorBox.textContent = error.message;
          controls.forEach(control => { control.disabled = false; });
        }
      });
      return form;
    }));
  }
  try {
    const {sections} = await auth.api('admin', {action: 'maintenance'});
    if (content.isConnected) render(sections);
  } catch (error) {
    list.replaceChildren();
    errorBox.textContent = error.message;
  }
}
