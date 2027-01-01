import { controlValue,text,unitText,formulaText } from './i18n.js';
import { u,esc,labUrl,chemistryPalette } from './ui.js';
import { profiles } from './profiles.js';
import { icon } from './icons.js';
import { sceneMarkup } from './three/markup.js';
import { timeLimit } from './execution.js';
import { assessmentConditions } from './measurement-data.js';
import { practicalMarkup } from './practical-ui.js';
import { dilutionCopy, dilutionFactors, isWeighingLab, mixtureTargets, serialDilutionLab, weighingCopy } from './chemistry-protocol.js';
import { comprehensionQuestions } from './comprehension.js';
import { chemistryCheckMarkup } from './chemistry-checks.js';

export function experimentMarkup(c){
  const {lab,subject,lang,state,labs,definition,t,gradeText,simulationMarkup,dataMarkup,equipmentFor}=c;
  const language=lab.model==='language',profile=profiles[lab.subject];
  const chemistry=lab.subject==='chemistry';
  const next=labs.filter(l=>l.subject===lab.subject&&l.grade===lab.grade).sort((a,b)=>Number(a.id.split('-').at(-1))-Number(b.id.split('-').at(-1)));
  const nextLab=next[(next.findIndex(l=>l.id===lab.id)+1)%next.length];
  const objective=text(lab.investigation||lab.rule||definition?.explanation,lang);
  const notesReady=state.hypothesis.trim().length>=10,measureReady=language?state.passed:assessmentConditions(lab,state)>=3,conclusionReady=state.conclusion.trim().length>=10;
  const coupled=!language&&definition.controls.filter(control=>new Set(lab.presets.map(p=>p.parameters[control.key])).size>1).length>1;
  const experimentStep=coupled?text({kk:'Берілген параметр жұптарын салыстырып, қай шама тұрақты қалатынын тексеріңіз.',ru:'Сравните заданные сочетания параметров и проверьте, какая величина сохраняется.',en:'Compare the specified combinations of parameters and check which quantity stays constant.'},lang):t('step2');
  const progress=(done,title,i)=>`<span class="progress-step ${done?'done':''}" data-progress="${i}"><i>${done?'✓':'0'+i}</i>${title}</span>`;
  return `<div class="experiment-shell${chemistry?' chemistry-experiment':''}" style="--subject:${profile.color}" ${chemistry?`data-palette="${chemistryPalette(lab)}"`:''}><nav class="breadcrumb" aria-label="Breadcrumb"><a href="subjects.html">${t('subjects')}</a><span>›</span><a href="${labUrl(lab.subject)}">${esc(text(subject.name,lang))}</a><span>›</span><a href="${labUrl(lab.subject,lab.grade)}">${gradeText(lab.grade)}</a></nav>
  <div class="experiment-topbar"><div>${chemistry?'':`<span class="eyebrow">${esc(text(profile.tag,lang))} / ${gradeText(lab.grade)}</span>`}<h1 class="experiment-title">${esc(text(lab.title,lang))}</h1><div class="experiment-meta"><span>${lab.duration} ${lang==='en'?'min':'мин'}</span><span>${u(lab.grade<=4?'beginner':lab.grade<=8?'intermediate':'advanced',lang)}</span>${chemistry?'':`<span>№ ${lab.id.split('-').at(-1)}</span>`}</div></div><div class="experiment-topbar-links"><a class="assign-lab" href="account.html?tab=classes&amp;assign=${lab.id}">${icon('book')} ${text({kk:'Сыныпқа беру',ru:'Задать классу',en:'Assign to class'},lang)}</a><a class="back-catalog" href="${labUrl(lab.subject,lab.grade)}">${icon('back')} ${t('back')}</a></div></div>
  <nav class="lab-tabs" aria-label="${t('procedure')}"><a class="lab-tab active" href="#lab-workbench">${chemistry?icon('flask'):'01'} ${u('workbench',lang)}</a><a class="lab-tab" href="#data-section">${chemistry?icon('chart'):'02'} ${language?t('theory'):u('data',lang)}</a><a class="lab-tab" href="#lab-notebook">${chemistry?icon('book'):'03'} ${u('report',lang)}</a></nav>
  <div class="research-progress"><span>${u('progress',lang)}</span><div>${progress(notesReady,u('stepQuestion',lang),1)}${progress(measureReady,u('stepMeasure',lang),2)}${language?'':progress(state.quiz.passed,u('stepCheck',lang),3)}${progress(conclusionReady,u('stepConclusion',lang),language?3:4)}</div><b id="progress-total">${[notesReady,measureReady,conclusionReady,...(language?[]:[state.quiz.passed])].filter(Boolean).length}/${language?3:4}</b></div>
  <div class="workbench" id="lab-workbench"><details class="panel plan" ${window.innerWidth>760?'open':''}><summary>${t('plan')}</summary><div class="panel-body"><h2 class="plan-title">${u('question',lang)}</h2><p class="research-question">${esc(objective)}</p><h2 class="plan-title">${t('theory')}</h2><p>${esc(language?text(lab.rule,lang):text(definition.explanation,lang))}</p>${language?'':`<pre class="formula">${esc(formulaText(definition.formula,lang))}</pre>`}<h2 class="plan-title">${t('procedure')}</h2>${language?`<p>${t('languageStep')}</p>`:`<ol><li>${t('step1')}</li><li>${experimentStep}</li><li>${t('step3')}</li><li>${t('step4')}</li></ol>`}</div></details>
  <div class="studio"><section class="panel hypothesis-panel"><label><span class="note-index">01</span><strong>${t('hypothesis')}</strong><textarea id="hypothesis" maxlength="5000" rows="2" placeholder="${t('hypothesisHint')}">${esc(state.hypothesis)}</textarea></label></section><section class="panel stage-panel"><div class="panel-heading"><h2>${language?t('challenge'):u('workbench',lang)}</h2><span class="run-indicator" id="run-state"><i></i>${u('ready',lang)}</span></div>${language?'':`<div class="equipment-tray"><strong>${t('equipment')}</strong>${equipmentFor(definition.family).split(' · ').map(item=>`<span>${item}</span>`).join('')}</div>`}${language?c.languageMarkup():simulationMarkup()}</section>
  <section class="experiment-data" id="data-section">${language?`<div class="panel language-explainer"><div class="panel-heading"><h2>${t('theory')}</h2></div><div class="panel-body"><p>${esc(text(lab.rule,lang))}</p><p class="subtle">${esc(text(lab.investigation,lang))}</p></div></div>`:dataMarkup()+`<section class="panel interpretation"><div class="panel-heading"><h2>${u('compare',lang)}</h2></div><div class="panel-body"><p>${u('compareQuestion',lang)}</p><div class="comparison-options">${['increase','decrease','same'].map(key=>`<button type="button" data-comparison="${key}">${key==='increase'?'↗':key==='decrease'?'↘':'→'} ${u(key,lang)}</button>`).join('')}</div><p id="comparison-feedback" role="status" class="feedback"></p></div></section>`+quizMarkup(lab,state,lang)}</section>
  <section class="panel notebook" id="lab-notebook"><div class="panel-heading"><h2>${t('notebook')}</h2><span class="badge" id="work-status">${state.completed?'✓ '+t('complete'):''}</span></div><div class="notebook-intro">${u('notes',lang)}</div><div class="notes single"><label><span class="note-index">${language?'02':'04'}</span>${t('conclusion')}<textarea id="conclusion" maxlength="5000" placeholder="${t('conclusionHint')}">${esc(state.conclusion)}</textarea></label></div><div class="completion-line"><button class="primary" id="finish">${icon('check')} ${t('finish')}</button><button id="download">${icon('download')} ${t('download')}</button>${language?'':`<button id="csv">${icon('table')} CSV</button>`}</div></section>
  <a class="next-laboratory" href="${labUrl(nextLab.subject,nextLab.grade,nextLab.id)}"><span><small>${u('next',lang)}</small><strong>${esc(text(nextLab.title,lang))}</strong></span><b>→</b></a></div></div></div>`;
}

