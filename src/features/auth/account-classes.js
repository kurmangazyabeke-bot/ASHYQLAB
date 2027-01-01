import {icon} from '../laboratories/icons.js';

// "Classes" tab of the account page: a teacher's classes and assignments, and a student's own tasks.
export function createClasses({auth, t, lang, escape, date, onSummary}) {
  let owner = null, data = null, detail = null, labs = null, error = null, found = null;
  let request = 0;
  const open = new Set();
  const panel = () => document.querySelector('[data-classes-panel]');
  const param = name => new URL(location.href).searchParams.get(name) || '';
  const link = (params = {}) => '?' + new URLSearchParams({tab: 'classes', ...params});
  const inviteUrl = code => new URL('account.html' + link({join: code}), location.href).href;
  const message = failure => '<p class="account-error" role="alert">' + escape(failure.message) + '</p>';
  const labTitle = id => labs?.byId.get(id)?.title[lang()] || id;
  const labMeta = id => {
    const lab = labs?.byId.get(id);
    return lab ? labs.subjects[lab.subject].name[lang()] + ' · ' + t(lab.grade + '-сынып', lab.grade + ' класс', 'Grade ' + lab.grade) : '';
  };
  const labHref = id => {
    const lab = labs?.byId.get(id);
    return 'laboratories.html?' + new URLSearchParams(lab ? {subject: lab.subject, grade: lab.grade, lab: id} : {lab: id});
  };

  async function loadLabs() {
    if (labs) return;
    const [catalog, search] = await Promise.all([
      import('../laboratories/catalog.js'), import('../laboratories/search.js')
    ]);
    labs = {all: catalog.labs, subjects: catalog.subjects, search: search.searchLabs, byId: new Map(catalog.labs.map(lab => [lab.id, lab]))};
  }

  function reset() {
    const id = auth.currentUser?.id || null;
    if (id === owner) return;
    owner = id;
    data = detail = error = found = null;
    open.clear();
    request++;
  }

  const pending = () => new Set((data?.learning || []).flatMap(item => item.assignments)
    .filter(item => item.status !== 'done').map(item => item.labId)).size;

  async function load() {
    reset();
    if (!owner) return;
    const version = ++request;
    const classId = param('tab') === 'classes' && param('class');
    const code = param('tab') === 'classes' && param('join');
    error = null;
    try {
      const jobs = [auth.api('classes', {action: 'list'}), loadLabs()];
      if (classId) jobs.push(auth.api('classes', {action: 'detail', classId}));
      const [list, , opened] = await Promise.all(jobs);
      if (version !== request) return;
      data = list;
      if (opened) detail = opened.class;
    } catch (failure) {
      if (version !== request) return;
      error = failure;
    }
    const searched = code && data && found?.code !== code;
    if (searched) await find(code);
    if (version !== request) return;
    onSummary();
    paint();
    // On a phone the invitation starts below the profile and credits cards.
    if (searched) panel()?.querySelector('.class-callout')?.scrollIntoView({block: 'center'});
  }

  async function find(code) {
    const user = owner;
    let next;
    try {
      next = {code, ...(await auth.api('classes', {action: 'find', code})).found};
    } catch (failure) {
      next = {code, error: failure};
    }
    if (owner === user) found = next;
  }

  function render(target) {
    reset();
    target.innerHTML = '<div data-classes-panel></div>';
    paint();
    load();
  }

  function heading(title, text, actions = '') {
    return '<div class="account-section-heading"><div><h2 id="account-section-title" tabindex="-1">' + title + '</h2><p>' + text
      + '</p></div>' + actions + '</div>';
  }

  function paint() {
    const root = panel();
    if (!root) return;
    const focused = root.contains(document.activeElement) && document.activeElement.id;
    const drafts = [...root.querySelectorAll('input[name]')].map(input => [input.id, input.value]);
    const classId = param('class');
    if (classId) root.innerHTML = detail?.id === classId ? (error ? message(error) : '') + detailMarkup() : stateMarkup(backLink());
    else root.innerHTML = data ? (error ? message(error) : '') + overviewMarkup() : stateMarkup('');
    for (const [id, value] of drafts) {
      const input = id && document.getElementById(id);
      if (input) input.value = value;
    }
    if (focused) document.getElementById(focused)?.focus({preventScroll: true});
    root.querySelectorAll('details[data-assignment]').forEach(item => item.addEventListener('toggle', () => {
      if (item.open) open.add(item.dataset.assignment);
      else open.delete(item.dataset.assignment);
    }));
  }

  const backLink = () => '<a class="class-back" data-class-link href="' + link() + '">' + icon('back')
    + t('Барлық сыныптар', 'Все классы', 'All classes') + '</a>';
  const stateMarkup = before => before + heading(t('Сыныптар', 'Классы', 'Classes'), '') + (error
    ? message(error) + '<button type="button" class="account-secondary" data-class-action="reload">' + t('Қайталау', 'Повторить', 'Try again') + '</button>'
    : '<p role="status">' + t('Жүктелуде…', 'Загружаем…', 'Loading…') + '</p>');

  function dueText(item) {
    if (!item.dueAt) return t('Мерзімі жоқ', 'Без срока', 'No deadline');
    return t(date(item.dueAt) + ' дейін', 'до ' + date(item.dueAt), 'due ' + date(item.dueAt));
  }

  function statusBadge(progress, dueAt) {
    const late = dueAt && (progress.completedAt || Date.now()) > dueAt;
    if (progress.status === 'done') {
      const when = progress.completedAt ? ' · ' + date(progress.completedAt) : '';
      const delayed = late && progress.completedAt;
      return '<span class="class-status" data-status="' + (delayed ? 'late' : 'done') + '">✓ ' + (delayed
        ? t('Кешігіп орындады', 'Выполнено с опозданием', 'Completed late')
        : t('Орындалды', 'Выполнено', 'Completed')) + when + '</span>';
    }
    if (progress.status === 'unverified') return '<span class="class-status" data-status="unverified">' + t('Расталмаған', 'Не подтверждено', 'Not confirmed') + '</span>';
    const text = progress.status === 'started' ? t('Басталды', 'Начато', 'Started') : t('Басталмаған', 'Не начато', 'Not started');
    return '<span class="class-status" data-status="' + (late ? 'overdue' : progress.status) + '">' + text
      + (late ? ' · ' + t('мерзімі өтті', 'срок прошёл', 'overdue') : '') + '</span>';
  }

  function overviewMarkup() {
    const assigning = labs?.byId.has(param('assign')) ? param('assign') : '';
    return heading(t('Сыныптар', 'Классы', 'Classes'),
      t('Мұғалім тәжірибені сыныпқа береді, оқушы тапсырмаларын осы жерден көреді.',
        'Учитель задаёт опыты классу, ученик видит здесь свои задания.',
        'Teachers assign experiments to a class, students find their tasks here.'),
      '<button class="account-secondary" type="button" data-class-action="reload">' + icon('rotate') + t('Жаңарту', 'Обновить', 'Refresh') + '</button>')
      + (param('join') ? inviteMarkup() : '')
      + (assigning ? chooseMarkup(assigning) : '')
      + (data.learning.length ? '<h3 class="class-heading">' + t('Менің тапсырмаларым', 'Мои задания', 'My tasks') + '</h3>'
        + data.learning.map(learningMarkup).join('') : '')
      + (data.teaching.length && !assigning ? '<h3 class="class-heading">' + t('Мен сабақ беретін сыныптар', 'Классы, где я учитель', 'Classes I teach') + '</h3>'
        + '<div class="account-lab-list">' + data.teaching.map(item => classRow(item, link({class: item.id}))).join('') + '</div>' : '')
      + '<div class="class-start">'
      + formMarkup('join', t('Мен оқушымын', 'Я ученик', 'I am a student'),
        t('Мұғалім берген кодты енгізіңіз.', 'Введите код, который дал учитель.', 'Enter the code from your teacher.'),
        t('Сынып коды', 'Код класса', 'Class code'), t('Сыныпты табу', 'Найти класс', 'Find class'), 12)
      + formMarkup('create', t('Мен мұғаліммін', 'Я учитель', 'I am a teacher'),
        t('Сынып ашып, кодын оқушыларға беріңіз.', 'Создайте класс и передайте ученикам его код.', 'Create a class and share its code with students.'),
        t('Сынып атауы, мысалы 8 «Б»', 'Название, например 8 «Б»', 'Class name, e.g. 8B'), t('Сынып ашу', 'Создать класс', 'Create class'), 80)
      + '</div>';
  }

  function formMarkup(id, title, text, label, submit, max) {
    return '<form class="class-form" data-class-form="' + id + '"><h3>' + title + '</h3><p>' + text + '</p><label for="class-' + id + '">' + label
      + '</label><input id="class-' + id + '" name="value" type="text" required autocomplete="off" maxlength="' + max + '">'
      + '<button class="cloud-primary" type="submit">' + submit + '</button><p class="account-error" role="alert"></p></form>';
  }

  function classRow(item, href) {
    return '<a class="account-lab-row" data-class-link href="' + href + '"><span class="account-type">' + icon('book') + '</span><span><strong>'
      + escape(item.name) + '</strong><small>' + t('Оқушы: ', 'Учеников: ', 'Students: ') + item.members + ' · '
      + t('Тапсырма: ', 'Заданий: ', 'Assignments: ') + item.assignments + '</small></span>' + icon('arrow') + '</a>';
  }

  function chooseMarkup(labId) {
    return '<section class="class-callout"><h3>' + t('Тәжірибені қай сыныпқа бересіз?', 'Какому классу задать опыт?', 'Which class gets this experiment?')
      + '</h3><p>' + escape(labTitle(labId)) + '</p>' + (data.teaching.length
      ? '<div class="account-lab-list">' + data.teaching.map(item => classRow(item, link({class: item.id, assign: labId}))).join('') + '</div>'
      : '<p>' + t('Алдымен төменде сынып ашыңыз.', 'Сначала создайте класс ниже.', 'Create a class below first.') + '</p>') + '</section>';
  }

  function inviteMarkup() {
    if (found?.code !== param('join')) return '<section class="class-callout"><p role="status">' + t('Сыныпты іздеудеміз…', 'Ищем класс…', 'Looking for the class…') + '</p></section>';
    if (found.error) return '<section class="class-callout">' + message(found.error) + '</section>';
    const about = '<h3>' + escape(found.name) + '</h3><p>' + t('Мұғалім: ', 'Учитель: ', 'Teacher: ') + escape(found.teacher) + '</p>';
    if (found.own) return '<section class="class-callout">' + about + '<p>'
      + t('Бұл сіздің сыныбыңыз. Сілтемені оқушыларға жіберіңіз.', 'Это ваш класс. Отправьте эту ссылку ученикам.', 'This is your class. Send this link to students.') + '</p></section>';
    if (found.joined) return '<section class="class-callout">' + about + '<p>' + t('Сіз бұл сыныптасыз.', 'Вы уже в этом классе.', 'You are already in this class.') + '</p></section>';
    return '<section class="class-callout">' + about + '<p>'
      + t('Мұғалім атыңызды және берілген тәжірибелердің орындалуын көреді.', 'Учитель увидит ваше имя и выполнение заданных опытов.',
        'The teacher will see your name and your progress on assigned experiments.')
      + '</p><button class="cloud-primary" type="button" data-class-action="join">' + t('Сыныпқа қосылу', 'Вступить в класс', 'Join class') + '</button></section>';
  }

  function learningMarkup(item) {
    const tasks = [...item.assignments].sort((a, b) => (a.status === 'done') - (b.status === 'done'));
    return '<section class="class-group"><div class="class-group-heading"><div><h4>' + escape(item.name) + '</h4><small>'
      + t('Мұғалім: ', 'Учитель: ', 'Teacher: ') + escape(item.teacher) + '</small></div>'
      + '<button type="button" class="class-quiet" data-class-action="leave" data-id="' + escape(item.id) + '">' + t('Сыныптан шығу', 'Выйти из класса', 'Leave class') + '</button></div>'
      + (tasks.length ? '<div class="account-lab-list">' + tasks.map(task => '<a class="account-lab-row" href="' + labHref(task.labId) + '">'
        + '<span class="account-type" data-kind="document">' + icon('flask') + '</span><span><strong>' + escape(labTitle(task.labId)) + '</strong><small>'
        + escape(labMeta(task.labId)) + ' · ' + dueText(task) + '</small>' + (task.note ? '<small class="class-note">' + escape(task.note) + '</small>' : '')
        + (task.status === 'unverified' ? '<small>' + t('Тәжірибені ашып, «Аяқтау» түймесін қайта басыңыз.', 'Откройте опыт и завершите его ещё раз.', 'Open the experiment and finish it again.') + '</small>' : '')
        + '</span>' + statusBadge(task, task.dueAt) + '</a>').join('') + '</div>'
        : '<p class="class-muted">' + t('Әзірге тапсырма жоқ.', 'Заданий пока нет.', 'No tasks yet.') + '</p>') + '</section>';
  }

  function detailMarkup() {
    const total = detail.members.length;
    const doneBy = id => detail.assignments.filter(item => item.progress[id]?.status === 'done').length;
    return backLink() + heading(escape(detail.name), t('Оқушы: ', 'Учеников: ', 'Students: ') + total + ' · '
      + t('Тапсырма: ', 'Заданий: ', 'Assignments: ') + detail.assignments.length,
      '<button class="cloud-primary" type="button" data-class-action="assign">' + icon('plus') + t('Тәжірибе беру', 'Задать опыт', 'Assign experiment') + '</button>')
      + '<section class="class-callout class-code"><div><small>' + t('Сынып коды', 'Код класса', 'Class code') + '</small><strong>' + escape(detail.code) + '</strong></div>'
      + '<p>' + t('Оқушы аккаунтқа кіріп, «Сыныптар» бөліміне кодты енгізеді немесе сілтемені ашады.',
        'Ученик входит в свой аккаунт и вводит код в разделе «Классы» или открывает ссылку.',
        'Students sign in and enter the code under “Classes”, or open the link.') + '</p><div class="account-buttons">'
      + '<button class="account-secondary" type="button" data-class-action="copy">' + t('Сілтемені көшіру', 'Скопировать ссылку', 'Copy link') + '</button>'
      + '<button class="class-quiet" type="button" data-class-action="renew-code">' + t('Кодты ауыстыру', 'Сменить код', 'Change code') + '</button></div></section>'
      + '<h3 class="class-heading">' + t('Тапсырмалар', 'Задания', 'Assignments') + '</h3>'
      + (detail.assignments.length ? '<p class="class-muted">' + t('Өлшемдер мен жауаптарды сервер тексереді. «Расталмаған» — тексеру енгізілгенге дейін аяқталған жұмыс.',
        'Измерения и ответы проверяет сервер. «Не подтверждено» означает, что работа завершена до появления этой проверки.',
        'The server checks measurements and answers. “Not confirmed” means the work was finished before this check existed.') + '</p>'
        + detail.assignments.map(item => assignmentMarkup(item, total)).join('')
        : '<p class="class-muted">' + t('Каталогтан тәжірибе таңдап, сыныпқа беріңіз.', 'Выберите опыт из каталога и задайте его классу.', 'Choose an experiment from the catalog and assign it.') + '</p>')
      + '<h3 class="class-heading">' + t('Оқушылар', 'Ученики', 'Students') + '</h3>'
      + (total ? '<ul class="class-students">' + detail.members.map(member => '<li><span>' + escape(member.name) + '</span><small>'
        + t('Орындады: ', 'Выполнено: ', 'Completed: ') + doneBy(member.id) + ' / ' + detail.assignments.length + '</small>'
        + '<button type="button" class="class-quiet" data-class-action="remove-member" data-id="' + escape(member.id) + '" aria-label="'
        + t('Сыныптан шығару: ', 'Убрать из класса: ', 'Remove from class: ') + escape(member.name) + '">' + t('Шығару', 'Убрать', 'Remove') + '</button></li>').join('') + '</ul>'
        : '<p class="class-muted">' + t('Оқушылар әлі қосылған жоқ.', 'Ученики ещё не вступили.', 'No students have joined yet.') + '</p>')
      + '<div class="class-settings"><button type="button" class="class-quiet" data-class-action="rename">' + t('Сынып атауын өзгерту', 'Переименовать класс', 'Rename class')
      + '</button><button type="button" class="class-quiet class-danger" data-class-action="delete">' + t('Сыныпты жою', 'Удалить класс', 'Delete class') + '</button></div>';
  }

  function assignmentMarkup(item, total) {
    const rows = detail.members.map(member => ({member, progress: item.progress[member.id] || {status: 'none', completedAt: null}}));
    const done = rows.filter(row => row.progress.status === 'done').length;
    return '<details class="class-assignment" data-assignment="' + escape(item.id) + '"' + (open.has(item.id) ? ' open' : '') + '><summary><span><strong>'
      + escape(labTitle(item.labId)) + '</strong><small>' + escape(labMeta(item.labId)) + ' · ' + dueText(item) + '</small></span>'
      + '<span class="class-count"><b>' + done + ' / ' + total + '</b><progress max="' + Math.max(total, 1) + '" value="' + done + '" aria-label="'
      + t('Орындағандар', 'Выполнили', 'Completed') + '"></progress></span></summary>'
      + (item.note ? '<p class="class-note">' + escape(item.note) + '</p>' : '')
      + (rows.length ? '<ul class="class-students">' + rows.map(row => '<li><span>' + escape(row.member.name) + '</span>'
        + statusBadge(row.progress, item.dueAt) + '</li>').join('') + '</ul>' : '')
      + '<div class="account-buttons"><a class="account-secondary" href="' + labHref(item.labId) + '">' + t('Тәжірибені ашу', 'Открыть опыт', 'Open experiment') + '</a>'
      + '<button type="button" class="account-secondary" data-class-action="edit" data-id="' + escape(item.id) + '">' + t('Мерзімді өзгерту', 'Изменить срок', 'Edit deadline') + '</button>'
      + '<button type="button" class="class-quiet class-danger" data-class-action="unassign" data-id="' + escape(item.id) + '">' + t('Тапсырманы алып тастау', 'Снять задание', 'Remove assignment') + '</button></div></details>';
  }

  // Dialogs resolve to the submitted form data, or null when cancelled.
  function ask({title, body, submit, danger = false, wide = false, setup}) {
    const dialog = document.createElement('dialog');
    dialog.className = 'account-confirm class-dialog' + (wide ? ' wide' : '');
    dialog.setAttribute('aria-labelledby', 'class-dialog-title');
    dialog.innerHTML = '<form method="dialog"><h2 id="class-dialog-title">' + title + '</h2>' + body + '<div class="account-buttons">'
      + '<button class="account-secondary" type="button" data-cancel' + (danger ? ' autofocus' : '') + '>' + t('Бас тарту', 'Отмена', 'Cancel') + '</button>'
      + '<button class="' + (danger ? 'account-danger' : 'cloud-primary') + '" type="submit" value="ok">' + submit + '</button></div></form>';
    document.body.append(dialog);
    dialog.querySelector('[data-cancel]').addEventListener('click', () => dialog.close(''));
    setup?.(dialog);
    return new Promise(resolve => {
      dialog.addEventListener('close', () => {
        const values = dialog.returnValue === 'ok' ? Object.fromEntries(new FormData(dialog.querySelector('form'))) : null;
        dialog.remove();
        resolve(values);
      }, {once: true});
      dialog.showModal();
    });
  }
  const confirm = (title, text, submit) => ask({title, body: '<p>' + text + '</p>', submit, danger: true});

  const dayInput = value => {
    const day = new Date(value);
    return [day.getFullYear(), String(day.getMonth() + 1).padStart(2, '0'), String(day.getDate()).padStart(2, '0')].join('-');
  };
  // A deadline lasts until the end of the chosen day in the teacher's time zone.
  const dayEnd = value => {
    if (!value) return null;
    const [year, month, day] = value.split('-').map(Number);
    return new Date(year, month - 1, day, 23, 59, 59, 999).getTime();
  };

  async function assign(labId = '', existing = null) {
    const grades = [...new Set(labs.all.map(lab => lab.grade))].sort((a, b) => a - b);
    const subjects = Object.keys(labs.subjects).filter(id => labs.all.some(lab => lab.subject === id));
    const picker = labId ? '<p><strong>' + escape(labTitle(labId)) + '</strong><br><small>' + escape(labMeta(labId)) + '</small></p>'
      : '<div class="class-picker-filters"><input type="search" data-pick="query" aria-label="' + t('Тәжірибені іздеу', 'Поиск опыта', 'Search experiments')
        + '" placeholder="' + t('Тәжірибені іздеу', 'Поиск опыта', 'Search experiments') + '"><select data-pick="subject" aria-label="' + t('Пән', 'Предмет', 'Subject') + '"><option value="">'
        + t('Барлық пәндер', 'Все предметы', 'All subjects') + '</option>' + subjects.map(id => '<option value="' + id + '">' + escape(labs.subjects[id].name[lang()]) + '</option>').join('')
        + '</select><select data-pick="grade" aria-label="' + t('Сынып', 'Класс', 'Grade') + '"><option value="">' + t('Барлық сыныптар', 'Все классы', 'All grades') + '</option>'
        + grades.map(grade => '<option>' + grade + '</option>').join('') + '</select></div><div class="class-picker" role="radiogroup" aria-label="' + t('Тәжірибе', 'Опыт', 'Experiment') + '"></div>';
    const values = await ask({
      title: existing ? t('Тапсырманы өзгерту', 'Изменить задание', 'Edit assignment') : t('Тәжірибе беру', 'Задать опыт', 'Assign experiment'),
      submit: existing ? t('Сақтау', 'Сохранить', 'Save') : t('Сыныпқа беру', 'Задать классу', 'Assign'),
      wide: !labId,
      body: picker + '<label>' + t('Мерзімі (міндетті емес)', 'Выполнить до (необязательно)', 'Due date (optional)') + '<input type="date" name="due" min="' + dayInput(Math.min(Date.now(), existing?.dueAt || Infinity))
        + '" value="' + (existing?.dueAt ? dayInput(existing.dueAt) : '') + '"></label><label>' + t('Оқушыларға түсініктеме (міндетті емес)', 'Комментарий ученикам (необязательно)', 'Note for students (optional)')
        + '<textarea name="note" rows="2" maxlength="500">' + escape(existing?.note || '') + '</textarea></label>',
      setup: dialog => { if (!labId) setupPicker(dialog); }
    });
    if (!values) return false;
    await change({action: 'assign', labId: labId || values.lab, dueAt: dayEnd(values.due), note: values.note});
    return true;
  }

  function setupPicker(dialog) {
    const list = dialog.querySelector('.class-picker');
    const controls = Object.fromEntries([...dialog.querySelectorAll('[data-pick]')].map(control => [control.dataset.pick, control]));
    const assigned = new Set(detail.assignments.map(item => item.labId));
    let chosen = '';
    const fill = () => {
      const items = labs.search(controls.query.value).filter(lab => (!controls.subject.value || lab.subject === controls.subject.value)
        && (!controls.grade.value || lab.grade === Number(controls.grade.value)));
      // A choice hidden by the filters must not be submitted unseen.
      if (!items.some(lab => lab.id === chosen)) chosen = '';
      list.innerHTML = items.map(lab => '<label><input type="radio" name="lab" required value="' + lab.id + '"' + (lab.id === chosen ? ' checked' : '')
        + (assigned.has(lab.id) ? ' disabled' : '') + '><span>' + escape(lab.title[lang()]) + '<small>' + escape(labMeta(lab.id))
        + (assigned.has(lab.id) ? ' · ' + t('берілген', 'уже задан', 'already assigned') : '') + '</small></span></label>').join('')
        || '<p class="class-muted">' + t('Ештеңе табылмады', 'Ничего не найдено', 'Nothing found') + '</p>';
      dialog.querySelector('[type="submit"]').disabled = !items.length;
    };
    for (const control of Object.values(controls)) control.addEventListener('input', fill);
    controls.query.addEventListener('keydown', event => { if (event.key === 'Enter') event.preventDefault(); });
    list.addEventListener('change', event => { chosen = event.target.value; });
    fill();
  }

  async function change(body) {
    const user = owner, classId = detail.id;
    const result = await auth.api('classes', {...body, classId});
    if (owner !== user) return;
    request++;
    if (detail?.id === classId) detail = result.class;
    paint();
  }

  function go(href, replace = false) {
    history[replace ? 'replaceState' : 'pushState'](null, '', href);
    paint();
    load();
    document.querySelector('#account-section-title')?.focus({preventScroll: true});
  }

  async function updateList(body) {
    const user = owner;
    const list = await auth.api('classes', body);
    if (owner !== user) return false;
    request++;
    data = list;
    onSummary();
    return true;
  }

  async function act(button) {
    const {classAction: action, id} = button.dataset;
    if (action === 'reload') return load();
    if (action === 'join') {
      if (!await updateList({action: 'join', code: found.code})) return;
      auth.showToast(t('Сіз сыныпқа қосылдыңыз.', 'Вы вступили в класс.', 'You joined the class.'), 'success');
      found = null;
      return go(link(), true);
    }
    if (action === 'leave') {
      const item = data.learning.find(entry => entry.id === id);
      if (await confirm(t('Сыныптан шығасыз ба?', 'Выйти из класса?', 'Leave this class?'), escape(item.name), t('Шығу', 'Выйти', 'Leave'))
        && await updateList({action: 'leave', classId: id})) paint();
      return;
    }
    if (action === 'copy') {
      await navigator.clipboard.writeText(inviteUrl(detail.code));
      return auth.showToast(t('Сілтеме көшірілді.', 'Ссылка скопирована.', 'Link copied.'), 'success');
    }
    if (action === 'assign') return assign();
    if (action === 'edit') {
      const item = detail.assignments.find(entry => entry.id === id);
      return assign(item.labId, item);
    }
    if (action === 'renew-code') {
      if (await confirm(t('Кодты ауыстырасыз ба?', 'Сменить код?', 'Change the code?'),
        t('Ескі код пен сілтеме жұмыс істемейді. Сыныптағы оқушылар қалады.', 'Старый код и ссылка перестанут работать. Ученики останутся в классе.',
          'The old code and link will stop working. Students stay in the class.'), t('Ауыстыру', 'Сменить', 'Change'))) await change({action});
      return;
    }
    if (action === 'unassign') {
      const item = detail.assignments.find(entry => entry.id === id);
      if (await confirm(t('Тапсырманы алып тастайсыз ба?', 'Снять задание?', 'Remove this assignment?'), escape(labTitle(item.labId)),
        t('Алып тастау', 'Снять', 'Remove'))) await change({action, assignmentId: id});
      return;
    }
    if (action === 'remove-member') {
      const member = detail.members.find(entry => entry.id === id);
      if (await confirm(t('Оқушыны шығарасыз ба?', 'Убрать ученика из класса?', 'Remove this student?'), escape(member.name) + '. '
        + t('Қайта кірмеуі үшін кодты ауыстырыңыз.', 'Чтобы ученик не вступил снова, смените код.', 'Change the code to prevent rejoining.'),
        t('Шығару', 'Убрать', 'Remove'))) await change({action, userId: id});
      return;
    }
    if (action === 'rename') {
      const values = await ask({
        title: t('Сынып атауы', 'Название класса', 'Class name'), submit: t('Сақтау', 'Сохранить', 'Save'),
        body: '<label>' + t('Атауы', 'Название', 'Name') + '<input type="text" name="name" required maxlength="80" value="' + escape(detail.name) + '"></label>'
      });
      if (values) await change({action, name: values.name});
      return;
    }
    if (action === 'delete' && await confirm(t('Сыныпты жоясыз ба?', 'Удалить класс?', 'Delete this class?'), escape(detail.name) + '. '
      + t('Тапсырмалар жойылады, оқушылардың зертхана күнделігі сақталады.', 'Задания удалятся, дневники лабораторий учеников сохранятся.',
        'Assignments will be deleted. Students keep their lab journals.'), t('Жою', 'Удалить', 'Delete'))
      && await updateList({action, classId: detail.id})) {
      detail = null;
      go(link(), true);
    }
  }

  async function submit(form) {
    const value = form.elements.value.value.trim();
    if (!value) return;
    if (form.dataset.classForm === 'join') {
      found = null;
      form.reset();
      return go(link({join: value.toUpperCase().replace(/[^A-Z0-9]/g, '')}));
    }
    const user = owner, labId = param('assign');
    const created = (await auth.api('classes', {action: 'create', name: value})).class;
    if (owner !== user) return;
    detail = created;
    form.reset();
    go(link({class: created.id, ...(labId ? {assign: labId} : {})}));
    if (labId) await openRequested();
  }

  // Arriving from a lab page with ?assign=… opens the dialog once for the chosen class.
  async function openRequested() {
    const labId = param('assign'), classId = param('class');
    if (!labId || !classId) return;
    history.replaceState(null, '', link({class: classId}));
    await loadLabs();
    if (detail?.id !== classId) {
      const user = owner, opened = (await auth.api('classes', {action: 'detail', classId})).class;
      if (owner !== user || param('class') !== classId) return;
      detail = opened;
      paint();
    }
    if (labs.byId.has(labId)) await assign(labId, detail.assignments.find(item => item.labId === labId) || null);
  }

  const main = document.querySelector('#account-main');
  main.addEventListener('click', async event => {
    const anchor = event.target.closest('a[data-class-link]');
    const button = event.target.closest('button[data-class-action]');
    if (anchor && !event.ctrlKey && !event.metaKey && !event.shiftKey && !event.altKey) {
      event.preventDefault();
      go(anchor.href);
      try { await openRequested(); } catch (failure) { auth.showToast(failure.message, 'error'); }
      return;
    }
    if (!button || button.disabled) return;
    button.disabled = true;
    try {
      await act(button);
    } catch (failure) {
      auth.showToast(failure.message, 'error');
    } finally {
      button.disabled = false;
    }
  });
  main.addEventListener('submit', async event => {
    const form = event.target.closest('[data-class-form]');
    if (!form) return;
    event.preventDefault();
    const button = form.querySelector('[type="submit"]');
    button.disabled = true;
    try {
      await submit(form);
    } catch (failure) {
      form.querySelector('.account-error').textContent = failure.message;
    } finally {
      button.disabled = false;
    }
  });
  // Coming back from a finished lab with the browser's Back button restores a stale page.
  window.addEventListener('pageshow', event => { if (event.persisted) load(); });

  return {render, load, pending};
}
