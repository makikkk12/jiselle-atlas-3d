/* Quiz: name the cell, name the appearance, or find and tap a named part on the 3D model.
   Uses the explorer's 3D stage; ui.js calls QUIZ.enter() / QUIZ.leave() when the Quiz tab opens or closes. */
import {D} from './data/specimens.js';

const $=s=>document.querySelector(s),esc=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const N=10,app=$('#explore'),head=$('#qhead'),body=$('#qbody');
const rand=a=>a[Math.random()*a.length|0];
const shuffle=a=>{a=[...a];for(let i=a.length-1;i>0;i--){const j=Math.random()*(i+1)|0;[a[i],a[j]]=[a[j],a[i]]}return a};
const modesOf=d=>d.cell||d.atlas?['micro']:d.box==='rack'?['spec']:((d.micro&&d.micro.length)||d.v.some(v=>v.micro&&v.micro.length))?['spec','micro']:['spec'];
/* Part labels carry a short name and a description: "Auer rod — fused granules…", "Buffy coat: white cells…". Keep the name. */
const clean=s=>String(s).split(' — ')[0].split(': ')[0].replace(/\s*\((?:≈|<|~|for size)[^)]*\)/g,'').trim();
const key=s=>clean(s).toLowerCase();
/* Friendlier names for labels written as notes rather than part names (none needed in microscope views yet). */
const NICE={};
const nice=s=>NICE[key(s)]||clean(s);

/* ---------- question pools ---------- */
/* Name the cell: every blood-cell model and variant. Red-cell variants that repeat an inclusion model are left out. */
const cellName=(d,v)=>d.v.length<2?d.n:d.id==='rbc'||d.id==='rbc-inclusions'?v.n:d.id==='blast'?(/auer/i.test(v.n)?'Myeloblast with Auer rod':'Myeloblast'):v.n+' '+d.n.toLowerCase();
const CELL=[];
for(const d of D)if(d.cell)d.v.forEach((v,vi)=>{if(d.id==='rbc'&&['Howell–Jolly body','Basophilic stippling','Malaria ring'].includes(v.n))return;CELL.push({d,vi,name:cellName(d,v),fam:d.id==='rbc'||d.id==='rbc-inclusions'?'red':'white'})});

/* Name the sample: a body fluid's microscope field. Only the microscope view is used, never the tube.
   Samples whose fields hold the same things (e.g. clear and pale urine) are never offered against each other. */
/* Only fluids whose samples the microscope really separates: crystals, wet-mount organisms, bacteria and pus cells,
   red cells, fat. Left out: amniotic, gastric, stool and others whose samples differ by color, not by what is in the field. */
const LOOK_IDS=['urine','csf','synovial','pleural','peritoneal','pericardial','sputum','vaginal','bal','pus','bile','urine-sediment'];
/* Told apart by tube-to-tube clearing and supernatant color, never by the microscope: never offered against each other. */
const SAME=[['csf','Traumatic tap','Subarachnoid bleed','Xanthochromic']];
/* Recognized by color or dipstick, not by the field: never asked and never offered. */
const NOT_MICRO={peritoneal:['Green / bile'],urine:['Brown / cola']};
const skipV=(d,v)=>(NOT_MICRO[d.id]||[]).includes(v.n);
const field=(d,v)=>(v.micro||d.micro||[]).filter(m=>m[1]>0).map(m=>m[0]).sort().join();
const alike=(d,a,b)=>field(d,a)===field(d,b)||SAME.some(g=>g[0]===d.id&&g.includes(a.n)&&g.includes(b.n));
const LOOK=[];
for(const d of D)if(LOOK_IDS.includes(d.id))d.v.forEach((v,vi)=>{if(!field(d,v)||skipV(d,v))return;const others=d.v.filter((w,wi)=>wi!==vi&&field(d,w)&&!skipV(d,w)&&!alike(d,v,w));if(others.length)LOOK.push({d,vi,others})});

/* Find the part: built on the fly from the labels on a microscope view. Generic or giveaway names are skipped. */
const SKIP=new Set(['lab bench','cytoplasm','nucleus','chromatin','crystal','cast','fat','bacteria','mucus','single nucleus']);

/* ---------- state ---------- */
const MODES=[
 {id:'mixed',t:'Mixed',s:'A bit of everything below.'},
 {id:'cell',t:'Name the cell',s:'A blood cell or red-cell finding appears in 3D. Pick its name.'},
 {id:'look',t:'Name the sample',s:'A body fluid under the microscope, like gout joint fluid or bacterial vaginosis. Pick which sample it is.'},
 {id:'tap',t:'Find the part',s:'You get a name. Find it in the microscope view and tap it.'}];
