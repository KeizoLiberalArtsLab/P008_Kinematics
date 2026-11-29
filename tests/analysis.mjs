import assert from 'node:assert/strict';
import {analyze,atTime,standingExample,squattingExample,makeCsv,clampHeight,MAX_TIME} from '../analysis.js';
const series=fn=>Array.from({length:251},(_,i)=>({t:i*.02,p:fn(i*.02)}));
const still=analyze(series(()=>1));
assert.ok(still.every(p=>Math.abs(p.p-1)<1e-12&&Math.abs(p.v)<1e-10&&Math.abs(p.a)<1e-8));
const linear=analyze(series(t=>.7+.1*t)).slice(20,-20);
assert.ok(linear.every(p=>Math.abs(p.v-.1)<1e-10&&Math.abs(p.a)<1e-8));
// Abrupt starts, stops and steps must never invent opposite-direction motion.
for(const fn of [t=>t<1?1.3:t>2?.7:1.3-.6*(t-1),t=>t<1?1.3:.7,t=>1.3-.6*(t/5)**3]){
 for(const direction of [1,-1]){
  const input=series(t=>direction*fn(t)),out=analyze(input);
  assert.ok(out.every(p=>direction*p.v<=1e-10));
  for(let i=1;i<out.length;i++)assert.ok(direction*(out[i].p-out[i-1].p)<=1e-12);
  const min=Math.min(...input.map(p=>p.p)),max=Math.max(...input.map(p=>p.p));
  assert.ok(out.every(p=>p.p>=min-1e-12&&p.p<=max+1e-12));
 }
}
const raw=standingExample(),data=analyze(raw),sq=analyze(squattingExample());
assert.equal(MAX_TIME,5);assert.equal(raw.length,251);assert.equal(raw.at(-1).t,5);
assert.ok(data.every(p=>p.v>=-1e-10));assert.ok(sq.every(p=>p.v<=1e-10));
assert.ok(data.some(p=>p.a>.2));assert.ok(data.some(p=>p.a<-.2));
for(let i=0;i<data.length;i++){assert.ok(Math.abs(sq[i].v+data[i].v)<1e-10);assert.ok(Math.abs(sq[i].a+data[i].a)<1e-8);}
const noisy=series(t=>.9+.002*Math.sin(37*t));
const power=window=>analyze(noisy,window).slice(20,-20).reduce((sum,p)=>sum+p.a*p.a,0);
assert.ok(power(.60)<power(.30)*.1);
assert.ok(analyze(raw.slice(0,6)).every(p=>p.v===null&&p.a===null));
assert.throws(()=>analyze([{t:0,p:1},{t:0,p:2}]));
assert.equal(atTime(data,0),data[0]);assert.equal(atTime(data,99),data.at(-1));assert.ok(Math.abs(atTime(data,2.51).t-2.51)<1e-12);
const csv=makeCsv(raw,data);assert.equal(csv.split('\r\n').length,252);assert.equal(csv.split('\r\n')[0],'\ufefftime_s,position_raw_m,position_smoothed_m,velocity_m_s,acceleration_m_s2');
assert.equal(clampHeight(-2),.6);assert.equal(clampHeight(2),1.4);
const irregular=analyze([{t:0,p:1.3},{t:.03,p:1.2},{t:.08,p:1.1},{t:.11,p:1},{t:.17,p:.9},{t:.21,p:.8},{t:.3,p:.7}]);assert.ok(irregular.every(p=>Number.isFinite(p.a)&&p.v<=1e-10));
console.log('Passed: monotonic starts/stops/steps, no opposite velocity or position overshoot, constant/linear motion, noise reduction, examples, timing, irregular input and CSV.');
