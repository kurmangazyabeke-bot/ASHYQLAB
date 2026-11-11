export const sections = {
 presentations: {pages: ['presentation'], label: {ru: 'Генератор презентаций', kk: 'Презентация генераторы', en: 'Presentation generator'}},
 documents: {pages: ['docs'], label: {ru: 'Генератор документов', kk: 'Құжат генераторы', en: 'Document generator'}},
 games: {pages: ['studio'], label: {ru: 'Студия игр', kk: 'Ойын студиясы', en: 'Game studio'}},
 subjects: {pages: ['subjects'], label: {ru: 'Предметы', kk: 'Пәндер', en: 'Subjects'}},
 laboratories: {
  pages: ['laboratories', 'photo-credits', 'biology', 'biology7', 'biology8', 'anatomy', 'genetics', 'molecules',
   'periodic', 'ph_scale', 'photosynthesis', 'reactions', 'gravity', 'pendulum', 'optics', 'waves', 'physics-codex',
   ...Array.from({length: 6}, (_, index) => 'bio7_lab' + (index + 1)),
   ...Array.from({length: 10}, (_, index) => 'bio8_lab' + (index + 1))],
  label: {ru: 'Лаборатории', kk: 'Зертханалар', en: 'Laboratories'}
 },
 history: {pages: ['history'], label: {ru: 'Атлас истории Казахстана', kk: 'Қазақстан тарихының атласы', en: 'Kazakhstan history atlas'}},
 tools: {
  pages: ['algo', 'binary', 'calculator', 'converter', 'crypto', 'fractals', 'graphing', 'logic', 'pythagoras', 'spiro', 'stopwatch', 'transform'],
  label: {ru: 'Учебные инструменты', kk: 'Оқу құралдары', en: 'Learning tools'}
 }
};

const pages = new Map(Object.entries(sections).flatMap(([id, section]) => section.pages.map(page => [page, id])));
export const sectionForPage = page => pages.get(page);
