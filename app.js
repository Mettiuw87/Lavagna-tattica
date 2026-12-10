const $=id=>document.getElementById(id), v=$('v'), cv=$('cv'), g=cv.getContext('2d');
let items=[], history=[], sel=null, tool='sel', draft=null, drag=null, busy=false, inT=0, outT=null, textPos=null;
const msg=s=>$('msg').textContent=s;
const snap=()=>{history.push(JSON.stringify(items)); if(history.length>50)history.shift();};

// Each point is {k:[[t,x,y],...]}: position is interpolated between keyframes
function at(p,t){const k=p.k; if(t<=k[0][0])return {x:k[0][1],y:k[0][2]};
  for(let i=1;i<k.length;i++) if(t<=k[i][0]){const a=k[i-1],b=k[i],f=(t-a[0])/(b[0]-a[0]||1);return {x:a[1]+(b[1]-a[1])*f,y:a[2]+(b[2]-a[2])*f};}
  const l=k[k.length-1]; return {x:l[1],y:l[2]};}
function setKey(p,t,x,y){const i=p.k.findIndex(a=>Math.abs(a[0]-t)<0.02); if(i>=0)p.k[i]=[t,x,y]; else{p.k.push([t,x,y]);p.k.sort((a,b)=>a[0]-b[0]);}}
// drawings show on their own pause point; tracked ones also stay while following
const visible=(it,t)=>Math.abs(t-it.t0)<0.06||(it.tracked&&t>it.t0&&t<=it.t0+it.dur);
const stopTimes=()=>[...new Set(items.map(i=>i.t0))].sort((a,b)=>a-b);
const anchor=()=>stopTimes().find(s=>Math.abs(s-v.currentTime)<0.06)??v.currentTime;
const unit=()=>cv.width/1280;

function ring(x,y,r,c,u){g.save();g.lineWidth=4*u;g.strokeStyle=c;g.fillStyle=c+'40';g.beginPath();g.ellipse(x,y,r,r*0.45,0,0,7);g.fill();g.stroke();g.restore();}
function drawItem(it,t,mark){const P=it.pts.map(p=>at(p,t)),c=it.color,u=unit()*(it.s||1),rr=it.r*(it.s||1);g.save();g.strokeStyle=c;g.fillStyle=c;g.lineWidth=5*u;g.lineJoin=g.lineCap='round';
  if(it.type==='circle')ring(P[0].x,P[0].y,rr,c,u);
  if(it.type==='line'){g.beginPath();P.forEach((p,i)=>i?g.lineTo(p.x,p.y):g.moveTo(p.x,p.y));g.stroke();P.forEach(p=>ring(p.x,p.y,rr,c,u));}
  if(it.type==='zone'){g.beginPath();P.forEach((p,i)=>i?g.lineTo(p.x,p.y):g.moveTo(p.x,p.y));g.closePath();g.globalAlpha=0.3;g.fill();g.globalAlpha=1;g.stroke();}
  if(it.type==='arrow'&&P[1]){const [a,b]=P,an=Math.atan2(b.y-a.y,b.x-a.x),h=24*u;g.beginPath();g.moveTo(a.x,a.y);g.lineTo(b.x-Math.cos(an)*h*0.7,b.y-Math.sin(an)*h*0.7);g.stroke();
    g.beginPath();g.moveTo(b.x,b.y);g.lineTo(b.x-h*Math.cos(an-0.45),b.y-h*Math.sin(an-0.45));g.lineTo(b.x-h*Math.cos(an+0.45),b.y-h*Math.sin(an+0.45));g.closePath();g.fill();}
  if(it.type==='text'){g.font=`bold ${30*u}px -apple-system,sans-serif`;const w=g.measureText(it.text).width,p=P[0];g.fillStyle='rgba(0,0,0,.7)';g.fillRect(p.x-8*u,p.y-30*u,w+16*u,42*u);g.fillStyle=c;g.fillText(it.text,p.x,p.y);}
  if(mark){g.fillStyle='#fff';P.forEach(p=>{g.beginPath();g.arc(p.x,p.y,5*u,0,7);g.fill();});}
  g.restore();}
function render(overlay=true){const t=v.currentTime;if(v.readyState<2)return;g.drawImage(v,0,0,cv.width,cv.height);
  items.forEach(it=>{if(visible(it,t))drawItem(it,t,overlay&&it===sel);});
  if(draft&&overlay){const d={...draft,t0:t,dur:1};drawItem(d,t,true);}
}
let prev=0;
function loop(){if(!busy){
  // while working: stop on every pause point, play resumes
  if(!v.paused&&!rec){const s=stopTimes().find(s=>s>prev+0.001&&s<=v.currentTime);if(s!==undefined){v.pause();v.currentTime=s;}}
  prev=v.currentTime;render(!rec);if(v.duration){$('seek').value=v.currentTime/v.duration;$('time').textContent=v.currentTime.toFixed(1)+' / '+v.duration.toFixed(1)+' s';}$('play').textContent=v.paused?'▶︎':'❚❚';}requestAnimationFrame(loop);}

