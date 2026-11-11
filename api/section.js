import { readFile } from 'node:fs/promises';
import { currentUser, isAdminUser } from '../server/security.js';
import { closedSection } from '../server/maintenance.js';
import { sections, sectionForPage } from '../server/sections.js';

const notices = {
 ru: ['Раздел временно закрыт', 'Команда AshyqLab обновляет этот раздел. Загляните сюда позже.', 'Вернуться на главную', 'Проверить доступ', 'Планируем открыть'],
 kk: ['Бөлім уақытша жабық', 'AshyqLab командасы бұл бөлімді жаңартып жатыр. Кейінірек кіріп көріңіз.', 'Басты бетке оралу', 'Қолжетімділікті тексеру', 'Жоспарланған ашылу уақыты'],
 en: ['This section is temporarily closed', 'The AshyqLab team is updating this section. Please check back later.', 'Back to the homepage', 'Check availability', 'Scheduled reopening']
};

function notice(req, page, section, until) {
 const locale = req.headers['accept-language']?.split(',')[0]?.slice(0, 2);
 const lang = Object.hasOwn(notices, locale) ? locale : 'kk';
 const [title, message, home, retry, reopening] = notices[lang];
 const time = until ? new Intl.DateTimeFormat(lang === 'kk' ? 'kk-KZ' : lang, {
  dateStyle: 'medium', timeStyle: 'short', timeZone: 'Asia/Qyzylorda'
 }).format(until) : '';
 return `<!doctype html>
<html lang="${lang}" data-theme="light">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="robots" content="noindex">
<title>${title} · AshyqLab</title>
<link rel="icon" href="/assets/favicon-book-32.png">
<link rel="stylesheet" href="/src/styles/maintenance.css">
</head>
<body class="maintenance-page">
<main class="maintenance-card" id="maintenance-notice">
<a class="maintenance-brand" href="/"><img src="/assets/logo-book.png" alt="">AshyqLab</a>
<p class="maintenance-section">${sections[section].label[lang]}</p>
<h1>${title}</h1>
<p>${message}</p>
${time ? `<p class="maintenance-time">${reopening} <time datetime="${new Date(until).toISOString()}">${time}</time> (UTC+5)</p>` : ''}
<div class="maintenance-actions"><a href="/">${home}</a><a href="/${page}.html">${retry}</a></div>
</main>
</body>
</html>`;
}

export async function serveSectionPage(req, res, page) {
 res.setHeader('Cache-Control', 'private, no-store');
 res.setHeader('X-Content-Type-Options', 'nosniff');
 const section = sectionForPage(page);
 if (!section) return res.status(404).send('Page not found');
 if (!['GET', 'HEAD'].includes(req.method)) {
  res.setHeader('Allow', 'GET, HEAD');
  return res.status(405).end();
 }
 res.setHeader('Content-Type', 'text/html; charset=utf-8');
 try {
  const closed = await closedSection([section]);
  if (closed && !isAdminUser(await currentUser(req, false))) {
   if (closed.until) res.setHeader('Retry-After', new Date(closed.until).toUTCString());
   return res.status(503).send(notice(req, page, section, closed.until));
  }
  const html = await readFile(new URL('../' + page + '.html', import.meta.url), 'utf8');
  return res.status(200).send(html);
 } catch (error) {
  console.error('Section page failed:', error.code || error.name);
  return res.status(503).send(notice(req, page, section, null));
 }
}

export default function sectionPage(req, res) {
 const page = new URL(req.url, 'https://ashyqlab.invalid').searchParams.get('page');
 return serveSectionPage(req, res, page);
}
