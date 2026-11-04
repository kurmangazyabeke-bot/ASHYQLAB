import { tr,text } from './i18n.js';
const descriptions={
  biology:tr('Зертханалық микроскоп','Лабораторный микроскоп','A laboratory microscope'),
  chemistry:tr('Зертханадағы химиялық шыны ыдыстар','Химическая посуда в лаборатории','Chemical glassware in a laboratory'),
  physics:tr('Призмадағы жарықтың сынуы','Преломление света в призме','Light refracting through a prism'),
  geometry:tr('Сәулеттегі геометриялық пішіндер','Геометрические формы в архитектуре','Geometric forms in architecture'),
  math:tr('Математикалық есептер мен жазбалар','Математические вычисления и записи','Mathematical calculations and notes'),
  informatics:tr('Электрондық тақша','Электронная плата крупным планом','An electronic circuit board in close-up'),
  kazakh:tr('Абай мұрасындағы қазақ әдебиеті','Казахская литература и наследие Абая','Kazakh literature and the heritage of Abai'),
  english:tr('Ағылшын сөздігі және Англия картасы','Английский словарь и карта Англии','An English dictionary and a map of England'),
  russian:tr('Орыс тіліндегі әдебиет','Литература на русском языке','Literature in Russian'),
};
const metadata={biology:[1280,853,'57% 48%'],chemistry:[1280,960,'50% 50%'],physics:[1280,1711,'50% 73%'],geometry:[1280,853,'50% 45%'],math:[1280,918,'58% 60%'],informatics:[1280,853,'50% 50%'],kazakh:[960,1280,'50% 48%'],english:[1280,853,'55% 50%'],russian:[1280,853,'50% 50%']};
export function subjectPhoto(id,lang,className='subject-cover-photo',eager=false){
  if(id==='history')return '<img class="'+className+'" src="assets/history/cover.svg" alt="Kazakhstan historical atlas" width="1100" height="650" loading="lazy">';
  if(!Object.hasOwn(descriptions,id))return '';
  const [width,height,position]=metadata[id];
  return `<img class="${className}" src="assets/subjects/${id}.jpg" alt="${text(descriptions[id],lang)}" width="${width}" height="${height}" style="object-position:${position}" loading="${eager?'eager':'lazy'}" decoding="async">`;
}
export const photoCreditsLabel=lang=>text(tr('Фотосурет авторлары','Авторы фотографий','Photography credits'),lang);