$('file').onchange=e=>{const f=e.target.files[0];if(!f)return;items=[];history=[];sel=draft=null;inT=0;outT=null;$('range').textContent='tutto';
  v.src=URL.createObjectURL(f);v.onloadeddata=()=>{v.currentTime=0.001;const s=Math.min(1,1280/v.videoWidth);cv.width=Math.round(v.videoWidth*s);cv.height=Math.round(v.videoHeight*s);msg('Video caricato. Metti in pausa e disegna.');};
  v.onerror=()=>msg('Formato non supportato: converti il video in MP4 (H.264).');e.target.value='';};

function setTool(t){finish();tool=t;document.querySelectorAll('[data-t]').forEach(b=>b.classList.toggle('on',b.dataset.t===t));
  msg({sel:'Clicca un disegno per selezionarlo, trascina un punto per spostarlo.',circle:'Clicca ai piedi del giocatore. Trascina per cambiare la dimensione.',line:'Clicca i giocatori uno a uno, poi Invio o doppio clic.',arrow:'Trascina dalla partenza all’arrivo.',zone:'Clicca i vertici, poi Invio o doppio clic.',text:'Clicca dove vuoi il testo.'}[t]);}
document.querySelectorAll('[data-t]').forEach(b=>b.onclick=()=>setTool(b.dataset.t));
const pos=e=>{const r=cv.getBoundingClientRect();return {x:(e.clientX-r.left)*cv.width/r.width,y:(e.clientY-r.top)*cv.height/r.height};};
const mk=(type,pts,t=anchor())=>({type,s:+$('size').value,color:$('color').value,t0:t,dur:+$('dur').value||4,r:34*unit(),pts:pts.map(p=>({k:[[t,p.x,p.y]]}))});
function add(it){snap();items.push(it);sel=it;}
function finish(){if(!draft)return;const min=draft.type==='zone'?3:2;
  if(draft.pts.length>=min){const t=v.currentTime;add(mk(draft.type,draft.pts.map(p=>at(p,t))));}draft=null;}
function hit(p){const t=v.currentTime,R=26*unit();
  for(let i=items.length-1;i>=0;i--){const it=items[i];if(!visible(it,t))continue;const P=it.pts.map(q=>at(q,t)),z=it.s||1,Rr=['circle','line'].includes(it.type)?Math.max(R,it.r*z):R;
    const n=P.findIndex(q=>Math.hypot(q.x-p.x,q.y-p.y)<Rr);if(n>=0)return {it,n};
    if(it.type==='text'&&p.x>P[0].x-10&&p.x<P[0].x+it.text.length*18*unit()*z&&Math.abs(p.y-P[0].y+8*z)<28*unit()*z)return {it,n:0};
    for(let j=1;j<P.length;j++){const a=P[j-1],b=P[j],dx=b.x-a.x,dy=b.y-a.y,f=Math.max(0,Math.min(1,((p.x-a.x)*dx+(p.y-a.y)*dy)/(dx*dx+dy*dy||1)));
      if(Math.hypot(a.x+f*dx-p.x,a.y+f*dy-p.y)<R*0.6)return {it,n:-1};}}
  return null;}
cv.onmousedown=e=>{if(busy)return;v.pause();const p=pos(e),t=v.currentTime;
  if(tool==='sel'){const h=hit(p);sel=h?h.it:null;if(h){snap();drag={mode:'move',n:h.n,last:p};$('dur').value=sel.dur;$('size').value=sel.s||1;$('color').value=sel.color;}return;}
  if(tool==='circle'){add(mk('circle',[p]));drag={mode:'size',c:p};}
  if(tool==='arrow'){draft=mk('arrow',[p,p]);drag={mode:'arrow'};}
  if(tool==='line'||tool==='zone'){if(!draft)draft=mk(tool,[]);const last=draft.pts[draft.pts.length-1];
    if(!last||Math.hypot(at(last,t).x-p.x,at(last,t).y-p.y)>8)draft.pts.push({k:[[t,p.x,p.y]]});}
  if(tool==='text'){e.preventDefault();textPos=p;const i=$('txt');i.style.display='block';i.style.left=e.clientX+'px';i.style.top=(e.clientY-$('stage').offsetTop-15)+'px';i.value='';i.focus();}};