let R=null,active=false;
const best=m=>{try{return localStorage.getItem('jq-best-'+m)}catch(e){return null}};
const setBest=(m,v)=>{try{if(+(best(m)||-1)<v)localStorage.setItem('jq-best-'+m,v)}catch(e){}};
const view=()=>window.view3d;
const where=q=>{const v=q.d.v[q.vi];return q.d.n+(q.d.v.length>1?' · '+v.n:'')};
function show(q){view()?.show(q.d,q.d.v[q.vi],{mode:q.mode,spin:window.SPECUI.st.spin})}
function idle(on){app.classList.toggle('qidle',on);if(on){view()?.unmark();view()?.hideTip();if(view())view().quiz={tips:false,onTap:()=>false}}}

/* ---------- start and results screens ---------- */
function menu(){idle(true);R=null;head.innerHTML='';
 body.innerHTML=`<div class="qstart"><h1>Quiz yourself</h1><p>${N} questions on 3D microscope views. Only answers right on the first try count.</p>
 <div class="qmodes">${MODES.map(m=>`<button data-qmode="${m.id}"><b>${esc(m.t)}</b><span>${esc(m.s)}</span>${best(m.id)!==null?`<em>Best: ${best(m.id)} / ${N}</em>`:''}</button>`).join('')}</div></div>`}

function start(mode){
 const types=mode==='mixed'?shuffle([...Array(3).fill('cell'),...Array(3).fill('look'),...Array(4).fill('tap')]):Array(N).fill(mode);
 R={mode,types,qs:[],i:0,score:0,used:new Set()};ask()}

function finish(){idle(true);R.done=true;setBest(R.mode,R.score);const m=MODES.find(x=>x.id===R.mode);
 head.innerHTML='';
 body.innerHTML=`<div class="qstart qend"><h1>You scored ${R.score} of ${N}</h1><p>${esc(m.t)} · ${R.score===N?'Perfect round.':R.score>=7?'Nice work.':'Review the ones you missed, then try again.'}</p>
 <ol class="qres">${R.qs.map(q=>`<li class="${q.ok?'ok':'no'}"><span aria-label="${q.ok?'Correct':'Missed'}">${q.ok?'✓':'✗'}</span><div><b>${esc(q.answer)}</b><small>${esc(where(q))}</small></div><button data-go="${q.d.id}:${q.vi}:${q.mode}">Show in 3D</button></li>`).join('')}</ol>
 <div class="qact"><button class="qbtn pri" data-qmode="${R.mode}">Play again</button><button class="qbtn" data-qmenu>Choose another quiz</button></div></div>`}

/* ---------- questions ---------- */
function make(t){
 if(t==='cell'){const it=shuffle(CELL).find(c=>!R.used.has('c:'+c.name))||rand(CELL);R.used.add('c:'+it.name);
  const wrong=shuffle([...new Set(CELL.filter(c=>c.fam===it.fam&&c.name!==it.name).map(c=>c.name))]).slice(0,3);
  return{t,d:it.d,vi:it.vi,mode:'micro',answer:it.name,opts:shuffle([it.name,...wrong]),q:it.fam==='red'?'Which red-cell finding is this?':'Which cell is this?'}}
 if(t==='look'){const it=shuffle(LOOK).find(l=>!R.used.has('l:'+l.d.id+l.vi))||rand(LOOK);R.used.add('l:'+it.d.id+it.vi);const v=it.d.v[it.vi];
  return{t,d:it.d,vi:it.vi,mode:'micro',answer:v.n,opts:shuffle([v.n,...shuffle(it.others).slice(0,3).map(w=>w.n)]),q:it.d.atlas?'Urine sediment: which group is this?':it.d.n+' under the microscope: which sample is this?'}}
 /* tap: show a random microscope view, then pick one of its named parts */
 const MICRO=D.filter(d=>modesOf(d).includes('micro'));
 for(let k=0;k<60;k++){const d=rand(MICRO),vi=Math.random()*d.v.length|0,q={t,d,vi,mode:'micro'};show(q);
  const ps=(view()?.parts()||[]).filter(r=>!/for size/i.test(r)).map(r=>({raw:r,k:key(r)})).filter(p=>p.k.length>3&&!SKIP.has(p.k)&&p.k!==d.n.toLowerCase()&&!R.used.has('t:'+p.k));
  if(!ps.length)continue;const p=rand(ps);R.used.add('t:'+p.k);return Object.assign(q,{key:p.k,answer:nice(p.raw),shown:true})}
 return make('cell')}

