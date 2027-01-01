import { chemistryPlotModes } from './chemistry.js';
import { drawPlot,format } from './scene.js';
import { text,tr, sceneLabel, unitText } from './i18n.js';
import { esc } from './ui.js';

const title=tr('Арнайы график','Предметный график','Investigation plot');
const readings=tr('Журналдағы өлшемдер','Измерения из журнала','Recorded observations');
const tempLabel=tr('Температура','Температура','Temperature');
const earlyLabel=tr('Бірінші өлшем','Первый отсчёт','First reading');
const lateLabel=tr('Екінші өлшем','Второй отсчёт','Second reading');
const pairHint=tr('Температурасы мен C₀ бірдей, уақыттары әртүрлі екі өлшем таңдаңыз.','Выберите два отсчёта с одинаковыми T и C₀ и разным временем.','Choose two readings with the same T and C₀ at different times.');
const plotModes={
  logFraction:{label:'ln(C/C₀) × t',x:'t · s',y:'ln(C/C₀)',xValue:s=>s.time,yValue:s=>s.observables?.logFraction,group:s=>s.parameters.t},
  arrhenius:{label:'ln(k) × 1/T',x:'1/T · K⁻¹',y:'ln(k / 1 s⁻¹)',xValue:s=>s.observables?.invTemperature,yValue:s=>s.observables?.logRate,dedupe:true},
  normalized:{label:'C(t)/C₀ × t',x:'t · s',y:'C(t)/C₀ · %',xValue:s=>s.time,yValue:s=>s.observables?.remainingShare,group:s=>s.parameters.c},
  absolute:{label:'C(t) × t',x:'t · s',y:'C(t) · mol/L',xValue:s=>s.time,yValue:s=>s.values[1],group:s=>s.parameters.c},
  boyle:{label:'p × 1/V',x:'1/V · L⁻¹',y:'p · kPa',xValue:s=>1/s.parameters.v,yValue:s=>s.values[0]},
  share:{label:'B / (A + B)',x:'',y:'B / (A + B) · %',xValue:s=>s.parameters.c,yValue:s=>s.observables?.productShare}
};
const legendColors=['#0a6e68','#9b4424','#514d9c','#27628c','#9b3867'];

export function chemistryPlotMarkup(lab,lang){
  const modes=chemistryPlotModes(lab);
  if(!modes.length)return '';
  return `<section class="panel chemistry-plot">
    <div class="panel-heading"><h2>${text(title,lang)}</h2><select id="chemistry-plot-mode" aria-label="${text(title,lang)}">${modes.map(key=>`<option value="${key}">${plotModes[key].label}</option>`).join('')}</select></div>
    <div class="chart-wrap"><small id="chemistry-plot-y"></small>
      ${lab.id==='chemistry-11-2'?`<div id="kinetics-pair" class="plot-controls">
        <label>${text(earlyLabel,lang)} <select id="kinetics-first" class="plot-select"></select></label>
        <label>${text(lateLabel,lang)} <select id="kinetics-last" class="plot-select"></select></label>
        <output id="kinetics-estimate" aria-live="polite"></output>
      </div>`:''}
      <canvas id="chemistry-plot" role="img" aria-label="${text(readings,lang)}"></canvas>
      <p id="chemistry-plot-legend"></p>
    </div>
  </section>`;
}

const axisText=(label,lang)=>label.replace(/ · ([^·]+)$/,(_,unit)=>' · '+unitText(unit,lang));
function pairFromReadings(lab,samples,lang){
  if(lab.id!=='chemistry-11-2')return [];
  const first=document.querySelector('#kinetics-first'),last=document.querySelector('#kinetics-last');
  const selected=[first.value,last.value];
  const numbered=samples.map((sample,index)=>({sample,index})).filter(({sample})=>sample.values[1]>0);
  const options='<option value="">—</option>'+numbered.map(({sample,index})=>
    `<option value="${index}">${sceneLabel(`${sample.parameters.t} K · ${format(sample.time)} s · ${format(sample.parameters.c)} mol/L`,lang)}</option>`).join('');
  if(first.innerHTML!==options){
    first.innerHTML=last.innerHTML=options;
    for(const [select,value] of [[first,selected[0]],[last,selected[1]]])if(numbered.some(item=>String(item.index)===value))select.value=value;
  }
  const result=document.querySelector('#kinetics-estimate');
  const earlier=first.value===''?null:samples[Number(first.value)],later=last.value===''?null:samples[Number(last.value)];
  if(!earlier||!later||earlier.time===later.time||earlier.parameters.t!==later.parameters.t||earlier.parameters.c!==later.parameters.c){
    result.textContent=text(pairHint,lang);
    return [];
  }
  const k=(Math.log(earlier.values[1])-Math.log(later.values[1]))/(later.time-earlier.time);
  result.textContent='k = '+format(k)+' '+unitText('s⁻¹',lang)+' · T = '+earlier.parameters.t+' '+unitText('K',lang);
  return [earlier,later];
}

export function renderChemistryPlot(lab,samples,lang){
  const canvas=document.querySelector('#chemistry-plot');
  if(!canvas)return;
  const key=document.querySelector('#chemistry-plot-mode').value,mode=plotModes[key];
  const {group,xValue,yValue}=mode;
  const targetK=lab.id==='chemistry-10-4';
  let shown=samples.filter(sample=>['demonstration','manual','sensor'].includes(sample.source));
  const pair=pairFromReadings(lab,shown,lang);
  if(mode.dedupe)shown=[...new Map(shown.map(sample=>[sample.parameters.t,sample])).values()];
  const colorFor=new Map(group?[...new Set(shown.map(group))].map((value,i)=>[value,legendColors[i%legendColors.length]]):[]);
  document.querySelector('#chemistry-plot-y').textContent=axisText(mode.y,lang);
  const legend=document.querySelector('#chemistry-plot-legend');
  legend.innerHTML=[...colorFor].map(([value,color])=>`<span style="--series-color:${color}">${key==='logFraction'?text(tempLabel,lang):'C₀'} ${esc(format(value))} ${unitText(key==='logFraction'?'K':'mol/L',lang)}</span>`).join('');
  drawPlot(canvas,lab,shown,'time',lang,true,0,{
    xLabel:key==='share'?(targetK?'K':axisText('[A] + [B] · mol/L',lang)):axisText(mode.x,lang),
    xValue:key==='share'&&targetK?s=>s.parameters.k:xValue,yValue,
    numbered:false,
    pointColor:group?s=>colorFor.get(group(s)):undefined,
    highlight:sample=>key==='arrhenius'?pair[0]?.parameters.t===sample.parameters.t:pair.includes(sample)
  });
}
