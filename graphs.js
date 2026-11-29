let previousDuration=-1,heldPeaks={v:.1,a:.1};
function niceStep(span){const raw=Math.max(span,1e-6)/5,power=10**Math.floor(Math.log10(raw)),f=raw/power;return(f<=1?1:f<=2?2:f<=5?5:10)*power;}
const definitions=[{id:'positionGraph',key:'p',name:'位置',unit:'m',color:'#168a77'},{id:'velocityGraph',key:'v',name:'速度',unit:'m/s',color:'#3678b0'},{id:'accelerationGraph',key:'a',name:'加速度',unit:'m/s²',color:'#bb6943'}];
export function drawGraphs(data,current,recording){
 const duration=data.at(-1)?.t??0,tmax=recording?Math.max(5,Math.ceil(duration/5)*5):Math.max(1,Math.ceil(duration||5)),timeStep=niceStep(tmax);
 if(duration<previousDuration||!data.length)heldPeaks={v:.1,a:.1};previousDuration=duration;
 for(const def of definitions){
  const el=document.getElementById(def.id),c=el.getContext('2d'),w=el.clientWidth,h=el.clientHeight,ratio=devicePixelRatio||1;if(w<1||h<1)continue;
  if(el.width!==Math.round(w*ratio)||el.height!==Math.round(h*ratio)){el.width=Math.round(w*ratio);el.height=Math.round(h*ratio);}c.setTransform(ratio,0,0,ratio,0,0);c.clearRect(0,0,w,h);
  let ymin=0,ymax=1.5,step=.5;
  if(def.key!=='p'){let peak=data.reduce((m,p)=>p[def.key]===null?m:Math.max(m,Math.abs(p[def.key])),.1);if(recording){heldPeaks[def.key]=Math.max(heldPeaks[def.key],peak);peak=heldPeaks[def.key];}step=niceStep(peak*2);ymax=Math.ceil((peak*1.08)/step)*step;ymin=-ymax;}
  const left=w<300?44:55,right=12,top=17,bottom=h-31,X=t=>left+t/tmax*(w-left-right),Y=v=>bottom-(v-ymin)/(ymax-ymin)*(bottom-top),decimals=Math.max(0,-Math.floor(Math.log10(step)+1e-8));
  c.font='11px system-ui';c.fillStyle='#7a909c';c.textAlign='right';c.lineWidth=1;
  for(let y=ymin;y<=ymax+step*1e-7;y+=step){const py=Y(y);c.strokeStyle=Math.abs(y)<1e-9?'#adc1ca':'#e5edf1';c.beginPath();c.moveTo(left,py);c.lineTo(w-right,py);c.stroke();c.fillText((Math.abs(y)<1e-9?0:y).toFixed(Math.min(4,decimals)),left-7,py+4);}
  c.textAlign='center';for(let t=0;t<=tmax+1e-8;t+=timeStep){const x=X(t);c.strokeStyle='#e5edf1';c.beginPath();c.moveTo(x,top);c.lineTo(x,bottom);c.stroke();c.fillText(t.toFixed(timeStep<1?1:0),x,bottom+17);}
  c.textAlign='left';c.fillText(def.unit,left,11);c.textAlign='right';c.fillText('時間（s）',w-right,h-1);
  c.save();c.beginPath();c.rect(left,top,w-left-right,bottom-top);c.clip();
  function line(key,color,width){c.strokeStyle=color;c.lineWidth=width;c.beginPath();let connected=false;for(const p of data){const v=p[key];if(v===null||!Number.isFinite(v)){connected=false;continue;}if(connected)c.lineTo(X(p.t),Y(v));else c.moveTo(X(p.t),Y(v));connected=true;}c.stroke();}
  line(def.key,def.color,2.2);
  if(data.length){const x=X(current);c.strokeStyle='#899fac';c.lineWidth=1;c.setLineDash([3,3]);c.beginPath();c.moveTo(x,top);c.lineTo(x,bottom);c.stroke();c.setLineDash([]);}
  c.restore();el.setAttribute('aria-label',`${def.name}の時間変化。横軸0〜${tmax}秒、縦軸${ymin.toFixed(decimals)}〜${ymax.toFixed(decimals)} ${def.unit}。${data.length?'共通の縦線は現在時刻。':'まだ記録されていません。'}`);
 }
}