function quizMarkup(lab,state,lang){
  const copy=(kk,ru,en)=>text({kk,ru,en},lang),questions=comprehensionQuestions(lab,lang);
  return `<form class="panel comprehension" id="comprehension" novalidate><div class="panel-heading"><h2><span class="note-index">03</span>${u('stepCheck',lang)}</h2><span class="badge" id="quiz-status">${state.quiz.passed?'✓':''}</span></div><div class="panel-body"><p>${copy('Жауаптарды модельден табуға болады. Қате болса, түзетіп қайта тексеріңіз.','Ответы можно найти с помощью установки. Если ошиблись, исправьте и проверьте ещё раз.','You can find every answer with the apparatus. If something is wrong, fix it and check again.')}</p>
    <ol>${questions.map((q,i)=>`<li data-quiz="${i}"><label for="quiz-${i}">${esc(q.label)}</label><div class="quiz-answer">${q.options
      ?`<select id="quiz-${i}" name="quiz-${i}"><option value="">${copy('Жауапты таңдаңыз','Выберите ответ','Choose an answer')}</option>${q.options.map((option,n)=>`<option value="${n}" ${state.quiz.answers[i]===String(n)?'selected':''}>${esc(option)}</option>`).join('')}</select>`
      :`<input id="quiz-${i}" name="quiz-${i}" type="text" inputmode="decimal" autocomplete="off" maxlength="20" value="${esc(state.quiz.answers[i]||'')}"><span>${esc(q.unit||'')}</span>`}</div><p class="quiz-feedback" role="status"></p></li>`).join('')}</ol>
    <button class="primary" type="submit">${icon('check')} ${copy('Жауаптарды тексеру','Проверить ответы','Check answers')}</button></div></form>`;
}

