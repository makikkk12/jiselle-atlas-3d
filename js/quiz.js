/* Quiz: name the cell or name the sample, from 3D microscope views only.
   Uses the explorer's 3D stage; ui.js calls QUIZ.enter() / QUIZ.leave() when the Quiz tab opens or closes. */
import {D} from './data/specimens.js';

const $=s=>document.querySelector(s),esc=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const N=20,app=$('#explore'),head=$('#qhead'),body=$('#qbody');
const rand=a=>a[Math.random()*a.length|0];
const shuffle=a=>{a=[...a];for(let i=a.length-1;i>0;i--){const j=Math.random()*(i+1)|0;[a[i],a[j]]=[a[j],a[i]]}return a};

/* ---------- question pools ---------- */
/* Name the cell: every blood-cell model and variant. Red-cell variants that repeat an inclusion model are left out. */
const cellName=(d,v)=>d.v.length<2?d.n:d.id==='rbc'||d.id==='rbc-inclusions'?v.n:d.id==='blast'?(/auer/i.test(v.n)?'Myeloblast with Auer rod':'Myeloblast'):v.n+' '+d.n.toLowerCase();
const CELL=[];
for(const d of D)if(d.cell)d.v.forEach((v,vi)=>{if(d.id==='rbc'&&['Howell–Jolly body','Basophilic stippling','Malaria ring'].includes(v.n))return;CELL.push({d,vi,name:cellName(d,v),fam:d.id==='rbc'||d.id==='rbc-inclusions'?'red':'white'})});

/* Name the sample: a body fluid's microscope field, never the tube.
   Only fluids whose samples the microscope really separates: crystals, wet-mount organisms, bacteria and pus cells,
   red cells, fat. Left out: amniotic, gastric, stool and others whose samples differ by color, not by what is in the field. */
const LOOK_IDS=['urine','csf','synovial','pleural','peritoneal','pericardial','sputum','vaginal','bal','pus','bile','urine-sediment'];
/* Told apart by tube-to-tube clearing and supernatant color, never by the microscope: never offered against each other. */
const SAME=[['csf','Traumatic tap','Subarachnoid bleed','Xanthochromic']];
/* Recognized by color or dipstick, not by the field: never asked and never offered. */
const NOT_MICRO={peritoneal:['Green / bile'],urine:['Brown / cola']};
const skipV=(d,v)=>(NOT_MICRO[d.id]||[]).includes(v.n);
/* Samples whose fields hold the same things (e.g. clear and pale urine) are never offered against each other. */
const field=(d,v)=>(v.micro||d.micro||[]).filter(m=>m[1]>0).map(m=>m[0]).sort().join();
const alike=(d,a,b)=>field(d,a)===field(d,b)||SAME.some(g=>g[0]===d.id&&g.includes(a.n)&&g.includes(b.n));
const LOOK=[];
for(const d of D)if(LOOK_IDS.includes(d.id))d.v.forEach((v,vi)=>{if(!field(d,v)||skipV(d,v))return;const others=d.v.filter((w,wi)=>wi!==vi&&field(d,w)&&!skipV(d,w)&&!alike(d,v,w));if(others.length)LOOK.push({d,vi,others})});

/* ---------- state ---------- */
const MODES=[
 {id:'mixed',t:'Mixed',s:'Cells and samples together.'},
 {id:'cell',t:'Name the cell',s:'A blood cell or red-cell finding appears in 3D. Pick its name.'},
 {id:'look',t:'Name the sample',s:'A body fluid under the microscope, like gout joint fluid or bacterial vaginosis. Pick which sample it is.'}];
let R=null,active=false;
const best=m=>{try{return localStorage.getItem('jq-best'+N+'-'+m)}catch(e){return null}};
const setBest=(m,v)=>{try{if(+(best(m)||-1)<v)localStorage.setItem('jq-best'+N+'-'+m,v)}catch(e){}};
/* Questions already asked, kept on this device so the next round brings new ones.
   When every question of a kind has been asked, that kind starts over. */
const seen=new Set((()=>{try{return JSON.parse(localStorage.getItem('jq-seen'))||[]}catch(e){return []}})());
const saveSeen=()=>{try{localStorage.setItem('jq-seen',JSON.stringify([...seen]))}catch(e){}};
/* The last round's questions are avoided too, so back-to-back rounds share as few as the pool size allows. */
const loadLast=()=>{try{return new Set(JSON.parse(localStorage.getItem('jq-last'))||[])}catch(e){return new Set()}};
function pick(pool,k){const open=shuffle(pool).filter(x=>!R.used.has(k(x)));let fresh=open.filter(x=>!seen.has(k(x))&&!R.prev.has(k(x)));
 if(!fresh.length){pool.forEach(x=>{if(!R.used.has(k(x)))seen.delete(k(x))});fresh=open.filter(x=>!R.prev.has(k(x)));if(!fresh.length)fresh=open}
 const it=fresh[0]||rand(pool);R.used.add(k(it));seen.add(k(it));saveSeen();try{localStorage.setItem('jq-last',JSON.stringify([...R.used]))}catch(e){}return it}
