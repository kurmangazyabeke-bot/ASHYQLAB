import { models } from './models.js';
import { text } from './i18n.js';

export const format = value => Math.abs(value)<1e-12 ? '0' : (Math.abs(value)<.001 || Math.abs(value)>=100000) ? value.toExponential(2) : new Intl.NumberFormat('en',{maximumFractionDigits:3}).format(value);

export function thumbnail(family) {
  const shapes = {
    beaker:'<path d="M62 12v56q0 16 18 16h40q18 0 18-16V12M55 12h90M62 50h76"/><path d="M75 55q20 13 50 0v20H75z" fill="currentColor" opacity=".25"/><path d="M122 22h10m-10 10h10m-10 10h10"/>',
    circuit:'<path d="M40 50V20h120v65H40V60m-9-10h18m-12 10h7M83 20v-8h34v16H83z"/><circle cx="160" cy="53" r="15"/><path d="M152 45l16 16m0-16-16 16"/>',
    graph:'<path d="M40 12v75h125M45 75q50 5 90-55"/><circle cx="85" cy="61" r="4" fill="currentColor"/><circle cx="120" cy="35" r="4" fill="currentColor"/>',
    triangle:'<path d="M45 80h110L70 15zM45 68h12v12"/><path d="M62 87h70m15-31 9-9" opacity=".5"/>',
    cell:'<rect x="52" y="10" width="96" height="78" rx="22"/><rect x="58" y="16" width="84" height="66" rx="18"/><circle cx="88" cy="40" r="12"/><ellipse cx="117" cy="58" rx="16" ry="10"/><path d="m66 64 8-4m45-30 8 4"/>',
    plant:'<path d="M100 80V32m0 25C55 58 53 26 68 28q35 2 32 29m0-11q-2-37 36-31 1 30-36 31M77 80h46l-5 15H82z"/>',
    binary:'<rect x="30" y="24" width="140" height="52" rx="8"/><text x="45" y="57" fill="currentColor" stroke="none" font-family="monospace" font-size="23">101010</text>',
    language:'<rect x="35" y="18" width="62" height="32" rx="6"/><rect x="106" y="18" width="54" height="32" rx="6"/><path d="M40 75h120m-9-8 9 8-9 8"/><text x="48" y="40" fill="currentColor" stroke="none" font-size="16">A а</text><text x="119" y="40" fill="currentColor" stroke="none" font-size="16">B</text>',
    pendulum:'<path d="M52 12h97M100 12l32 59"/><circle cx="135" cy="77" r="12" fill="currentColor" opacity=".4"/><path d="M58 72q30 25 76 5" stroke-dasharray="4 5"/>',
    solid:'<ellipse cx="100" cy="24" rx="45" ry="13"/><path d="M55 24v52c0 18 90 18 90 0V24"/><ellipse cx="100" cy="76" rx="45" ry="13" stroke-dasharray="4 4"/>',
    wave:'<path d="M20 50q15-60 30 0t30 0t30 0t30 0t30 0"/><path d="M20 85h150" opacity=".4"/>',
    atom:'<circle cx="100" cy="50" r="10" fill="currentColor"/><ellipse cx="100" cy="50" rx="65" ry="21"/><ellipse cx="100" cy="50" rx="65" ry="21" transform="rotate(60 100 50)"/><ellipse cx="100" cy="50" rx="65" ry="21" transform="rotate(-60 100 50)"/>',
  };
  const aliases={reactor:'beaker',burette:'beaker',heater:'beaker',gas:'beaker',molecules:'atom',charges:'atom',genetics:'cell',pump:'cell',coil:'circuit',logic:'circuit',track:'graph',network:'binary',algorithm:'binary',pixels:'binary',rectangle:'triangle',vector:'graph',circle:'pendulum',spring:'pendulum',lever:'pendulum',blocks:'binary',fraction:'solid',balance:'graph',probability:'solid',clock:'pendulum'};
  return `<svg viewBox="0 0 200 100" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true">${shapes[family] || shapes[aliases[family]] || shapes.graph}</svg>`;
}