export function consoleMarkup(c){
  const {lab,definition,state,lang,t,dynamic,format}=c;
  const control=field=>{
    const label=esc(text(field.label,lang)),value=state.parameters[field.key],unit=esc(unitText(field.unit,lang));
    if(field.options)return `<div class="parameter-control"><div class="control-label"><label for="control-${field.key}">${label}</label><output id="value-${field.key}" for="control-${field.key}" hidden>${esc(controlValue(field,value,lang))}</output></div><select id="control-${field.key}" data-control="${field.key}">${field.options.map((option,i)=>`<option value="${i}" ${i===value?'selected':''}>${esc(text(option,lang))}</option>`).join('')}</select></div>`;
    const bounds=`min="${field.min}" max="${field.max}" step="${field.step}" value="${value}"`;
    return `<div class="parameter-control">
      <div class="control-label"><label for="control-${field.key}">${label}</label><output id="value-${field.key}" for="control-${field.key}">${format(value)} ${unit}</output></div>
      <input type="range" id="control-${field.key}" data-control="${field.key}" ${bounds}>
      <div class="numeric-row">
        <button type="button" data-adjust="${field.key}" data-direction="-1" aria-label="− ${label}">−</button>
        <input class="control-number" type="number" id="number-${field.key}" data-number="${field.key}" ${bounds} aria-label="${label} ${unit}"><span>${unit}</span>
        <button type="button" data-adjust="${field.key}" data-direction="1" aria-label="+ ${label}">+</button>
      </div>
    </div>`;
  };
  const copy=(kk,ru,en)=>text({kk,ru,en},lang);
  return `<div class="stage-workspace">
    <div class="stage-display">
      ${sceneMarkup(lab,lang,{withConsole:true})}
      <output id="protocol-observation" class="model-note"></output>
      <div class="readings meter-grid" aria-live="off">${definition.outputs.map((output,i)=>`<div class="reading"><small>${esc(text(output.label,lang))}</small><b id="reading-${i}"></b><span class="unit">${esc(unitText(output.unit,lang))}</span></div>`).join('')}</div>
      <div class="stage-actions">
        <div class="experiment-run-guide"><div><strong id="experiment-phase">${u('ready',lang)}</strong><progress id="experiment-progress" max="1" value="0" aria-label="${u('progress',lang)}"></progress></div></div>
        <div class="toolbar"><button class="primary" id="run">${icon('play')} ${t('start')}</button><button id="step">${copy('Бір қадам','Один шаг','One step')}</button><button id="record">${icon('plus')} ${t('record')}</button><button class="subtle" id="reset">${icon('reset')} ${t('reset')}</button></div>
        <div id="result-message" class="result-message" role="status"></div>
      </div>
    </div>
    <aside class="stage-console" id="stage-console" aria-labelledby="stage-console-title">
      <div class="stage-console-heading"><h3 id="stage-console-title" tabindex="-1">${t('controls')}</h3><label>t × <select id="playback-speed" aria-label="${copy('Ойнату жылдамдығы','Скорость воспроизведения','Playback speed')}">${[.5,1,2,4].map(speed=>`<option value="${speed}" ${state.speed===speed?'selected':''}>${speed}×</option>`).join('')}</select></label></div>
      <div class="stage-console-body">
        <div class="execution-mode"><label>${copy('Жұмыс режимі','Режим работы','Execution mode')}<select id="execution-mode" aria-describedby="execution-description"><option value="demonstration" ${state.executionMode==='demonstration'?'selected':''}>${copy('Демонстрация','Демонстрация','Demonstration')}</option><option value="manual" ${state.executionMode==='manual'?'selected':''}>${copy('Зерттеу','Исследование','Investigation')}</option></select></label><p id="execution-description"></p></div>
        <div class="scenario-bar"><span>${u('scenarios',lang)}</span>${lab.presets.map((preset,i)=>`<button type="button" class="scenario-chip" data-scenario="${i}" aria-pressed="false"><i>${String.fromCharCode(65+i)}</i>${esc(text(preset.name,lang).replace(/^[ABC] · /,''))}</button>`).join('')}</div>
        ${lab.id==='chemistry-9-4'?`<label class="chemistry-select">${copy('Мақсатты үлес','Целевая массовая доля','Target mass fraction')}<select id="mixture-target">${mixtureTargets.map(value=>`<option value="${value}" ${state.mixtureTarget===value?'selected':''}>${value}%</option>`).join('')}</select></label>`:''}
        ${lab.id==='chemistry-11-3'?`<label class="chemistry-select">${copy('B · Бақылау үлгісі','B · Контрольный образец','B · Reference sample')}<select id="electrolysis-reference">${lab.presets.map((preset,i)=>`<option value="${i}" ${state.electrolysisReference===i?'selected':''}>${esc(text(preset.name,lang))}</option>`).join('')}</select></label>`:''}
        ${practicalMarkup(lab,state,lang)}
        ${isWeighingLab(lab)?`<section class="practical-panel" id="weighing-panel" hidden>
          <h3>${text(weighingCopy.title,lang)}</h3>
          <div class="practical-actions">${['tare','solute','water'].map(key=>`<button type="button" data-weigh="${key}">${text(weighingCopy[key],lang)}</button>`).join('')}</div>
          <output id="weighing-readout"></output>
          <p id="weighing-message" role="status"></p>
        </section>`:''}
        ${serialDilutionLab(lab)?`<section class="practical-panel" id="dilution-panel" hidden>
          <h3>${text(dilutionCopy.title,lang)}</h3>
          <div class="dilution-flasks">${dilutionFactors.map(factor=>`<span data-flask="${factor}">×${factor}</span>`).join('')}</div>
          <div class="practical-actions">
            <button id="dilution-transfer" type="button">${text(dilutionCopy.transfer,lang)}</button>
            <button id="dilution-read" type="button">${text(dilutionCopy.read,lang)}</button>
            <button id="dilution-first" type="button">${text(dilutionCopy.first,lang)}</button>
          </div>
        </section>`:''}
        <div class="controls" role="group" aria-label="${u('manual',lang)}">${definition.controls.map(control).join('')}${dynamic?`<div class="parameter-control"><div class="control-label"><label for="time-control">${t('elapsed')}</label><output id="time-output" for="time-control">${format(state.time)} ${unitText('s',lang)}</output></div><input type="range" id="time-control" min="0" max="${timeLimit(lab)}" step=".1" value="${state.time}"><div class="range-extremes"><span>0 ${unitText('s',lang)}</span><span>${timeLimit(lab)} ${unitText('s',lang)}</span></div></div>`:''}</div>
        ${chemistryCheckMarkup(lab,lang)}
      </div>
    </aside>
  </div><p class="model-note">${t('modelNote')}</p>`;
}
