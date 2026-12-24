(function () {
  'use strict';

  const STORAGE_HISTORY_KEY = 'ashyq_checker_history_v1';

  const COPY = {
    kk: {
      kicker: 'ASHYQLAB · МҰҒАЛІМГЕ АРНАЛҒАН AI ТЕКСЕРУШІ',
      title: 'AshyqCheck · AI Тексеру',
      subtitle: 'Оқушы дәптерінің фотосын түсіріңіз немесе жүктеңіз — жасанды интеллект есептерді, диктанттарды және тапсырмаларды тексеріп, қателерді көрсетіп, дайын баға мен пікір береді.',
      modeMath: '📐 Математика / Есептер',
      modeDictation: '✍️ Диктант / Мәтін',
      modeGeneral: '📋 Үй жұмысы / Тест',
      step1Badge: '1-қадам · Мұғалім тапсырмасы (міндетті емес)',
      step1Title: 'Тапсырма немесе диктант эталоны',
      step1Desc: 'Алдымен оқушыларға берген тапсырмаңызды (мәтін немесе фото) жүктеп бекітіңіз — сонда бүкіл сыныптың жауаптарын осы бір тапсырма бойынша автоматты тексере аласыз.',
      subjectLabel: 'Пән / Сынып',
      subjectPlaceholder: 'Мысалы: Алгебра 8-сынып немесе Қазақ тілі диктант',
      maxScoreLabel: 'Бағалау шкаласы',
      taskTextLabel: 'Тапсырма шарты немесе диктанттың түпнұсқа мәтіні',
      taskTextPlaceholder: 'Есеп шартын немесе диктант мәтінін жазыңыз (немесе төменде фотосын жүктеңіз)...',
      answerKeyLabel: 'Дұрыс жауап / кілт (қалауыңызша)',
      answerKeyPlaceholder: 'Мысалы: x = 6, F = 20 Н (немесе бос қалдырыңыз — AI өзі есептейді)',
      taskPhotoHint: 'Тапсырма / оқулық бетінің фотосы (2 фотоға дейін)',
      cameraBtn: '📷 Камерамен түсіру',
      uploadBtn: '🖼️ Фото жүктеу',
      lockBtn: '📌 Сыныпқа бекіту',
      lockedBtn: '✓ Тапсырма бекітілді',
      clearTaskBtn: 'Тазарту',
      step2Badge: '2-қадам · Оқушы дәптері',
      step2Title: 'Оқушының жұмысын жүктеу',
      step2Desc: 'Дәптер бетін камерамен түсіріңіз немесе галереядан таңдаңыз (бір жұмысқа 3 бетке дейін). Бірден бірнеше оқушыны кезекке қосып тексеруге болады.',
      studentNameLabel: 'Оқушының аты-жөні (қалауыңызша)',
      studentNamePlaceholder: 'Мысалы: Арман 8А',
      studentPhotoHint: 'Дәптер фотосын осында сүйреп әкеліңіз немесе төмендегі батырманы басыңыз',
      studentTextToggle: 'Немесе оқушы жауабын мәтінмен енгізу',
      studentTextPlaceholder: 'Оқушы жазған шешімді немесе мәтінді осында қойыңыз...',
      checkNowBtn: '✨ AI тексеру',
      addQueueBtn: '➕ Сынып кезегіне қосу',
      queueTitle: 'Тексеру кезегі',
      checkAllBtn: '🚀 Барлығын автоматты тексеру',
      checkingNow: 'AI дәптерді оқып, қадам-қадаммен тексеруде...',
      verdictCorrect: '✅ Толық дұрыс',
      verdictPartial: '⚠️ Жартылай дұрыс (қателер бар)',
      verdictIncorrect: '❌ Қателер анықталды',
      verdictUnreadable: '🔍 Фото анық емес',
      gradeLabel: 'Ұсынылатын баға',
      transcriptTitle: 'Дәптерден оқылған мәтін (OCR)',
      errorsTitle: 'Табылған қателер мен түзетулер',
      noErrorsText: 'Керемет! Ешқандай қате табылмады.',
      strengthsTitle: 'Дұрыс орындалған бөліктер',
      commentTitle: 'Оқушыға арналған дайын пікір',
      copyComment: '📋 Пікірді көшіру',
      copied: 'Көшірілді ✓',
      spellingLbl: 'Орфография',
      punctLbl: 'Пунктуация',
      grammarLbl: 'Грамматика',
      journalTitle: 'Тексерілген жұмыстар журналы',
      exportCsv: '⬇ CSV жүктеу',
      clearJournal: 'Журналды тазарту',
      colStudent: 'Оқушы',
      colMode: 'Түрі',
      colScore: 'Балл',
      colErrors: 'Қателер',
      colGrade: 'Баға',
      colAction: 'Есеп',
      viewBtn: 'Ашу',
      errNeedStudentInput: 'Оқушы дәптерінің фотосын жүктеңіз немесе жауап мәтінін енгізіңіз.',
      studentDefaultPrefix: 'Оқушы #',
      costPerWork: '5 🪙 / жұмыс',
      scale10: '10 балл (БЖБ / ТЖБ)',
      scale5: '5 балл',
      scale20: '20 балл'
    },
    ru: {
      kicker: 'ASHYQLAB · AI-ПРОВЕРКА ТЕТРАДЕЙ ДЛЯ УЧИТЕЛЯ',
      title: 'AshyqCheck · AI Проверка',
      subtitle: 'Сфотографируйте или загрузите тетрадь ученика — искусственный интеллект проверит математические задачи, диктанты и домашние работы, укажет точные ошибки, исправления и даст комментарий.',
      modeMath: '📐 Математика / Задачи',
      modeDictation: '✍️ Диктант / Текст',
      modeGeneral: '📋 Домашняя / Контрольная',
      step1Badge: 'Шаг 1 · Задание учителя (по желанию)',
      step1Title: 'Исходная задача или текст диктанта',
      step1Desc: 'Сначала загрузите задание, которое вы дали классу (текстом или фото) и закрепите его — затем загружайте тетради учеников одну за другой для автоматической проверки.',
      subjectLabel: 'Предмет / Класс',
      subjectPlaceholder: 'Например: Алгебра 8 класс или Русский язык (диктант)',
      maxScoreLabel: 'Шкала оценивания',
      taskTextLabel: 'Условие задачи или эталонный текст диктанта',
      taskTextPlaceholder: 'Вставьте условие задачи или текст диктанта (либо прикрепите фото задания ниже)...',
      answerKeyLabel: 'Ключ / правильный ответ (необязательно)',
      answerKeyPlaceholder: 'Например: x = 6, F = 20 Н (можно оставить пустым — AI решит сам)',
      taskPhotoHint: 'Фото задания / страницы учебника (до 2 фото)',
      cameraBtn: '📷 Снять на камеру',
      uploadBtn: '🖼️ Загрузить фото',
      lockBtn: '📌 Закрепить для класса',
      lockedBtn: '✓ Задание закреплено',
      clearTaskBtn: 'Очистить',
      step2Badge: 'Шаг 2 · Тетрадь ученика',
      step2Title: 'Загрузка работы ученика',
      step2Desc: 'Снимите тетрадь на камеру или выберите фото (до 3 страниц на ученика). Можно проверять по одному или добавить сразу нескольких учеников в очередь.',
      studentNameLabel: 'Имя ученика (необязательно)',
      studentNamePlaceholder: 'Например: Арман 8А',
      studentPhotoHint: 'Перетащите фото тетради сюда или выберите кнопкой ниже',
      studentTextToggle: 'Или ввести ответ ученика текстом',
      studentTextPlaceholder: 'Введите или вставьте текст решения / диктанта ученика...',
      checkNowBtn: '✨ Проверить с AI',
      addQueueBtn: '➕ В очередь класса',
      queueTitle: 'Очередь на проверку',
      checkAllBtn: '🚀 Проверить всех автоматически',
      checkingNow: 'AI распознаёт почерк и проверяет работу пошагово...',
      verdictCorrect: '✅ Выполнено верно',
      verdictPartial: '⚠️ Частично верно (есть ошибки)',
      verdictIncorrect: '❌ Обнаружены ошибки',
      verdictUnreadable: '🔍 Фото плохо читается',
      gradeLabel: 'Рекомендуемая оценка',
      transcriptTitle: 'Распознанный текст из тетради (OCR)',
      errorsTitle: 'Найденные ошибки и исправления',
      noErrorsText: 'Отлично! Ошибок не обнаружено.',
      strengthsTitle: 'Что сделано хорошо',
      commentTitle: 'Готовый комментарий для ученика',
      copyComment: '📋 Копировать комментарий',
      copied: 'Скопировано ✓',
      spellingLbl: 'Орфография',
      punctLbl: 'Пунктуация',
      grammarLbl: 'Грамматика',
      journalTitle: 'Журнал проверенных работ',
      exportCsv: '⬇ Скачать CSV',
      clearJournal: 'Очистить журнал',
      colStudent: 'Ученик',
      colMode: 'Тип',
      colScore: 'Балл',
      colErrors: 'Ошибки',
      colGrade: 'Оценка',
      colAction: 'Отчёт',
      viewBtn: 'Открыть',
      errNeedStudentInput: 'Загрузите фото тетради ученика или введите текст ответа.',
      studentDefaultPrefix: 'Ученик #',
      costPerWork: '5 🪙 / работа',
      scale10: '10 баллов (СОР / СОЧ)',
      scale5: '5 баллов',
      scale20: '20 баллов'
    },
    en: {
      kicker: 'ASHYQLAB · TEACHER AI NOTEBOOK GRADER',
      title: 'AshyqCheck · AI Grader',
      subtitle: 'Snap or upload photos of student notebooks — AI grades math problems, dictations, and homework step-by-step, highlights exact errors and corrections, and drafts teacher feedback.',
      modeMath: '📐 Math / Science Problems',
      modeDictation: '✍️ Dictation / Essay',
      modeGeneral: '📋 Homework / Worksheet',
      step1Badge: 'Step 1 · Teacher Assignment (Optional)',
      step1Title: 'Reference Task or Dictation Text',
      step1Desc: 'Upload the assignment you gave your class first (text or photo) and lock it — then check all students’ notebooks automatically against the exact same task.',
      subjectLabel: 'Subject / Grade',
      subjectPlaceholder: 'e.g. Algebra Grade 8 or English Dictation',
      maxScoreLabel: 'Grading Scale',
      taskTextLabel: 'Problem statement or reference dictation text',
      taskTextPlaceholder: 'Type or paste the problem or dictation text (or attach a photo below)...',
      answerKeyLabel: 'Answer key (optional)',
      answerKeyPlaceholder: 'e.g. x = 6 (or leave blank — AI solves it automatically)',
      taskPhotoHint: 'Photo of task / textbook page (up to 2 photos)',
      cameraBtn: '📷 Take Photo',
      uploadBtn: '🖼️ Upload Photo',
      lockBtn: '📌 Lock for Class',
      lockedBtn: '✓ Task Locked',
      clearTaskBtn: 'Clear',
      step2Badge: 'Step 2 · Student Notebook',
      step2Title: 'Upload Student Work',
      step2Desc: 'Snap notebook pages with your camera or upload images (up to 3 pages per student). Check one by one or add multiple students to the class batch queue.',
      studentNameLabel: 'Student Name (optional)',
      studentNamePlaceholder: 'e.g. Arman 8A',
      studentPhotoHint: 'Drop notebook photos here or use the buttons below',
      studentTextToggle: 'Or type/paste student answer as text',
      studentTextPlaceholder: 'Paste student written answer here...',
      checkNowBtn: '✨ Grade with AI',
      addQueueBtn: '➕ Add to Class Queue',
      queueTitle: 'Batch Grading Queue',
      checkAllBtn: '🚀 Grade All Automatically',
      checkingNow: 'AI is reading handwriting and grading step by step...',
      verdictCorrect: '✅ Completely Correct',
      verdictPartial: '⚠️ Partially Correct',
      verdictIncorrect: '❌ Errors Found',
      verdictUnreadable: '🔍 Photo Unclear',
      gradeLabel: 'Suggested Grade',
      transcriptTitle: 'Transcribed Notebook Text (OCR)',
      errorsTitle: 'Errors & Corrections',
      noErrorsText: 'Great work! No errors found.',
      strengthsTitle: 'Strengths',
      commentTitle: 'Teacher Feedback Comment',
      copyComment: '📋 Copy Comment',
      copied: 'Copied ✓',
      spellingLbl: 'Spelling',
      punctLbl: 'Punctuation',
      grammarLbl: 'Grammar',
      journalTitle: 'Checked Class Journal',
      exportCsv: '⬇ Export CSV',
      clearJournal: 'Clear Journal',
      colStudent: 'Student',
      colMode: 'Mode',
      colScore: 'Score',
      colErrors: 'Errors',
      colGrade: 'Grade',
      colAction: 'Report',
      viewBtn: 'View',
      errNeedStudentInput: 'Please upload a photo of the student notebook or enter their answer text.',
      studentDefaultPrefix: 'Student #',
      costPerWork: '5 🪙 / work',
      scale10: '10 pts',
      scale5: '5 pts',
      scale20: '20 pts'
    }
  };

  function getLang() {
    const raw = (localStorage.getItem('vsh-lang') || document.documentElement.lang || 'kk').toLowerCase();
    if (raw.startsWith('ru')) return 'ru';
    if (raw.startsWith('en')) return 'en';
    return 'kk';
  }

  function t(key) {
    const lang = getLang();
    return (COPY[lang] && COPY[lang][key]) || COPY.kk[key] || key;
  }

  function esc(str) {
    return String(str ?? '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  // Client-side smart image compressor (keeps handwriting super crisp at <=1600px JPEG ~200KB)
  async function compressImageFile(file) {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onerror = () => reject(new Error('Failed to read file'));
      reader.onload = () => {
        const img = new Image();
        img.onerror = () => reject(new Error('Invalid image file'));
        img.onload = () => {
          const MAX_DIM = 1600;
          let { width, height } = img;
          if (width > MAX_DIM || height > MAX_DIM) {
            if (width >= height) {
              height = Math.round((height * MAX_DIM) / width);
              width = MAX_DIM;
            } else {
              width = Math.round((width * MAX_DIM) / height);
              height = MAX_DIM;
            }
          }
          const canvas = document.createElement('canvas');
          canvas.width = width;
          canvas.height = height;
          const ctx = canvas.getContext('2d');
          ctx.fillStyle = '#ffffff';
          ctx.fillRect(0, 0, width, height);
          ctx.drawImage(img, 0, 0, width, height);
          const dataUrl = canvas.toDataURL('image/jpeg', 0.82);
          resolve({
            id: 'img_' + Date.now() + '_' + Math.random().toString(36).slice(2, 7),
            name: file.name || 'photo.jpg',
            mimeType: 'image/jpeg',
            dataUrl
          });
        };
        img.src = reader.result;
      };
      reader.readAsDataURL(file);
    });
  }

  function loadHistory() {
    try {
      const parsed = JSON.parse(localStorage.getItem(STORAGE_HISTORY_KEY) || '[]');
      return Array.isArray(parsed) ? parsed.slice(0, 50) : [];
    } catch {
      return [];
    }
  }

  function saveHistory(list) {
    try {
      localStorage.setItem(STORAGE_HISTORY_KEY, JSON.stringify(list.slice(0, 50)));
    } catch {}
  }

  const state = {
    mode: 'math', // 'math' | 'dictation' | 'general'
    subject: '',
    maxScore: 10,
    taskText: '',
    answerKeyText: '',
    taskImages: [],
    taskLocked: false,

    studentName: '',
    studentText: '',
    showStudentText: false,
    studentImages: [],

    queue: [], // [{ id, studentName, studentText, studentImages, status: 'pending'|'checking'|'done'|'error', errorMsg }]
    checking: false,
    checkingLabel: '',
    history: loadHistory(),
    activeRecordId: null,
    copiedComment: false
  };

  if (state.history.length > 0) state.activeRecordId = state.history[0].id;

  async function handleFilesAdd(files, target) {
    const maxCount = target === 'task' ? 2 : 3;
    const arr = Array.from(files || []).filter(f => f.type.startsWith('image/'));
    if (!arr.length) return;
    const list = target === 'task' ? state.taskImages : state.studentImages;
    for (const file of arr) {
      if (list.length >= maxCount) break;
      try {
        const compressed = await compressImageFile(file);
        list.push(compressed);
      } catch (err) {
        console.warn('Image compress error:', err);
      }
    }
    render();
  }

  async function runSingleCheck({ studentName, studentText, studentImages }) {
    if (!window.AshyqAuth || !await window.AshyqAuth.requireAuth()) return null;
    const response = await fetch('/api/check', {
      method: 'POST',
      credentials: 'same-origin',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        mode: state.mode,
        lang: getLang(),
        maxScore: state.maxScore,
        subject: state.subject,
        taskText: state.taskText,
        answerKeyText: state.answerKeyText,
        taskImages: state.taskImages.map(x => ({ mimeType: x.mimeType, data: x.dataUrl })),
        studentName,
        studentText,
        studentImages: studentImages.map(x => ({ mimeType: x.mimeType, data: x.dataUrl }))
      })
    });
    const data = await response.json().catch(() => ({}));
    if (!response.ok) {
      if (data.code === 'INSUFFICIENT_CREDITS' && window.AshyqAuth?.openCreditsModal) {
        window.AshyqAuth.openCreditsModal();
      }
      const err = new Error(data.error || 'AI тексеру қатесі.');
      err.status = response.status;
      err.code = data.code;
      throw err;
    }
    if (data.credits && window.AshyqAuth?.applyCreditsUpdate) {
      window.AshyqAuth.applyCreditsUpdate(data.credits);
    }
    const record = {
      id: 'chk_' + Date.now() + '_' + Math.random().toString(36).slice(2, 6),
      studentName: studentName || (t('studentDefaultPrefix') + (state.history.length + 1)),
      mode: state.mode,
      subject: state.subject,
      checkedAt: new Date().toISOString(),
      report: data.report
    };
    state.history.unshift(record);
    saveHistory(state.history);
    state.activeRecordId = record.id;
    return record;
  }

  async function checkCurrentStudent() {
    if (state.checking) return;
    if (state.studentImages.length === 0 && !state.studentText.trim()) {
      if (window.AshyqNotify?.alert) window.AshyqNotify.alert(t('errNeedStudentInput'), { tone: 'warning' });
      else alert(t('errNeedStudentInput'));
      return;
    }

    const name = state.studentName.trim() || (t('studentDefaultPrefix') + (state.history.length + 1));
    state.checking = true;
    state.checkingLabel = name;
    render();

    try {
      const rec = await runSingleCheck({
        studentName: name,
        studentText: state.studentText.trim(),
        studentImages: state.studentImages
      });
      if (rec) {
        state.studentName = '';
        state.studentText = '';
        state.studentImages = [];
        setTimeout(() => {
          document.getElementById('chkReportSection')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
        }, 120);
      }
    } catch (err) {
      if (err.code !== 'INSUFFICIENT_CREDITS') {
        if (window.AshyqNotify?.alert) window.AshyqNotify.alert(err.message, { tone: 'error' });
        else alert(err.message);
      }
    } finally {
      state.checking = false;
      state.checkingLabel = '';
      render();
    }
  }

  function addCurrentToQueue() {
    if (state.studentImages.length === 0 && !state.studentText.trim()) {
      if (window.AshyqNotify?.alert) window.AshyqNotify.alert(t('errNeedStudentInput'), { tone: 'warning' });
      else alert(t('errNeedStudentInput'));
      return;
    }
    const idx = state.queue.length + state.history.length + 1;
    state.queue.push({
      id: 'q_' + Date.now() + '_' + Math.random().toString(36).slice(2, 6),
      studentName: state.studentName.trim() || (t('studentDefaultPrefix') + idx),
      studentText: state.studentText.trim(),
      studentImages: [...state.studentImages],
      status: 'pending',
      errorMsg: ''
    });
    state.studentName = '';
    state.studentText = '';
    state.studentImages = [];
    render();
  }

  async function runBatchQueue() {
    if (state.checking || state.queue.length === 0) return;
    if (!window.AshyqAuth || !await window.AshyqAuth.requireAuth()) return;
    state.checking = true;
    render();

    for (const item of state.queue) {
      if (item.status === 'done') continue;
      item.status = 'checking';
      item.errorMsg = '';
      state.checkingLabel = item.studentName;
      render();
      try {
        const rec = await runSingleCheck(item);
        if (rec) {
          item.status = 'done';
          item.recordId = rec.id;
        } else {
          item.status = 'pending';
          break;
        }
      } catch (err) {
        item.status = 'error';
        item.errorMsg = err.message || 'Error';
        if (err.code === 'INSUFFICIENT_CREDITS') break;
      }
    }

    state.queue = state.queue.filter(q => q.status !== 'done');
    state.checking = false;
    state.checkingLabel = '';
    render();
    setTimeout(() => {
      document.getElementById('chkReportSection')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }, 120);
  }

  function exportJournalCsv() {
    if (!state.history.length) return;
    const rows = [
      ['#', t('colStudent'), t('colMode'), t('colScore'), 'Max', '%', t('colGrade'), t('colErrors'), 'Summary', 'Teacher Comment']
    ];
    state.history.forEach((rec, i) => {
      const r = rec.report || {};
      rows.push([
        i + 1,
        rec.studentName,
        rec.mode,
        r.score ?? 0,
        r.maxScore ?? 10,
        r.percentage ?? 0,
        r.suggestedGrade || '',
        (r.errors || []).length,
        r.summary || '',
        r.teacherComment || ''
      ]);
    });
    const csv = '\uFEFF' + rows.map(row => row.map(v => `"${String(v ?? '').replace(/"/g, '""')}"`).join(',')).join('\r\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `ashyqcheck-results-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }

  function renderReportHtml(record) {
    if (!record || !record.report) return '';
    const r = record.report;
    const verdictClass = r.verdict === 'correct' ? 'is-correct' : r.verdict === 'partial' ? 'is-partial' : 'is-incorrect';
    const verdictText = r.verdict === 'correct'
      ? t('verdictCorrect')
      : r.verdict === 'partial'
        ? t('verdictPartial')
        : r.verdict === 'unreadable'
          ? t('verdictUnreadable')
          : t('verdictIncorrect');
    const pillClass = r.verdict === 'correct' ? 'chk-pill--ok' : r.verdict === 'partial' ? 'chk-pill--warn' : 'chk-pill--bad';

    const errorsHtml = (r.errors || []).length > 0
      ? `<div class="chk-errors-list">
          ${r.errors.map(err => `
            <div class="chk-error-card">
              <div style="display:flex;align-items:center;justify-content:space-between;gap:8px;flex-wrap:wrap;">
                <strong style="font-size:13.5px;">${esc(err.location || 'Қате')}</strong>
                <span class="chk-pill chk-pill--bad" style="font-size:11px;padding:2px 8px;">${esc(err.type)}</span>
              </div>
              <div class="chk-diff-row">
                ${err.studentWrote ? `<span class="chk-wrong-chip">${esc(err.studentWrote)}</span>` : ''}
                ${err.studentWrote && err.correction ? '<span>→</span>' : ''}
                ${err.correction ? `<span class="chk-right-chip">${esc(err.correction)}</span>` : ''}
              </div>
              ${err.explanation ? `<div style="font-size:12.5px;color:var(--chk-muted);line-height:1.45;">${esc(err.explanation)}</div>` : ''}
            </div>
          `).join('')}
        </div>`
      : `<div style="padding:14px 16px;border-radius:14px;background:var(--chk-green-bg);color:var(--chk-green);font-weight:800;font-size:13.5px;">✓ ${esc(t('noErrorsText'))}</div>`;

    const dictationBlock = record.mode === 'dictation' && r.dictationStats ? `
      <div class="chk-dictation-stats">
        <div class="chk-dstat"><div class="chk-dstat-val">${r.dictationStats.spellingErrors}</div><div class="chk-dstat-lbl">${esc(t('spellingLbl'))}</div></div>
        <div class="chk-dstat"><div class="chk-dstat-val">${r.dictationStats.punctuationErrors}</div><div class="chk-dstat-lbl">${esc(t('punctLbl'))}</div></div>
        <div class="chk-dstat"><div class="chk-dstat-val">${r.dictationStats.grammarErrors}</div><div class="chk-dstat-lbl">${esc(t('grammarLbl'))}</div></div>
      </div>
    ` : '';

    return `
      <section class="chk-card chk-report-wrap" id="chkReportSection">
        <div class="chk-verdict-banner ${verdictClass}">
          <div>
            <div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap;margin-bottom:6px;">
              <span class="chk-pill ${pillClass}">${esc(verdictText)}</span>
              <span style="font-size:12px;font-weight:800;color:var(--chk-muted);">${esc(t('gradeLabel'))}: <strong style="color:var(--chk-text);font-size:14px;">${esc(r.suggestedGrade)}</strong></span>
            </div>
            <h2 style="margin:0 0 4px;font-size:21px;font-weight:900;">${esc(record.studentName)}</h2>
            ${r.summary ? `<p style="margin:0;font-size:13.5px;color:var(--chk-text);max-width:640px;line-height:1.5;">${esc(r.summary)}</p>` : ''}
          </div>
          <div class="chk-score-box">
            <div class="chk-score-circle">
              <span class="chk-score-num">${esc(r.score)}/${esc(r.maxScore)}</span>
              <span class="chk-score-sub">${esc(r.percentage)}%</span>
            </div>
          </div>
        </div>

        ${dictationBlock}

        ${r.studentTranscript ? `
          <div class="chk-section-title">📝 ${esc(t('transcriptTitle'))}</div>
          <div class="chk-transcript">${esc(r.studentTranscript)}</div>
        ` : ''}

        <div class="chk-section-title">🔎 ${esc(t('errorsTitle'))} (${(r.errors || []).length})</div>
        ${errorsHtml}

        ${(r.strengths || []).length > 0 ? `
          <div class="chk-section-title">🌟 ${esc(t('strengthsTitle'))}</div>
          <ul style="margin:0;padding-left:20px;display:flex;flex-direction:column;gap:5px;font-size:13.5px;color:var(--chk-text);">
            ${r.strengths.map(s => `<li>${esc(s)}</li>`).join('')}
          </ul>
        ` : ''}

        ${r.teacherComment ? `
          <div class="chk-section-title">💬 ${esc(t('commentTitle'))}</div>
          <div class="chk-comment-box">
            <p style="margin:0 0 10px;">${esc(r.teacherComment)}</p>
            <button type="button" class="chk-btn" id="chkCopyCommentBtn">${state.copiedComment ? esc(t('copied')) : esc(t('copyComment'))}</button>
          </div>
        ` : ''}
      </section>
    `;
  }

  function render() {
    const root = document.getElementById('checkerApp');
    if (!root) return;

    const activeRecord = state.history.find(h => h.id === state.activeRecordId) || state.history[0] || null;
    const queueCost = state.queue.length * 5;

    root.innerHTML = `
      <header class="checker-hero">
        <div class="checker-kicker"><span>🧠</span><span>${esc(t('kicker'))}</span></div>
        <h1>${esc(t('title'))}</h1>
        <p>${esc(t('subtitle'))}</p>
        <div class="checker-modes">
          <button type="button" class="checker-mode-btn ${state.mode === 'math' ? 'active' : ''}" data-chk-mode="math">${esc(t('modeMath'))}</button>
          <button type="button" class="checker-mode-btn ${state.mode === 'dictation' ? 'active' : ''}" data-chk-mode="dictation">${esc(t('modeDictation'))}</button>
          <button type="button" class="checker-mode-btn ${state.mode === 'general' ? 'active' : ''}" data-chk-mode="general">${esc(t('modeGeneral'))}</button>
        </div>
      </header>

      <div class="checker-grid">
        <!-- STEP 1: TEACHER REFERENCE ASSIGNMENT -->
        <section class="chk-card">
          <div class="chk-card-head">
            <span class="chk-step-badge"><span class="chk-step-num">1</span>${esc(t('step1Badge'))}</span>
            <button type="button" id="chkLockTaskBtn" class="chk-btn chk-btn--lock ${state.taskLocked ? 'is-locked' : ''}" style="padding:6px 12px;font-size:11.5px;">
              ${state.taskLocked ? esc(t('lockedBtn')) : esc(t('lockBtn'))}
            </button>
          </div>
          <h2 class="chk-card-title">${esc(t('step1Title'))}</h2>
          <p class="chk-card-desc">${esc(t('step1Desc'))}</p>

          <div class="chk-row-2">
            <div class="chk-field">
              <label class="chk-label" for="chkSubjectInput">${esc(t('subjectLabel'))}</label>
              <input id="chkSubjectInput" class="chk-input" value="${esc(state.subject)}" placeholder="${esc(t('subjectPlaceholder'))}" ${state.taskLocked ? 'disabled' : ''}>
            </div>
            <div class="chk-field">
              <label class="chk-label" for="chkMaxScoreSelect">${esc(t('maxScoreLabel'))}</label>
              <select id="chkMaxScoreSelect" class="chk-select" ${state.taskLocked ? 'disabled' : ''}>
                <option value="10" ${state.maxScore === 10 ? 'selected' : ''}>${esc(t('scale10'))}</option>
                <option value="5" ${state.maxScore === 5 ? 'selected' : ''}>${esc(t('scale5'))}</option>
                <option value="20" ${state.maxScore === 20 ? 'selected' : ''}>${esc(t('scale20'))}</option>
                <option value="100" ${state.maxScore === 100 ? 'selected' : ''}>100%</option>
              </select>
            </div>
          </div>

          <div class="chk-field">
            <label class="chk-label" for="chkTaskText">${esc(t('taskTextLabel'))}</label>
            <textarea id="chkTaskText" class="chk-textarea" placeholder="${esc(t('taskTextPlaceholder'))}" ${state.taskLocked ? 'disabled' : ''}>${esc(state.taskText)}</textarea>
          </div>

          <div class="chk-field">
            <label class="chk-label" for="chkAnswerKey">${esc(t('answerKeyLabel'))}</label>
            <input id="chkAnswerKey" class="chk-input" value="${esc(state.answerKeyText)}" placeholder="${esc(t('answerKeyPlaceholder'))}" ${state.taskLocked ? 'disabled' : ''}>
          </div>

          <div class="chk-upload-zone" id="chkTaskDropZone">
            <div style="font-size:12px;font-weight:700;color:var(--chk-muted);">${esc(t('taskPhotoHint'))}</div>
            <div class="chk-upload-actions">
              <label class="chk-btn chk-btn--camera" style="margin:0;">
                ${esc(t('cameraBtn'))}
                <input type="file" accept="image/*" capture="environment" id="chkTaskCamInput" hidden ${state.taskLocked ? 'disabled' : ''}>
              </label>
              <label class="chk-btn" style="margin:0;">
                ${esc(t('uploadBtn'))}
                <input type="file" accept="image/*" multiple id="chkTaskFileInput" hidden ${state.taskLocked ? 'disabled' : ''}>
              </label>
              ${(state.taskText || state.answerKeyText || state.taskImages.length) && !state.taskLocked ? `<button type="button" class="chk-btn" id="chkClearTaskBtn">${esc(t('clearTaskBtn'))}</button>` : ''}
            </div>
            ${state.taskImages.length ? `
              <div class="chk-thumbs">
                ${state.taskImages.map((img, i) => `
                  <div class="chk-thumb">
                    <img src="${img.dataUrl}" alt="">
                    ${!state.taskLocked ? `<button type="button" class="chk-thumb-del" data-del-task-img="${i}">✕</button>` : ''}
                  </div>
                `).join('')}
              </div>
            ` : ''}
          </div>
        </section>

        <!-- STEP 2: STUDENT NOTEBOOK UPLOAD & BATCH QUEUE -->
        <section class="chk-card">
          <div class="chk-card-head">
            <span class="chk-step-badge"><span class="chk-step-num">2</span>${esc(t('step2Badge'))}</span>
            <span class="chk-cost-pill">${esc(t('costPerWork'))}</span>
          </div>
          <h2 class="chk-card-title">${esc(t('step2Title'))}</h2>
          <p class="chk-card-desc">${esc(t('step2Desc'))}</p>

          <div class="chk-field">
            <label class="chk-label" for="chkStudentName">${esc(t('studentNameLabel'))}</label>
            <input id="chkStudentName" class="chk-input" value="${esc(state.studentName)}" placeholder="${esc(t('studentNamePlaceholder'))}">
          </div>

          <div class="chk-upload-zone" id="chkStudentDropZone">
            <div style="font-size:32px;margin-bottom:4px;">📸</div>
            <div style="font-size:12.5px;font-weight:700;color:var(--chk-muted);">${esc(t('studentPhotoHint'))}</div>
            <div class="chk-upload-actions">
              <label class="chk-btn chk-btn--camera" style="margin:0;">
                ${esc(t('cameraBtn'))}
                <input type="file" accept="image/*" capture="environment" id="chkStudentCamInput" hidden>
              </label>
              <label class="chk-btn" style="margin:0;">
                ${esc(t('uploadBtn'))}
                <input type="file" accept="image/*" multiple id="chkStudentFileInput" hidden>
              </label>
            </div>
            ${state.studentImages.length ? `
              <div class="chk-thumbs">
                ${state.studentImages.map((img, i) => `
                  <div class="chk-thumb">
                    <img src="${img.dataUrl}" alt="">
                    <button type="button" class="chk-thumb-del" data-del-student-img="${i}">✕</button>
                  </div>
                `).join('')}
              </div>
            ` : ''}
          </div>

          <div style="margin-bottom:14px;">
            <button type="button" id="chkToggleTextBtn" style="border:none;background:none;color:var(--chk-accent);font-size:12px;font-weight:800;cursor:pointer;padding:0;">
              ${state.showStudentText ? '▾ ' : '▸ '}${esc(t('studentTextToggle'))}
            </button>
            ${state.showStudentText ? `
              <textarea id="chkStudentText" class="chk-textarea" style="margin-top:8px;" placeholder="${esc(t('studentTextPlaceholder'))}">${esc(state.studentText)}</textarea>
            ` : ''}
          </div>

          <div style="display:flex;flex-wrap:wrap;gap:10px;">
            <button type="button" id="chkRunNowBtn" class="chk-btn chk-btn--primary" style="flex:1;" ${state.checking ? 'disabled' : ''}>
              <span>${esc(t('checkNowBtn'))}</span>
              <span class="ashyq-cost-tag">5 🪙</span>
            </button>
            <button type="button" id="chkAddQueueBtn" class="chk-btn chk-btn--emerald" ${state.checking ? 'disabled' : ''}>
              ${esc(t('addQueueBtn'))}
            </button>
          </div>

          ${state.queue.length ? `
            <div style="margin-top:18px;padding-top:16px;border-top:1px dashed var(--chk-border);">
              <div style="display:flex;align-items:center;justify-content:space-between;gap:10px;flex-wrap:wrap;margin-bottom:10px;">
                <strong style="font-size:13px;">📋 ${esc(t('queueTitle'))} (${state.queue.length})</strong>
                <button type="button" id="chkRunQueueBtn" class="chk-btn chk-btn--primary" style="padding:8px 14px;font-size:12px;" ${state.checking ? 'disabled' : ''}>
                  <span>${esc(t('checkAllBtn'))}</span>
                  <span class="ashyq-cost-tag">${queueCost} 🪙</span>
                </button>
              </div>
              <div class="chk-queue-list">
                ${state.queue.map((q, i) => `
                  <div class="chk-queue-item">
                    <div class="chk-queue-left">
                      ${q.studentImages[0] ? `<img class="chk-queue-mini-img" src="${q.studentImages[0].dataUrl}" alt="">` : '<span style="font-size:22px;">📝</span>'}
                      <div style="min-width:0;">
                        <div style="font-weight:800;font-size:13px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;">${esc(q.studentName)}</div>
                        <div style="font-size:11.5px;color:var(--chk-muted);">
                          ${q.status === 'checking' ? '⏳ Тексерілуде...' : q.status === 'error' ? '❌ ' + esc(q.errorMsg) : `${q.studentImages.length} фото`}
                        </div>
                      </div>
                    </div>
                    <button type="button" class="chk-btn" style="padding:5px 9px;font-size:11px;" data-del-queue="${i}" ${state.checking ? 'disabled' : ''}>✕</button>
                  </div>
                `).join('')}
              </div>
            </div>
          ` : ''}
        </section>
      </div>

      ${state.checking ? `
        <section class="chk-card chk-report-wrap">
          <div class="chk-loader">
            <div class="chk-spinner"></div>
            <div style="font-weight:900;font-size:16px;">${esc(state.checkingLabel)}</div>
            <div style="font-size:13px;color:var(--chk-muted);">${esc(t('checkingNow'))}</div>
          </div>
        </section>
      ` : renderReportHtml(activeRecord)}

      ${state.history.length ? `
        <section class="chk-card chk-report-wrap">
          <div class="chk-card-head" style="flex-wrap:wrap;">
            <h2 class="chk-card-title" style="margin:0;">📊 ${esc(t('journalTitle'))} (${state.history.length})</h2>
            <div style="display:flex;gap:8px;flex-wrap:wrap;">
              <button type="button" class="chk-btn" id="chkExportCsvBtn">${esc(t('exportCsv'))}</button>
              <button type="button" class="chk-btn" id="chkClearJournalBtn">${esc(t('clearJournal'))}</button>
            </div>
          </div>
          <div class="chk-table-wrap">
            <table class="chk-table">
              <thead>
                <tr>
                  <th>#</th>
                  <th>${esc(t('colStudent'))}</th>
                  <th>${esc(t('colMode'))}</th>
                  <th>${esc(t('colScore'))}</th>
                  <th>${esc(t('colErrors'))}</th>
                  <th>${esc(t('colGrade'))}</th>
                  <th>${esc(t('colAction'))}</th>
                </tr>
              </thead>
              <tbody>
                ${state.history.map((rec, i) => {
                  const r = rec.report || {};
                  const modeIcon = rec.mode === 'math' ? '📐' : rec.mode === 'dictation' ? '✍️' : '📋';
                  return `
                    <tr class="${rec.id === activeRecord?.id ? 'is-selected' : ''}">
                      <td>${i + 1}</td>
                      <td style="font-weight:800;">${esc(rec.studentName)}</td>
                      <td>${modeIcon}</td>
                      <td style="font-weight:900;color:var(--chk-accent);">${esc(r.score)}/${esc(r.maxScore)} (${esc(r.percentage)}%)</td>
                      <td>${(r.errors || []).length}</td>
                      <td><strong>${esc(r.suggestedGrade)}</strong></td>
                      <td>
                        <button type="button" class="chk-btn" style="padding:5px 10px;font-size:11.5px;" data-open-record="${esc(rec.id)}">${esc(t('viewBtn'))}</button>
                      </td>
                    </tr>
                  `;
                }).join('')}
              </tbody>
            </table>
          </div>
        </section>
      ` : ''}
    `;

    bindEvents(activeRecord);
  }

  function bindEvents(activeRecord) {
    document.querySelectorAll('[data-chk-mode]').forEach(btn => {
      btn.addEventListener('click', () => {
        state.mode = btn.dataset.chkMode;
        render();
      });
    });

    document.getElementById('chkSubjectInput')?.addEventListener('input', e => { state.subject = e.target.value; });
    document.getElementById('chkMaxScoreSelect')?.addEventListener('change', e => { state.maxScore = Number(e.target.value) || 10; });
    document.getElementById('chkTaskText')?.addEventListener('input', e => { state.taskText = e.target.value; });
    document.getElementById('chkAnswerKey')?.addEventListener('input', e => { state.answerKeyText = e.target.value; });
    document.getElementById('chkStudentName')?.addEventListener('input', e => { state.studentName = e.target.value; });
    document.getElementById('chkStudentText')?.addEventListener('input', e => { state.studentText = e.target.value; });

    document.getElementById('chkLockTaskBtn')?.addEventListener('click', () => {
      state.taskLocked = !state.taskLocked;
      render();
    });

    document.getElementById('chkClearTaskBtn')?.addEventListener('click', () => {
      state.taskText = '';
      state.answerKeyText = '';
      state.taskImages = [];
      state.subject = '';
      render();
    });

    document.getElementById('chkToggleTextBtn')?.addEventListener('click', () => {
      state.showStudentText = !state.showStudentText;
      render();
    });

    const wireFile = (id, target) => {
      document.getElementById(id)?.addEventListener('change', e => {
        handleFilesAdd(e.target.files, target);
        e.target.value = '';
      });
    };
    wireFile('chkTaskCamInput', 'task');
    wireFile('chkTaskFileInput', 'task');
    wireFile('chkStudentCamInput', 'student');
    wireFile('chkStudentFileInput', 'student');

    const wireDrop = (id, target) => {
      const zone = document.getElementById(id);
      if (!zone) return;
      zone.addEventListener('dragover', e => { e.preventDefault(); zone.classList.add('is-dragover'); });
      zone.addEventListener('dragleave', () => zone.classList.remove('is-dragover'));
      zone.addEventListener('drop', e => {
        e.preventDefault();
        zone.classList.remove('is-dragover');
        if (target === 'task' && state.taskLocked) return;
        handleFilesAdd(e.dataTransfer?.files, target);
      });
    };
    wireDrop('chkTaskDropZone', 'task');
    wireDrop('chkStudentDropZone', 'student');

    document.querySelectorAll('[data-del-task-img]').forEach(btn => {
      btn.addEventListener('click', () => {
        state.taskImages.splice(Number(btn.dataset.delTaskImg), 1);
        render();
      });
    });

    document.querySelectorAll('[data-del-student-img]').forEach(btn => {
      btn.addEventListener('click', () => {
        state.studentImages.splice(Number(btn.dataset.delStudentImg), 1);
        render();
      });
    });

    document.querySelectorAll('[data-del-queue]').forEach(btn => {
      btn.addEventListener('click', () => {
        state.queue.splice(Number(btn.dataset.delQueue), 1);
        render();
      });
    });

    document.getElementById('chkRunNowBtn')?.addEventListener('click', checkCurrentStudent);
    document.getElementById('chkAddQueueBtn')?.addEventListener('click', addCurrentToQueue);
    document.getElementById('chkRunQueueBtn')?.addEventListener('click', runBatchQueue);
    document.getElementById('chkExportCsvBtn')?.addEventListener('click', exportJournalCsv);

    document.getElementById('chkClearJournalBtn')?.addEventListener('click', async () => {
      const ok = window.AshyqNotify?.confirm
        ? await window.AshyqNotify.confirm(t('clearJournal') + '?', { danger: true })
        : true;
      if (!ok) return;
      state.history = [];
      state.activeRecordId = null;
      saveHistory([]);
      render();
    });

    document.querySelectorAll('[data-open-record]').forEach(btn => {
      btn.addEventListener('click', () => {
        state.activeRecordId = btn.dataset.openRecord;
        render();
        document.getElementById('chkReportSection')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
      });
    });

    document.getElementById('chkCopyCommentBtn')?.addEventListener('click', async () => {
      const txt = activeRecord?.report?.teacherComment || '';
      if (!txt) return;
      try { await navigator.clipboard.writeText(txt); } catch {}
      state.copiedComment = true;
      render();
      setTimeout(() => { state.copiedComment = false; render(); }, 1800);
    });
  }

  new MutationObserver(() => render()).observe(document.documentElement, {
    attributes: true,
    attributeFilter: ['lang']
  });

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', render);
  else render();
})();