export function drawPlot(canvas, lab, samples, xKey, lang, light=false, yIndex=0, options={}) {
  const ctx=canvas.getContext('2d'),w=canvas.clientWidth||400,h=options.height||260,dpr=window.devicePixelRatio||1;
  canvas.width=w*dpr;canvas.height=h*dpr;ctx.scale(dpr,dpr);ctx.clearRect(0,0,w,h);
  const color=light?'#17765b':'#7ce0c2',ink=light?'#52665e':'#a6c1ba',grid=light?'#dfe7df':'#29453f';
  const points=samples.map((s,i)=>[options.xValue?options.xValue(s):xKey==='time'?s.time:s.parameters[xKey],options.yValue?options.yValue(s):s.values[yIndex],i+1,options.pointColor?.(s)??color,options.highlight?.(s)]).filter(([x,y])=>Number.isFinite(x)&&Number.isFinite(y)).sort((a,b)=>a[0]-b[0]);
  const xvals=points.map(p=>p[0]),yvals=points.map(p=>p[1]);let xmin=Math.min(...xvals),xmax=Math.max(...xvals),ymin=Math.min(0,...yvals),ymax=Math.max(...yvals);
  if(!points.length){xmin=0;xmax=1;ymin=0;ymax=1;}if(xmin===xmax){xmin-=1;xmax+=1;}if(ymin===ymax){ymin-=1;ymax+=1;}
  // Leave air above the highest observation and use legible, measured tick labels.
  const span=ymax-ymin;ymax+=span*.13;if(ymin<0)ymin-=span*.07;
  const niceScale=(min,max)=>{const raw=(max-min)/4,power=10**Math.floor(Math.log10(raw)),fraction=raw/power,step=[1,2,2.5,5,10].find(n=>n>=fraction)*power;return {min:Math.floor(min/step)*step,max:Math.ceil(max/step)*step,step};};
  const ys=niceScale(ymin,ymax),xs=niceScale(xmin,xmax);ymin=ys.min;ymax=ys.max;xmin=xs.min;xmax=xs.max;
  const yTicks=Array.from({length:Math.round((ymax-ymin)/ys.step)+1},(_,i)=>ymin+i*ys.step),xTicks=Array.from({length:Math.round((xmax-xmin)/xs.step)+1},(_,i)=>xmin+i*xs.step);
  ctx.font='11px "Segoe UI",Arial';
  let maxLabel=0;for(const value of yTicks)maxLabel=Math.max(maxLabel,ctx.measureText(format(value)).width);
  const left=Math.min(Math.max(42,maxLabel+14),w*.29),top=22,bottom=h-55,right=w-22;
  const px=x=>left+(x-xmin)/(xmax-xmin)*(right-left),py=y=>bottom-(y-ymin)/(ymax-ymin)*(bottom-top);
  const wash=ctx.createLinearGradient(0,top,0,bottom);wash.addColorStop(0,light?'#eaf3eb88':'#1c393044');wash.addColorStop(1,light?'#f8faf600':'#1c393000');ctx.fillStyle=wash;ctx.fillRect(left,top,right-left,bottom-top);
  for(const value of yTicks){
    const y=py(value);ctx.beginPath();ctx.moveTo(left,y);ctx.lineTo(right,y);ctx.strokeStyle=grid;ctx.lineWidth=.8;ctx.setLineDash(value===ymin?[]:[3,5]);ctx.stroke();ctx.setLineDash([]);ctx.textAlign='right';ctx.fillStyle=ink;ctx.fillText(format(value),left-9,y+4);
  }
  ctx.textAlign='center';
  for(const [i,value] of xTicks.entries()){
    if(w<350&&i%2&&i!==xTicks.length-1)continue;
    const x=px(value);ctx.beginPath();ctx.moveTo(x,bottom);ctx.lineTo(x,bottom+5);ctx.strokeStyle=grid;ctx.stroke();ctx.fillStyle=ink;ctx.fillText(format(value),x,bottom+21);
  }
  const control=xKey==='time'?{label:{kk:'Модель уақыты',ru:'Время модели',en:'Model time'},unit:'s'}:models[lab.model].controls.find(c=>c.key===xKey);
  let label=options.xLabel||`${text(control.label,lang)}${control.unit?' · '+control.unit:''}`;ctx.font='12px "Segoe UI",Arial';while(ctx.measureText(label).width>w-20&&label.length>8)label=label.slice(0,-2).replace(/…$/,'')+'…';ctx.fillStyle=ink;ctx.fillText(label,(left+right)/2,h-7);
  // Scatter points only: joining measurements with changed confounders would imply a false relationship.
  points.forEach(([x,y,number,pointColor,highlight])=>{
    const xx=px(x),yy=py(y);ctx.beginPath();ctx.arc(xx,yy,10,0,Math.PI*2);ctx.fillStyle=light?'#17765b13':'#7ce0c21b';ctx.fill();ctx.beginPath();ctx.arc(xx,yy,4.5,0,Math.PI*2);ctx.fillStyle=pointColor;ctx.fill();ctx.strokeStyle=light?'#fff':'#102b25';ctx.lineWidth=1.5;ctx.stroke();
    if(highlight){ctx.beginPath();ctx.arc(xx,yy,8.5,0,Math.PI*2);ctx.strokeStyle='#952e57';ctx.lineWidth=1.7;ctx.stroke();}
    if(options.numbered!==false&&points.length<=20){ctx.fillStyle=color;ctx.font='600 10px "Segoe UI",Arial';ctx.fillText(String(number),xx,yy-13);}
  });
  if(!points.length){
    const message=lang==='kk'?'График өлшемдерден басталады':lang==='ru'?'График начинается с измерений':'Your measurements start the story';
    ctx.font='12px "Segoe UI",Arial';ctx.fillStyle=ink;ctx.textAlign='center';ctx.fillText(message,(left+right)/2,(top+bottom)/2,Math.max(0,right-left-20));
  }
}