cv.ondblclick=()=>finish();
window.onmousemove=e=>{if(!drag)return;const p=pos(e),t=v.currentTime;
  if(drag.mode==='size'){const d=Math.hypot(p.x-drag.c.x,p.y-drag.c.y);if(d>12)sel.r=d;}
  if(drag.mode==='arrow')draft.pts[1]={k:[[t,p.x,p.y]]};
  if(drag.mode==='move'){const dx=p.x-drag.last.x,dy=p.y-drag.last.y;sel.pts.forEach((q,i)=>{if(drag.n<0||drag.n===i){const a=at(q,t);setKey(q,t,a.x+dx,a.y+dy);}});drag.last=p;}};
window.onmouseup=()=>{if(drag&&drag.mode==='arrow'){const a=at(draft.pts[0],v.currentTime),b=at(draft.pts[1],v.currentTime);if(Math.hypot(a.x-b.x,a.y-b.y)>15)finish();else draft=null;}drag=null;};
$('txt').onkeydown=e=>{if(e.key==='Enter'){const s=e.target.value.trim();if(s){const it=mk('text',[textPos]);it.text=s;add(it);}e.target.style.display='none';e.target.blur();}if(e.key==='Escape'){e.target.style.display='none';e.target.blur();}e.stopPropagation();};
$('dur').onchange=()=>{if(sel){snap();sel.dur=+$('dur').value||4;}};
let sizing=false;
$('size').oninput=()=>{if(sel){if(!sizing){snap();sizing=true;}sel.s=+$('size').value;}};
$('size').onchange=()=>{sizing=false;$('size').blur();};
cv.onwheel=e=>{if(!sel||busy)return;e.preventDefault();sel.s=Math.max(0.4,Math.min(3,(sel.s||1)*(e.deltaY<0?1.04:0.96)));$('size').value=sel.s;};
$('color').onchange=()=>{if(sel){snap();sel.color=$('color').value;}};
$('del').onclick=()=>{if(sel){snap();items=items.filter(i=>i!==sel);sel=null;}};
$('undo').onclick=()=>{if(history.length){items=JSON.parse(history.pop());sel=draft=null;}};

// ---- Tracking: template matching on colour, search around the predicted position ----
const seekTo=t=>new Promise(r=>{if(Math.abs(v.currentTime-t)<0.001)return r();v.onseeked=()=>{v.onseeked=null;r();};v.currentTime=t;});
const work=document.createElement('canvas'),wg=work.getContext('2d',{willReadFrequently:true});
function grab(){work.width=cv.width;work.height=cv.height;wg.drawImage(v,0,0,cv.width,cv.height);return wg.getImageData(0,0,cv.width,cv.height);}
function patch(img,x,y,hw,hh){const o=[];for(let j=-hh;j<=hh;j+=2)for(let i=-hw;i<=hw;i+=2){const X=Math.max(0,Math.min(img.width-1,Math.round(x)+i)),Y=Math.max(0,Math.min(img.height-1,Math.round(y)+j)),k=(Y*img.width+X)*4;o.push(img.data[k],img.data[k+1],img.data[k+2]);}return o;}
function match(img,tpl,x,y,hw,hh,R){let best=1e12,bx=x,by=y;
  const score=(cx,cy)=>{const q=patch(img,cx,cy,hw,hh);let s=0;for(let i=0;i<q.length;i++)s+=Math.abs(q[i]-tpl[i]);return s/q.length+Math.hypot(cx-x,cy-y)*0.25;};
  for(let dy=-R;dy<=R;dy+=3)for(let dx=-R;dx<=R;dx+=3){const s=score(x+dx,y+dy);if(s<best){best=s;bx=x+dx;by=y+dy;}}
  const cx=bx,cy=by;for(let dy=-2;dy<=2;dy++)for(let dx=-2;dx<=2;dx++){const s=score(cx+dx,cy+dy);if(s<best){best=s;bx=cx+dx;by=cy+dy;}}
  return {x:bx,y:by,s:best};}