const view=()=>window.view3d;
const where=q=>{const v=q.d.v[q.vi];return q.d.n+(q.d.v.length>1?' · '+v.n:'')};
/* Cells are asked on the stained slide, the way they look under the microscope; after answering,
   the 3D model can be opened for comparison. */
function show(q,m){view()?.show(q.d,q.d.v[q.vi],{mode:m||(q.t==='cell'?'smear':'micro'),spin:window.SPECUI.st.spin})}
/* While a question is open, hovering or tapping the model shows no names: they would give the answer away. */
function lock(on){if(view())view().quiz=on?{tips:false,onTap:()=>false}:{tips:true,onTap:null}}
function idle(on){app.classList.toggle('qidle',on);if(on){view()?.hideTip();lock(true)}}

/* ---------- start and results screens ---------- */
function menu(){idle(true);R=null;head.innerHTML='';
 body.innerHTML=`<div class="qstart"><h1>Quiz yourself</h1><p>${N} questions on 3D microscope views. Only answers right on the first try count.</p>
 <div class="qmodes">${MODES.map(m=>`<button data-qmode="${m.id}"><b>${esc(m.t)}</b><span>${esc(m.s)}</span>${best(m.id)!==null?`<em>Best: ${best(m.id)} / ${N}</em>`:''}</button>`).join('')}</div></div>`}

function start(mode){
 const types=mode==='mixed'?shuffle([...Array(N/2).fill('cell'),...Array(N/2).fill('look')]):Array(N).fill(mode);
 R={mode,types,qs:[],i:0,score:0,used:new Set(),prev:loadLast()};ask()}

function finish(){idle(true);R.done=true;if(R.score===N)setTimeout(()=>confetti(null,220),250);setBest(R.mode,R.score);const m=MODES.find(x=>x.id===R.mode);
 head.innerHTML='';
 body.innerHTML=`<div class="qstart qend"><h1>You scored ${R.score} of ${N}</h1><p>${esc(m.t)} · ${R.score===N?'Perfect round.':R.score>=N*.7?'Nice work.':'Review the ones you missed, then try again.'}</p>
 <ol class="qres">${R.qs.map(q=>`<li class="${q.ok?'ok':'no'}"><span aria-label="${q.ok?'Correct':'Missed'}">${q.ok?'✓':'✗'}</span><div><b>${esc(q.answer)}</b><small>${esc(where(q))}</small></div><button data-go="${q.d.id}:${q.vi}:${q.t==='cell'?'smear':'micro'}">Show it</button></li>`).join('')}</ol>
 <div class="qact"><button class="qbtn pri" data-qmode="${R.mode}">Play again</button><button class="qbtn" data-qmenu>Choose another quiz</button></div></div>`}

/* ---------- questions ---------- */
function make(t){
 if(t==='cell'){const it=pick(CELL,c=>'c:'+c.name);
  const wrong=shuffle([...new Set(CELL.filter(c=>c.fam===it.fam&&c.name!==it.name).map(c=>c.name))]).slice(0,3);
  return{t,d:it.d,vi:it.vi,answer:it.name,opts:shuffle([it.name,...wrong]),q:it.fam==='red'?'Which red-cell finding is this?':'Which cell is this?'}}
 const it=pick(LOOK,l=>'l:'+l.d.id+':'+l.vi);const v=it.d.v[it.vi];
 return{t,d:it.d,vi:it.vi,answer:v.n,opts:shuffle([v.n,...shuffle(it.others).slice(0,3).map(w=>w.n)]),q:it.d.atlas?'Urine sediment: which group is this?':it.d.n+' under the microscope: which sample is this?'}}

function ask(){if(!view()){body.innerHTML='<p class="qfeed">The 3D lab is still loading — try again in a moment.</p>';return}
 idle(false);let q=R.qs[R.i];if(!q){q=make(R.types[R.i]);R.qs[R.i]=q}q.v3=false;show(q);lock(!q.done);
 head.innerHTML=`<div class="qtop"><span>Question ${R.i+1} of ${N}</span><span>Score ${R.score}</span><button class="qquit" data-qmenu>End quiz</button></div>
 <div class="qbar"><i style="width:${R.i/N*100}%"></i></div>
 <h1 class="qq">${esc(q.q)}</h1>
 <p class="qctx">${q.t==='cell'?'Wright-stained slide. The cell in question is in the middle of the field — zoom in before you answer.':'Drag to rotate and zoom in before you answer.'}</p>`;
 body.innerHTML=`<div class="qopts">${q.opts.map((o,j)=>`<button data-qa="${j}"><kbd>${j+1}</kbd>${esc(o)}</button>`).join('')}</div>
 <p class="qfeed" id="qfeed" aria-live="polite"></p>
 <div class="qact">${q.t==='cell'?`<button class="qbtn" data-q3d hidden>See the 3D model</button>`:''}<button class="qbtn pri" data-qnext hidden>${R.i===N-1?'See results':'Next question'} →</button></div>`}