function ask(){if(!view()){body.innerHTML='<p class="qfeed">The 3D lab is still loading — try again in a moment.</p>';return}
 idle(false);let q=R.qs[R.i];if(!q){q=make(R.types[R.i]);R.qs[R.i]=q}if(!q.shown)show(q);q.shown=false;
 view().quiz={tips:!!q.done,onTap:q.t==='tap'&&!q.done?tap:q.done?null:()=>false};
 head.innerHTML=`<div class="qtop"><span>Question ${R.i+1} of ${N}</span><span>Score ${R.score}</span><button class="qquit" data-qmenu>End quiz</button></div>
 <div class="qbar"><i style="width:${R.i/N*100}%"></i></div>
 <h1 class="qq">${q.t==='tap'?`Find and tap: <em>${esc(q.answer)}</em>`:esc(q.q)}</h1>
 <p class="qctx">${q.t==='tap'?esc(where(q))+' · drag to rotate, pinch or scroll to zoom':'Drag to rotate and zoom in before you answer.'}</p>`;
 body.innerHTML=`${q.t==='tap'?'':`<div class="qopts">${q.opts.map((o,j)=>`<button data-qa="${j}"><kbd>${j+1}</kbd>${esc(o)}</button>`).join('')}</div>`}
 <p class="qfeed" id="qfeed" aria-live="polite"></p>
 <div class="qact">${q.t==='tap'?'<button class="qbtn" data-qshow>Show me</button>':''}<button class="qbtn pri" data-qnext hidden>${R.i===N-1?'See results':'Next question'} →</button></div>`}

function feed(html,cls){const f=$('#qfeed');f.className='qfeed '+(cls||'');f.innerHTML=html}
function done(q,ok,html){q.done=true;q.ok=ok;if(ok)R.score++;feed(html,ok?'ok':'no');view().quiz={tips:true,onTap:null};
 $('[data-qnext]').hidden=false;const s=$('[data-qshow]');if(s)s.hidden=true;$('.qtop span:nth-child(2)').textContent='Score '+R.score;$('[data-qnext]').focus({preventScroll:true})}
const why=q=>{const v=q.d.v[q.vi];const n=v.note||q.d.sub;return n?`<small>${esc(n)}</small>`:''};

function choose(j){const q=R.qs[R.i];if(!q||q.done||q.t==='tap')return;const pick=q.opts[j],ok=pick===q.answer;
 document.querySelectorAll('.qopts button').forEach((b,k)=>{b.disabled=true;if(q.opts[k]===q.answer)b.classList.add('ok');else if(k===j)b.classList.add('no')});
 done(q,ok,(ok?'<b>Correct.</b> ':`<b>Not quite.</b> This is <b>${esc(q.answer)}</b>. `)+why(q)+'<small>Tap parts of the model to see their names.</small>')}

function tap(l){const q=R.qs[R.i];if(!q||q.done)return true;
 if(l&&l.names.some(n=>key(n)===q.key)){done(q,!q.tried,(q.tried?'<b>Found it.</b> ':'<b>Correct.</b> ')+`That's the <b>${esc(q.answer)}</b>.`);return true}
 q.tried=true;feed(l?`That's <b>${esc(nice(l.part||l.kind))}</b>. Try again.`:'Nothing there. Tap right on the part.','no');return !!l}

function reveal(){const q=R.qs[R.i];if(!q||q.done)return;q.tried=true;
 const found=view().mark(r=>key(r)===q.key);done(q,false,found?`Here it is: the ring marks the <b>${esc(q.answer)}</b>. Rotate the model to see it better.`:`It's the <b>${esc(q.answer)}</b>.`)}

function next(){if(!R)return;view()?.unmark();view()?.hideTip();R.i++;if(R.i>=N)finish();else{ask();scrollTo({top:0})}}

/* ---------- events ---------- */
document.addEventListener('click',e=>{if(!active)return;const b=e.target.closest('button');if(!b)return;
 if(b.dataset.qmode){start(b.dataset.qmode);scrollTo({top:0})}else if(b.hasAttribute('data-qmenu'))menu();else if(b.dataset.qa)choose(+b.dataset.qa);else if(b.hasAttribute('data-qnext'))next();else if(b.hasAttribute('data-qshow'))reveal()});
addEventListener('keydown',e=>{if(!active||!R||R.done||e.target.matches('input')||e.ctrlKey||e.metaKey||e.altKey)return;const q=R.qs[R.i];if(!q)return;
 if(/^[1-4]$/.test(e.key)&&q.t!=='tap'&&!q.done){choose(+e.key-1)}else if((e.key==='Enter'||e.key==='ArrowRight')&&q.done&&!e.target.closest('button')){e.preventDefault();next()}});

window.QUIZ={enter(){active=true;if(R&&!R.done)ask();else menu()},leave(){active=false;app.classList.remove('qidle');if(view()){view().quiz=null;view().unmark();view().hideTip()}}};
/* Opened straight on #quiz: ui.js switched pages before this module loaded. */
if(app.classList.contains('quizzing'))window.QUIZ.enter();