let stop=false;
async function follow(){
  if(busy){stop=true;return;}
  if(!sel||!['circle','line'].includes(sel.type))return msg('Seleziona prima un cerchio o una linea di uomini.');
  v.pause();busy=true;stop=false;snap();sel.tracked=true;$('follow').textContent='Ferma';
  const t0=v.currentTime,end=Math.min(sel.t0+sel.dur,v.duration-0.05),u=unit(),hw=Math.round(14*u),hh=Math.round(30*u),R=Math.round(30*u),dt=1/12.5;
  await seekTo(t0);let img=grab();
  const start=sel.pts.map(p=>at(p,t0));
  const state=sel.pts.map((p,i)=>{const a=start[i];p.k=p.k.filter(k=>k[0]<t0-0.02);p.k.push([t0,a.x,a.y]);return {p,x:a.x,y:a.y,vx:0,vy:0,tpl:patch(img,a.x,a.y-hh,hw,hh),lost:false};});
  for(let t=t0+dt;t<=end&&!stop;t+=dt){
    await seekTo(t);img=grab();
    for(const s of state){if(s.lost)continue;const m=match(img,s.tpl,s.x+s.vx,s.y+s.vy-hh,hw,hh,R);
      if(m.s>60){s.lost=true;msg('Bersaglio perso a '+t.toFixed(1)+' s: trascina il cerchio e premi di nuovo Segui.');continue;}
      const ny=m.y+hh;s.vx=(m.x-s.x)*0.6;s.vy=(ny-s.y)*0.6;s.x=m.x;s.y=ny;s.p.k.push([t,s.x,s.y]);
      if(m.s<25){const q=patch(img,s.x,s.y-hh,hw,hh);s.tpl=s.tpl.map((a,i)=>a*0.9+q[i]*0.1);}}
    render(false);msg('Seguo… '+t.toFixed(1)+' s');
    if(state.every(s=>s.lost))break;
  }
  const lost=state.some(s=>s.lost);await seekTo(t0);busy=false;$('follow').textContent="Segui l'uomo";
  if(lost)msg('Giocatore perso in un punto: vai lì, trascina il cerchio e ripremi Segui.');else msg('Fatto. Premi ▶︎ per controllare. Se sbaglia: fermati, trascina il cerchio, ripremi Segui.');}
$('follow').onclick=follow;

$('play').onclick=()=>{if(!busy)v.paused?v.play():v.pause();};
const step=d=>{v.pause();v.currentTime=Math.max(0,v.currentTime+d);};
$('back').onclick=()=>step(-0.04);$('fwd').onclick=()=>step(0.04);
$('seek').oninput=e=>{if(!busy&&v.duration){finish();v.currentTime=e.target.value*v.duration;}};
const showRange=()=>$('range').textContent=inT.toFixed(1)+' → '+(outT??v.duration).toFixed(1)+' s';
$('in').onclick=()=>{inT=v.currentTime;if(outT!==null&&outT<=inT)outT=null;showRange();};
$('out').onclick=()=>{outT=v.currentTime;if(outT<=inT)inT=0;showRange();};
function save(blob,name){const a=document.createElement('a');a.href=URL.createObjectURL(blob);a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(a.href),10000);}
$('png').onclick=()=>{render(false);cv.toBlob(b=>save(b,'tattica.png'));};
let rec=null;
const wait=ms=>new Promise(r=>setTimeout(r,ms));
async function playUntil(t){if(t-v.currentTime>0.06){await v.play();while(v.currentTime<t&&!v.ended)await wait(15);v.pause();}await seekTo(Math.min(t,v.duration));}
$('exp').onclick=async()=>{if(!v.duration||busy||rec)return;finish();v.pause();sel=null;
  const end=outT??v.duration,hold=(+$('hold').value||4)*1000;await seekTo(inT);
  const type=['video/mp4;codecs=avc1','video/mp4','video/webm;codecs=vp8','video/webm'].find(x=>MediaRecorder.isTypeSupported(x));
  const stream=cv.captureStream(25);try{v.captureStream().getAudioTracks().forEach(a=>stream.addTrack(a));}catch(e){}
  const chunks=[];rec=new MediaRecorder(stream,{mimeType:type,videoBitsPerSecond:5e6});
  rec.ondataavailable=e=>chunks.push(e.data);
  rec.onstop=()=>{save(new Blob(chunks,{type}),'tattica.'+(type.includes('mp4')?'mp4':'webm'));rec=null;msg('Video esportato.');};
  render(false);rec.start();msg('Esportazione in tempo reale: non toccare nulla…');
  for(const s of stopTimes().filter(s=>s>=inT-0.06&&s<=end+0.06)){await playUntil(s);await wait(hold);}
  await playUntil(end);rec.stop();};

window.onkeydown=e=>{if(e.target.id==='txt')return;
  if(e.code==='Space'){e.preventDefault();$('play').click();}
  else if(e.key==='Enter')finish();else if(e.key==='Escape'){draft=null;sel=null;}
  else if(e.key==='Backspace'||e.key==='Delete')$('del').click();
  else if((e.metaKey||e.ctrlKey)&&e.key==='z')$('undo').click();
  else if(e.key==='ArrowLeft'){e.preventDefault();step(-0.04);}else if(e.key==='ArrowRight'){e.preventDefault();step(0.04);}
  else{const t={v:'sel',c:'circle',l:'line',f:'arrow',z:'zone',t:'text'}[e.key.toLowerCase()];if(t)setTool(t);}};
loop();
