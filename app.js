import {DT,MAX_TIME,INITIAL_HEIGHT,HEIGHT_MAX,clampHeight,analyze,atTime,standingExample,squattingExample,makeCsv} from './analysis.js?v=4';
import {drawGraphs} from './graphs.js?v=4';
const $=id=>document.getElementById(id),track=$('motionTrack'),ball=$('ball');
let samples=[],data=[],phase='ready',target=INITIAL_HEIGHT,current=0,started=0,nextSample=DT,lastDraw=0,drag=null,playing=false,playbackStart=0,playbackOffset=0,examplePlaying=false;
const format=(x,sign=false)=>x===null||!Number.isFinite(x)?'—':(sign&&x>=.005?'+':'')+(Math.abs(x)<.005?0:x).toFixed(2);
function placeBall(height){const size=track.clientHeight,top=26+(1-(clampHeight(height)-.5)/1)*(size-52);ball.style.top=top+'px';
 // Use the same calculated velocity as the readout: visible tail = |v| × 140 px, starting at the ball edge.
 const trail=$('motionTrail'),velocity=atTime(data,current)?.v;
 const speed=Number.isFinite(velocity)?Math.abs(velocity):0;
 trail.hidden=speed<.005;
 if(!trail.hidden){
  const length=speed*140,radius=ball.offsetHeight/2-2;
  trail.style.height=length+'px';trail.style.top=(velocity>0?top+radius:top-radius-length)+'px';
  trail.style.transform='translateX(-50%)'+(velocity<0?' scaleY(-1)':'');
 }
for(const tick of track.querySelectorAll('[data-height]'))tick.style.top=(26+(1-(Number(tick.dataset.height)-.5)/1)*(size-52))+'px';}
function numbers(point){$('position').textContent=format(phase==='recording'?target:point?.p??target);$('velocity').textContent=format(point?.v??null,true);$('acceleration').textContent=format(point?.a??null,true);}
function controls(){
 $('record').textContent=phase==='recording'?'記録停止':phase==='stopped'?'新しく記録':'記録開始';$('record').classList.toggle('recording',phase==='recording');
 $('status').textContent=phase==='recording'?'記録中':playing?(examplePlaying?'例の再生':'再生中'):phase==='stopped'?'停止':'準備';$('status').classList.toggle('recording',phase==='recording');
 $('play').disabled=$('scrub').disabled=data.length<7||phase==='recording';$('csv').disabled=data.length<7||phase==='recording';$('play').textContent=playing?'一時停止':'再生';
 $('scrub').max=data.at(-1)?.t??6;
}
function render(){
 const point=atTime(data,current);if(phase!=='recording'&&point)target=clampHeight(point.raw);
 placeBall(target);numbers(point);$('time').innerHTML=current.toFixed(2)+' <small>s</small>';$('scrubTime').textContent=current.toFixed(2)+' s';controls();$('scrub').value=current;const plotted=phase==='recording'?(current<.60?[]:data.filter(p=>p.t<=current-.30)):data;const graphTime=phase==='recording'?(plotted.at(-1)?.t??0):current;drawGraphs(plotted,graphTime,phase==='recording');
}
function startRecording(){
 playing=false;examplePlaying=false;phase='recording';samples=[{t:0,p:target}];data=analyze(samples);current=0;started=performance.now();nextSample=DT;lastDraw=0;
 $('message').textContent='記録中です。指を離しても時間は進みます。「記録停止」で終了します（最大5秒）。';render();
}
function stopRecording(reason='記録を停止しました。再生・時刻スライダーで3つのグラフを見比べられます。'){
 if(phase!=='recording')return;phase='stopped';data=analyze(samples);current=data.at(-1)?.t??0;$('message').textContent=reason;render();
}
function clear(){samples=[];data=[];phase='ready';current=0;target=INITIAL_HEIGHT;playing=false;examplePlaying=false;drag=null;$('message').textContent='ボールを動かし始めると記録が始まります。静止時間を先に記録する場合は「記録開始」を押してください。';render();}
$('record').onclick=()=>{if(phase==='recording')stopRecording();else startRecording();};$('clear').onclick=clear;
$('example').onclick=()=>{samples=standingExample();data=analyze(samples);phase='stopped';current=0;target=samples[0].p;playing=true;examplePlaying=true;playbackOffset=0;playbackStart=performance.now();$('message').textContent='立ち上がりの例：1秒静止、3秒で上昇、その後1秒静止。加速度の＋の山と−の谷を見てみよう。';render();};
$('squatExample').onclick=()=>{samples=squattingExample();data=analyze(samples);phase='stopped';current=0;target=samples[0].p;playing=true;examplePlaying=true;playbackOffset=0;playbackStart=performance.now();$('message').textContent='しゃがみ込みの例：1秒静止、3秒で下降、その後1秒静止。速度は負、加速度は−の谷から＋の山に変わります。';render();};
$('play').onclick=()=>{if(data.length<7||phase==='recording')return;if(playing){playing=false;}else{if(current>=data.at(-1).t)current=0;playing=true;examplePlaying=false;playbackOffset=current;playbackStart=performance.now();}render();};
$('scrub').addEventListener('input',()=>{if(phase==='recording')return;playing=false;current=Math.min(data.at(-1)?.t??0,$('scrub').valueAsNumber);render();});
track.addEventListener('pointerdown',e=>{
 if(e.button!==0)return;if(phase==='stopped'){$('message').textContent='記録は保存されています。「新しく記録」または「クリア」で次の動作を記録できます。';return;}
 drag={id:e.pointerId,y:e.clientY,height:target};track.setPointerCapture(e.pointerId);ball.focus({preventScroll:true});e.preventDefault();
});
track.addEventListener('pointermove',e=>{if(!drag||drag.id!==e.pointerId)return;const delta=e.clientY-drag.y;if(phase==='ready'&&Math.abs(delta)<2)return;if(phase==='ready')startRecording();if(phase!=='recording')return;target=clampHeight(drag.height-delta/(track.clientHeight-52));placeBall(target);$('position').textContent=format(target);e.preventDefault();});
function release(e){if(drag?.id!==e.pointerId)return;drag=null;if(track.hasPointerCapture(e.pointerId))track.releasePointerCapture(e.pointerId);}
track.addEventListener('pointerup',release);track.addEventListener('pointercancel',release);track.addEventListener('lostpointercapture',e=>{if(drag?.id===e.pointerId)drag=null;});
ball.addEventListener('keydown',e=>{if(!['ArrowUp','ArrowDown'].includes(e.key))return;e.preventDefault();if(phase==='stopped'){$('message').textContent='「新しく記録」または「クリア」で次の動作を記録できます。';return;}if(phase==='ready')startRecording();target=clampHeight(target+(e.key==='ArrowUp'?.02:-.02));placeBall(target);});
$('csv').onclick=()=>{if(samples.length<7)return;const url=URL.createObjectURL(new Blob([makeCsv(samples,data)],{type:'text/csv;charset=utf-8'}));const a=document.createElement('a');a.href=url;a.download='position-velocity-acceleration.csv';a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);};
document.addEventListener('visibilitychange',()=>{if(!document.hidden)return;if(phase==='recording')stopRecording('画面を離れたため記録を停止しました。記録したデータはそのまま残っています。');playing=false;drag=null;controls();});
function frame(timestamp){
 if(phase==='recording'){
  const elapsed=Math.min(MAX_TIME,Math.max(0,(timestamp-started)/1000));
  while(nextSample<=elapsed+1e-8){samples.push({t:Number(nextSample.toFixed(6)),p:target});nextSample+=DT;}
  current=samples.at(-1).t;
  if(timestamp-lastDraw>=32){data=analyze(samples);render();lastDraw=timestamp;}
  if(elapsed>=MAX_TIME)stopRecording('5秒の記録が終了しました。再生・CSV保存・新しい記録に進めます。');
 }else if(playing){
  current=Math.min(data.at(-1).t,playbackOffset+(timestamp-playbackStart)/1000);
  if(timestamp-lastDraw>=40||current>=data.at(-1).t){render();lastDraw=timestamp;}
  if(current>=data.at(-1).t){playing=false;controls();}
 }
 requestAnimationFrame(frame);
}
const observer=new ResizeObserver(()=>render());observer.observe(track);for(const id of ['positionGraph','velocityGraph','accelerationGraph'])observer.observe($(id));
clear();requestAnimationFrame(frame);