const why=q=>{const v=q.d.v[q.vi];const n=v.note||q.d.sub;return n?`<small>${esc(n)}</small>`:''};

/* Confetti burst from an element (the correct answer). Skipped when the device asks for reduced motion. */
const CONF=['#c3929e','#7255a7','#e27852','#f2c94c','#6f78bb','#f7a8c4','#4fb59a'];
function confetti(from,n=90){if(matchMedia('(prefers-reduced-motion: reduce)').matches)return;
 const c=document.createElement('canvas'),x=c.getContext('2d'),dpr=Math.min(2,devicePixelRatio||1),W=innerWidth,H=innerHeight;
 c.width=W*dpr;c.height=H*dpr;c.setAttribute('aria-hidden','true');c.style.cssText='position:fixed;inset:0;width:100%;height:100%;pointer-events:none;z-index:9999';document.body.appendChild(c);x.scale(dpr,dpr);
 const r=from?from.getBoundingClientRect():{left:W/2-1,top:H/2,width:2,height:0},ox=r.left+r.width/2,oy=r.top+r.height/2;
 const P=Array.from({length:n},()=>{const a=-Math.PI/2+(Math.random()-.5)*Math.PI*.9,v=6+Math.random()*9;
  return{x:ox+(Math.random()-.5)*r.width*.6,y:oy,vx:Math.cos(a)*v,vy:Math.sin(a)*v,w:5+Math.random()*6,h:3+Math.random()*4,rot:Math.random()*6,vr:(Math.random()-.5)*.4,c:CONF[Math.random()*CONF.length|0],round:Math.random()<.3}});
 const t0=performance.now();(function tick(t){const e=t-t0;x.clearRect(0,0,W,H);
  for(const p of P){p.vy+=.32;p.vx*=.985;p.vy*=.985;p.x+=p.vx;p.y+=p.vy;p.rot+=p.vr;x.save();x.globalAlpha=Math.max(0,1-e/1800);x.translate(p.x,p.y);x.rotate(p.rot);x.fillStyle=p.c;
   if(p.round){x.beginPath();x.arc(0,0,p.h*.8,0,Math.PI*2);x.fill()}else x.fillRect(-p.w/2,-p.h/2,p.w,p.h*Math.abs(Math.cos(p.rot*2)));x.restore()}
  if(e<1800)requestAnimationFrame(tick);else c.remove()})(t0)}
function choose(j){const q=R.qs[R.i];if(!q||q.done)return;const ok=q.opts[j]===q.answer;q.done=true;q.ok=ok;if(ok)R.score++;
 document.querySelectorAll('.qopts button').forEach((b,k)=>{b.disabled=true;if(q.opts[k]===q.answer)b.classList.add('ok');else if(k===j)b.classList.add('no')});
 if(ok)confetti(document.querySelectorAll('.qopts button')[j]);
 const f=$('#qfeed');f.className='qfeed '+(ok?'ok':'no');
 f.innerHTML=(ok?'<b>Correct.</b> ':`<b>Not quite.</b> This is <b>${esc(q.answer)}</b>. `)+why(q)+'<small>Tap parts of the model to see their names.</small>';
 lock(false);$('[data-qnext]').hidden=false;const b3=$('[data-q3d]');if(b3)b3.hidden=false;$('.qtop span:nth-child(2)').textContent='Score '+R.score;$('[data-qnext]').focus({preventScroll:true})}

function next(){if(!R)return;view()?.hideTip();R.i++;if(R.i>=N)finish();else{ask();scrollTo({top:0})}}

/* ---------- events ---------- */
document.addEventListener('click',e=>{if(!active)return;const b=e.target.closest('button');if(!b)return;
 if(b.dataset.qmode){start(b.dataset.qmode);scrollTo({top:0})}else if(b.hasAttribute('data-qmenu'))menu();else if(b.dataset.qa)choose(+b.dataset.qa);else if(b.hasAttribute('data-qnext'))next();
 else if(b.hasAttribute('data-q3d')){const q=R&&R.qs[R.i];if(!q)return;q.v3=!q.v3;show(q,q.v3?'micro':'smear');b.textContent=q.v3?'Back to the slide':'See the 3D model'}});
addEventListener('keydown',e=>{if(!active||!R||R.done||e.target.matches('input')||e.ctrlKey||e.metaKey||e.altKey)return;const q=R.qs[R.i];if(!q)return;
 if(/^[1-4]$/.test(e.key)&&!q.done)choose(+e.key-1);else if((e.key==='Enter'||e.key==='ArrowRight')&&q.done&&!e.target.closest('button')){e.preventDefault();next()}});

window.QUIZ={enter(){active=true;if(R&&!R.done)ask();else menu()},leave(){active=false;app.classList.remove('qidle');if(view()){view().quiz=null;view().hideTip()}}};
/* Opened straight on #quiz: ui.js switched pages before this module loaded. */
if(app.classList.contains('quizzing'))window.QUIZ.enter();
