import { text } from './i18n.js';
export function languageAssessment(lab,answer,lang){
  const q=lab.challenge,items=q.type==='sequence'?q.answer:q.options,chosen=answer.map(i=>items[i]),invalidIds=[];
  const passed=q.type==='sequence'?chosen.length===q.answer.length&&chosen.every((word,i)=>word===q.answer[i]):chosen.length===q.answer.length&&q.answer.every(word=>chosen.includes(word));
  let reason='';const t=(kk,ru,en)=>text({kk,ru,en},lang);
  if(!passed&&q.type==='sequence'){
    const mismatch=chosen.findIndex((word,i)=>word!==q.answer[i]),position=mismatch>=0?mismatch:chosen.length;
    if(answer[position]!==undefined)invalidIds.push(answer[position]);reason=t('Сөздердің ретін тексеріңіз: орын','Проверьте порядок слов на позиции','Check word order at position')+' '+(position+1)+'.';
  }else if(!passed){
    invalidIds.push(...answer.filter(i=>!q.answer.includes(items[i])));
    reason=invalidIds.length?t('Санатқа немесе контекске сәйкес келмейді','Не соответствует категории или контексту','Does not match the category or context')+': '+invalidIds.map(i=>'«'+items[i]+'»').join(', ')+'.':t('Жауап толық емес. Тағы сәйкес сөздерді таңдаңыз.','Ответ неполный. Выберите остальные подходящие слова.','The answer is incomplete. Select the other matching words.');
  }
  return {passed,invalidIds,message:(passed?t('Дұрыс.','Верно.','Correct.'):reason)+' '+text(lab.rule,lang)};
}
