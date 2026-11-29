export const DT=.02,MAX_TIME=5,HEIGHT_MIN=.6,HEIGHT_MAX=1.4,INITIAL_HEIGHT=1;
export function clampHeight(p){return Math.max(HEIGHT_MIN,Math.min(HEIGHT_MAX,p));}
// Positive Gaussian weights preserve monotonic motion. Extend endpoint positions
// constantly outside the recording; no polynomial extrapolation or ringing.
export function analyze(samples,window=.60){
 if(!samples.length)return[];
 for(let i=0;i<samples.length;i++)if(!Number.isFinite(samples[i].t)||!Number.isFinite(samples[i].p)||(i&&samples[i].t<=samples[i-1].t))throw Error('時刻は昇順、位置は有限値にしてください。');
 if(samples.length<7)return samples.map(s=>({...s,raw:s.p,v:null,a:null}));
 const sigma=Math.max(DT,window/6),radius=Math.ceil(3*sigma/DT),weights=Array.from({length:radius*2+1},(_,i)=>Math.exp(-.5*((i-radius)*DT/sigma)**2)),total=weights.reduce((a,b)=>a+b,0);
 // Resample irregular input onto a uniform grid before filtering.
 const first=samples[0].t,last=samples.at(-1).t,count=Math.ceil((last-first)/DT)+1;
 let cursor=0;
 const interpolate=t=>{while(cursor<samples.length-2&&samples[cursor+1].t<t)cursor++;const a=samples[cursor],b=samples[cursor+1];return b?a.p+(b.p-a.p)*Math.max(0,Math.min(1,(t-a.t)/(b.t-a.t))):a.p;};
 const raw=Array.from({length:count},(_,i)=>interpolate(Math.min(last,first+i*DT)));
 const position=raw.map((_,i)=>weights.reduce((sum,w,j)=>sum+w*raw[Math.max(0,Math.min(count-1,i+j-radius))],0)/total);
 const derivative=values=>values.map((_,i)=>{const lo=Math.max(0,i-1),hi=Math.min(count-1,i+1);return(values[hi]-values[lo])/((hi-lo)*DT);});
 const velocity=derivative(position),acceleration=derivative(velocity);
 const valueAt=(values,t)=>{const u=Math.max(0,Math.min(count-1,(t-first)/DT)),lo=Math.floor(u),hi=Math.min(count-1,lo+1);return values[lo]+(values[hi]-values[lo])*(u-lo);};
 return samples.map(s=>({t:s.t,raw:s.p,p:valueAt(position,s.t),v:valueAt(velocity,s.t),a:valueAt(acceleration,s.t)}));
}
export function atTime(data,time){
 if(!data.length)return null;if(time<=data[0].t)return data[0];if(time>=data.at(-1).t)return data.at(-1);
 let lo=0,hi=data.length-1;while(hi-lo>1){const mid=(lo+hi)>>1;if(data[mid].t<=time)lo=mid;else hi=mid;}
 const a=data[lo],b=data[hi],f=(time-a.t)/(b.t-a.t),out={t:time};for(const key of ['p','raw','v','a'])out[key]=a[key]===null||b[key]===null?null:a[key]+f*(b[key]-a[key]);return out;
}
export function standingExample(){
 return Array.from({length:Math.round(MAX_TIME/DT)+1},(_,i)=>{const t=i*DT,u=Math.max(0,Math.min(1,(t-1)/3)),q=10*u**3-15*u**4+6*u**5;return{t,p:.65+.4*q};});
}
export function makeCsv(samples,processed){
 const lines=['time_s,position_raw_m,position_smoothed_m,velocity_m_s,acceleration_m_s2'];
 for(let i=0;i<samples.length;i++){const raw=samples[i],p=processed[i];lines.push([raw.t,raw.p,p.p,p.v,p.a].map(x=>x===null?'':x.toFixed(7)).join(','));}
 return'\ufeff'+lines.join('\r\n');
}

export function squattingExample(){return standingExample().map(({t,p})=>({t,p:1.7-p}));}
