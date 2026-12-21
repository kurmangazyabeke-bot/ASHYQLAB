const VALID_TEMPLATES = new Set([
  'quiz', 'truefalse', 'match', 'flashcards', 'odd',
  'balloon', 'spacerace', 'blitz', 'falling', 'wheel', 'box',
  'buckets', 'ladder', 'minefield', 'timeline', 'memory',
  'wordsearch', 'cloze', 'anagram', 'sentence',
  'reaction', 'scale', 'equation'
]);

const cleanText = (v, max = 160) => String(v ?? '').replace(/\s+/g, ' ').trim().slice(0, max);

export function isValidLiveTemplate(template) {
  return VALID_TEMPLATES.has(String(template || '').trim().toLowerCase());
}

/**
 * Extracts canonical question/task metadata for ANY of the 23 Studio game engines
 * so the Host Analytics Matrix has clear labeled columns Q1..QN.
 */
export function extractLiveItemsMeta(template, rawItems) {
  const tpl = String(template || 'quiz').trim().toLowerCase();
  const items = Array.isArray(rawItems) ? rawItems : [];
  const meta = [];

  if (tpl === 'buckets') {
    const first = items[0] || {};
    const bucketA = cleanText(first.bucketA || 'A', 40);
    const bucketB = cleanText(first.bucketB || 'B', 40);
    const elements = Array.isArray(first.elements) ? first.elements : [];
    elements.forEach((el, idx) => {
      meta.push({
        index: idx,
        label: cleanText(el?.text || `Элемент #${idx + 1}`),
        answer: el?.b === 'A' ? bucketA : bucketB
      });
    });
    return meta;
  }

  if (tpl === 'wordsearch') {
    const first = items[0] || {};
    const words = Array.isArray(first.words) ? first.words : [];
    words.forEach((w, idx) => {
      meta.push({
        index: idx,
        label: cleanText(`${first.hint ? first.hint + ' · ' : ''}Сөз #${idx + 1}`),
        answer: cleanText(w, 60)
      });
    });
    return meta;
  }

  if (tpl === 'cloze') {
    const first = items[0] || {};
    const text = String(first.text || '');
    const matches = [...text.matchAll(/\[([^\]]+)\]/g)];
    if (matches.length > 0) {
      matches.forEach((m, idx) => {
        meta.push({
          index: idx,
          label: `Бос орын #${idx + 1}`,
          answer: cleanText(m[1], 80)
        });
      });
      return meta;
    }
    return [{ index: 0, label: cleanText(text || 'Мәтінді толтыру'), answer: '' }];
  }

  if (tpl === 'ladder') {
    const first = items[0] || {};
    const steps = Array.isArray(first.steps) ? first.steps : [];
    return [{
      index: 0,
      label: cleanText(first.title || 'Реттілік бойынша орналастыру'),
      answer: cleanText(steps.join(' → '), 160)
    }];
  }

  if (tpl === 'timeline') {
    const sorted = [...items].sort((a, b) => (parseInt(a?.year, 10) || 0) - (parseInt(b?.year, 10) || 0));
    return [{
      index: 0,
      label: 'Хронологиялық рет',
      answer: cleanText(sorted.map(x => `${x?.year || ''}: ${x?.title || ''}`).join(' → '), 160)
    }];
  }

  if (tpl === 'wheel') {
    const spins = Math.min(5, Math.max(1, items.length));
    for (let i = 0; i < spins; i++) {
      meta.push({
        index: i,
        label: `Айналдыру #${i + 1}`,
        answer: cleanText(items[i]?.text || 'Бонус', 80)
      });
    }
    return meta;
  }

  items.forEach((item, idx) => {
    if (!item || typeof item !== 'object') {
      meta.push({ index: idx, label: `Тапсырма #${idx + 1}`, answer: '' });
      return;
    }
    if (tpl === 'quiz' || tpl === 'blitz') {
      const ans = Array.isArray(item.ans) ? item.ans[Number(item.correct) || 0] : '';
      meta.push({ index: idx, label: cleanText(item.q || `Сұрақ #${idx + 1}`), answer: cleanText(ans, 100) });
    } else if (tpl === 'truefalse') {
      meta.push({ index: idx, label: cleanText(item.statement || `Тұжырым #${idx + 1}`), answer: item.isTrue ? 'Шындық' : 'Жалған' });
    } else if (tpl === 'match') {
      meta.push({ index: idx, label: cleanText(item.term || `Жұп #${idx + 1}`), answer: cleanText(item.def, 100) });
    } else if (tpl === 'flashcards') {
      meta.push({ index: idx, label: cleanText(item.front || `Карта #${idx + 1}`), answer: cleanText(item.back, 100) });
    } else if (tpl === 'odd') {
      const oddWord = Array.isArray(item.items) ? item.items[Number(item.oddIdx) || 0] : '';
      meta.push({ index: idx, label: cleanText(item.cat || `Санат #${idx + 1}`), answer: cleanText(oddWord, 80) });
    } else if (tpl === 'balloon' || tpl === 'falling') {
      meta.push({ index: idx, label: cleanText(item.q || `Тапсырма #${idx + 1}`), answer: cleanText(item.target || item.correct, 80) });
    } else if (tpl === 'spacerace') {
      meta.push({ index: idx, label: cleanText(item.q || `Сұрақ #${idx + 1}`), answer: cleanText(item.correct, 80) });
    } else if (tpl === 'box') {
      meta.push({ index: idx, label: `Қорап #${idx + 1}`, answer: cleanText(item.text, 80) });
    } else if (tpl === 'minefield') {
      meta.push({ index: idx, label: cleanText(item.text || `Қадам #${idx + 1}`), answer: item.safe ? 'Қауіпсіз' : 'Қате / Мина' });
    } else if (tpl === 'memory') {
      meta.push({ index: idx, label: cleanText(`${item.pair || ''} ↔ ${item.pair2 || ''}`), answer: cleanText(item.pair2, 80) });
    } else if (tpl === 'anagram') {
      meta.push({ index: idx, label: cleanText(item.clue || `Анаграмма #${idx + 1}`), answer: cleanText(item.word, 80) });
    } else if (tpl === 'sentence') {
      meta.push({ index: idx, label: `Сөйлем #${idx + 1}`, answer: cleanText(item.phrase, 120) });
    } else if (tpl === 'reaction') {
      meta.push({ index: idx, label: cleanText(item.target || `Реакция #${idx + 1}`), answer: cleanText(item.formula, 100) });
    } else if (tpl === 'scale') {
      meta.push({ index: idx, label: cleanText(item.eq || `Теңдеу #${idx + 1}`), answer: `x = ${item.targetX ?? ''}` });
    } else if (tpl === 'equation') {
      meta.push({ index: idx, label: cleanText(`${item.formula ? item.formula + ' · ' : ''}${item.q || `Есеп #${idx + 1}`}`), answer: cleanText(item.correct, 80) });
    } else {
      meta.push({ index: idx, label: cleanText(item.q || item.text || item.title || `Тапсырма #${idx + 1}`), answer: '' });
    }
  });

  return meta.slice(0, 80);
}
