/* Explorer, glossary, about pages, global search and routing. */
import {D,NAMES} from './data/specimens.js';
import {G} from './data/glossary.js';
window.SPEC={D,NAMES,G};
/* ---------- UI ---------- */
const $=s=>document.querySelector(s),$$=s=>document.querySelectorAll(s),esc=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const st={id:'whole-blood',vi:0,mode:'spec',spin:true};
let home=true; // opening screen keeps the plain site title until a specimen is chosen
let view='explore';
const dotC=d=>d.cell?({rbc:'#b3121e',rbcinc:'#8a1f5e',neut:'#c9a0d6',lymph:'#6f9ae0',mono:'#9aa6cc',eos:'#ee5a2c',baso:'#3a1a6a',plt:'#b694e0',retic:'#7fa0b8',nrbc:'#d9a3b4',plasma:'#4a6cc0',blast:'#6283d0',mega:'#d6a8de'})[d.cell]:d.atlas?'#e0a43a':d.box==='rack'?'linear-gradient(90deg,#9fd0f2,#c91f2b,#e0ae1f,#2f9a57,#7c4bc6)':(d.v[0].c||(d.v[0].layers&&d.v[0].layers.at(-1)[1]));
const modesOf=d=>d.cell?['smear','micro']:d.atlas?['micro']:d.box==='rack'?['spec']:((d.micro&&d.micro.length)||d.v.some(v=>v.micro&&v.micro.length))?['spec','micro']:['spec'];
const termsOf=id=>G.filter(g=>g[2].split(':')[0]===id);
const hay=d=>(d.n+' '+d.g+' '+d.sub+' '+d.v.map(v=>v.n+' '+(v.micro||[]).map(m=>NAMES[m[0]]).join(' ')).join(' ')+' '+(d.micro||[]).map(m=>NAMES[m[0]]).join(' ')+' '+termsOf(d.id).map(g=>g[0]).join(' ')).toLowerCase();
const GROUPS=[...new Set(D.map(d=>d.g))];

function renderList(){
 $('#list').innerHTML=GROUPS.map(g=>{const ds=D.filter(d=>d.g===g);return `<div class="grp"><div class="grph">${esc(g)}<span>${ds.length}</span></div>${ds.map(d=>`<button class="it" data-id="${d.id}" aria-current="${d.id===st.id}"><span class="dot" style="background:${dotC(d)}"></span>${esc(d.n)}${d.v.length>1?`<em>${d.v.length}</em>`:''}</button>`).join('')}</div>`}).join('');
 $('#chips').innerHTML=D.map(d=>`<button data-id="${d.id}" aria-pressed="${d.id===st.id}"><span class="dot" style="background:${dotC(d)}"></span>${esc(d.n)}</button>`).join('')}

function render(push){const d=D.find(x=>x.id===st.id)||D[0],v=d.v[st.vi]||d.v[0];const ms=modesOf(d);if(!ms.includes(st.mode))st.mode=ms[0];
 renderList();
 $('#crumbs').innerHTML=`<button data-view="explore">Explorer</button><span>/</span><span>${esc(d.g)}</span><span>/</span><b>${esc(d.n)}</b>`;
 $('#title').textContent=d.n;$('#chipl').textContent='Specimens · '+d.g+' · '+(D.indexOf(d)+1)+' of '+D.length;$('#subtitle').textContent=d.sub;document.title=home?'Jiselle Atlas 3D':d.n+' · Jiselle Atlas 3D';
 $('#modes').hidden=ms.length<2;$$('#modes button').forEach(b=>{b.hidden=!ms.includes(b.dataset.m);b.setAttribute('aria-pressed',b.dataset.m===st.mode);if(b.dataset.m==='micro')b.textContent=d.cell?'3D model':'Microscope'});$('#spin').hidden=st.mode==='smear';
 $('#vars').innerHTML=d.v.map((x,i)=>`<button data-vi="${i}" aria-pressed="${i===st.vi}">${x.c&&x.c!=='#000'?`<span class="dot" style="background:${x.c}"></span>`:''}${esc(x.n)}</button>`).join('');
 $('#appear .lbl').textContent=d.v.length>1?'Appearance · '+d.v.length+' variants':'Appearance';
 $('#vnote').textContent=v.note||'';
 const micro=d.cell?null:(v.micro||d.micro||[]).filter(m=>m[1]>0),terms=termsOf(d.id);
 $('#card').innerHTML=`<div><span class="pill"><span class="dot" style="background:${dotC(d)}"></span>${esc(d.g)}</span></div>
 <section class="blk"><h3>Reference values</h3><table><tbody>${d.f.map(r=>`<tr><td>${esc(r[0])}</td><td>${esc(r[1])}</td></tr>`).join('')}</tbody></table></section>
 <section class="blk"><h3>What you see</h3><p>${esc(d.look)}</p></section>
 <section class="blk"><h3>Why it matters in the lab</h3><p>${esc(d.why)}</p></section>
 ${micro&&ms.includes('micro')?`<section class="blk"><h3>In the microscope field${d.v.length>1?' · '+esc(v.n):''}</h3>${micro.length?`<ul class="field">${micro.map(m=>`<li>${esc(NAMES[m[0]])}</li>`).join('')}</ul>`:'<p>Normally almost cell-free.</p>'}</section>`:''}
 ${terms.length?`<section class="blk"><h3>Terms on this model</h3><ul class="field">${terms.map(g=>`<li><button class="gt" data-go="${g[2]}">${esc(g[0])}</button></li>`).join('')}</ul></section>`:''}
 <p class="small">Typical adult teaching values; reference ranges differ between laboratories and methods. Cell colors follow Wright–Giemsa stain unless noted.</p>`;
 if(push&&location.hash!=='#'+d.id)try{history.replaceState(null,'','#'+d.id)}catch(e){}
 window.view3d?.show(d,v,st)}

function pick(id){home=false;st.id=id;st.vi=0;const d=D.find(x=>x.id===id);st.mode=modesOf(d)[0];render(true);document.querySelector(`#chips [data-id="${id}"]`)?.scrollIntoView({block:'nearest',inline:'center'});document.querySelector(`#list [data-id="${id}"]`)?.scrollIntoView({block:'nearest'})}
function go(t){const [id,vi,m]=t.split(':');if(view!=='explore')setView('explore');pick(id);st.vi=+vi||0;if(m)st.mode=m;render();scrollTo(0,0)}

/* ---------- pages ---------- */
function setView(v,push){const was=view;view=v;$('#explore').hidden=v!=='explore'&&v!=='quiz';$('#explore').classList.toggle('quizzing',v==='quiz');if(was==='quiz'&&v!=='quiz')window.QUIZ?.leave();$('#glossary').hidden=v!=='glossary';$('#about').hidden=v!=='about';$('#foot').hidden=v==='glossary';
 $$('.tabs [data-view]').forEach(b=>b.dataset.view===v?b.setAttribute('aria-current','page'):b.removeAttribute('aria-current'));
 scrollTo(0,0);if(v==='glossary')renderGloss();if(v==='quiz')window.QUIZ?.enter();if(v==='explore'){if(push||was==='quiz')render(push)}else{document.title=({glossary:'Glossary',about:'About',quiz:'Quiz'})[v]+' · Jiselle Atlas 3D';if(push)try{history.replaceState(null,'','#'+v)}catch(e){}}}

/* ---------- glossary ---------- */
const gcatOf=g=>{const id=g[2].split(':')[0];return id==='rbc-inclusions'?'RBC inclusions':id==='urine-sediment'?'Urine sediment':(D.find(d=>d.id===id)||{g:'Other'}).g};
const GCATS=['All',...new Set(G.map(gcatOf))];let gcat='All',gpage=0,gletter='';
$('#gcats').innerHTML=GCATS.map(c=>`<button data-gcat="${esc(c)}" aria-pressed="${c==='All'}">${esc(c)}${c==='All'?'':` <span style="color:var(--dim)">${G.filter(g=>gcatOf(g)===c).length}</span>`}</button>`).join('');
function gfit(){const el=$('#glossary');el.style.height=Math.max(420,innerHeight-el.getBoundingClientRect().top)+'px';const gl=$('#gl'),W=gl.clientWidth,H=gl.clientHeight,an=document.documentElement.classList.contains('android'),minW=W<620?150:an?190:240,minH=an?124:150;const cols=Math.max(1,Math.floor((W+10)/(minW+10))),rows=Math.max(1,Math.floor((H+10)/(minH+10)));gl.style.setProperty('--cols',cols);gl.style.setProperty('--ch',Math.floor((H+10)/rows-10)+'px');return cols*rows}
function gRows(){const q=$('#gq').value.trim().toLowerCase();return G.filter(g=>(gcat==='All'||gcatOf(g)===gcat)&&(!q||(g[0]+' '+g[1]).toLowerCase().includes(q))).sort((a,b)=>a[0].localeCompare(b[0]))}
const first=s=>s.normalize('NFD').replace(/[^A-Za-z]/g,'').charAt(0).toUpperCase();
function renderGloss(){if(view!=='glossary')return;const rows=gRows(),per=gfit(),pages=Math.max(1,Math.ceil(rows.length/per));gpage=Math.min(Math.max(0,gpage),pages-1);const slice=rows.slice(gpage*per,gpage*per+per);
 $('#gl').innerHTML=slice.map(g=>`<div class="term"><span class="k">${esc(gcatOf(g))}</span><b>${esc(g[0])}</b><p title="${esc(g[1])}">${esc(g[1])}</p><button data-go="${g[2]}">Show in 3D</button></div>`).join('')||'<p style="color:var(--mute)">No matching term.</p>';
 $('#gcount').textContent=rows.length+(rows.length===1?' term':' terms');$('#gpage').textContent='Page '+(gpage+1)+' of '+pages;$('#gprev').disabled=gpage===0;$('#gnext').disabled=gpage>=pages-1;
 const have=new Set(rows.map(g=>first(g[0]))),cur=new Set(slice.map(g=>first(g[0])));
 $('#az').innerHTML='ABCDEFGHIJKLMNOPQRSTUVWXYZ'.split('').map(L=>`<button data-az="${L}" ${have.has(L)?'':'disabled'} aria-current="${cur.has(L)}">${L}</button>`).join('')}
$('#gq').addEventListener('input',()=>{gpage=0;renderGloss()});
$('#gprev').onclick=()=>{gpage--;renderGloss()};$('#gnext').onclick=()=>{gpage++;renderGloss()};
addEventListener('resize',()=>renderGloss());
window.__back=()=>{if(document.fullscreenElement){document.exitFullscreen();return true}if(view!=='explore'){setView('explore',true);return true}return false};
{let sx=null;$('#gl').addEventListener('pointerdown',e=>{sx=e.clientX});$('#gl').addEventListener('pointerup',e=>{if(sx===null)return;const dx=e.clientX-sx;sx=null;if(Math.abs(dx)>60){if(dx<0&&!$('#gnext').disabled)gpage++;else if(dx>0&&!$('#gprev').disabled)gpage--;renderGloss()}})}

/* ---------- global search ---------- */
let sres=[],ssel=0;
function doSearch(){const q=$('#gsearch').value.trim().toLowerCase(),box=$('#gsr');if(!q){box.hidden=true;$('#gsearch').setAttribute('aria-expanded','false');return}
 const sp=D.filter(d=>hay(d).includes(q)).sort((a,b)=>(b.n.toLowerCase().includes(q))-(a.n.toLowerCase().includes(q))).slice(0,6).map(d=>({t:'s',d})),tm=G.filter(g=>(g[0]+' '+g[1]).toLowerCase().includes(q)).sort((a,b)=>(b[0].toLowerCase().includes(q))-(a[0].toLowerCase().includes(q))).slice(0,8).map(g=>({t:'g',g}));
 sres=[...sp,...tm];ssel=0;
 box.innerHTML=sres.length?(sp.length?'<div class="h">Specimens</div>':'')+sres.map((r,i)=>(r.t==='g'&&(i===sp.length)?'<div class="h">Glossary terms</div>':'')+(r.t==='s'?`<button role="option" data-sr="${i}" aria-selected="${i===ssel}"><span class="dot" style="background:${dotC(r.d)}"></span><span>${esc(r.d.n)}<small>${esc(r.d.g)}</small></span></button>`:`<button role="option" data-sr="${i}" aria-selected="${i===ssel}"><span>${esc(r.g[0])}<small>${esc(r.g[1])}</small></span></button>`)).join(''):'<div class="none">No results</div>';
 box.hidden=false;$('#gsearch').setAttribute('aria-expanded','true')}
function choose(i){const r=sres[i];if(!r)return;$('#gsearch').value='';$('#gsr').hidden=true;$('#gsearch').blur();if(r.t==='s'){if(view!=='explore')setView('explore');pick(r.d.id);scrollTo(0,0)}else go(r.g[2])}
$('#gsearch').addEventListener('input',doSearch);$('#gsearch').addEventListener('focus',doSearch);
$('#gsearch').addEventListener('keydown',e=>{if(e.key==='ArrowDown'||e.key==='ArrowUp'){e.preventDefault();ssel=(ssel+(e.key==='ArrowDown'?1:-1)+sres.length)%Math.max(1,sres.length);$$('#gsr [data-sr]').forEach(b=>b.setAttribute('aria-selected',+b.dataset.sr===ssel));$(`#gsr [data-sr="${ssel}"]`)?.scrollIntoView({block:'nearest'})}else if(e.key==='Enter'){e.preventDefault();choose(ssel)}else if(e.key==='Escape'){$('#gsr').hidden=true;e.target.blur()}});
document.addEventListener('pointerdown',e=>{if(!e.target.closest('.gs'))$('#gsr').hidden=true});
addEventListener('keydown',e=>{if(e.target.matches('input'))return;if(e.key==='/'){e.preventDefault();$('#gsearch').focus()}else if(view==='glossary'){if(e.key==='ArrowRight'&&!$('#gnext').disabled){gpage++;renderGloss()}if(e.key==='ArrowLeft'&&!$('#gprev').disabled){gpage--;renderGloss()}}});

/* ---------- clicks ---------- */
document.addEventListener('click',e=>{const b=e.target.closest('button');if(!b)return;
 if(b.dataset.sr){choose(+b.dataset.sr);return}
 if(b.dataset.view){setView(b.dataset.view,true);return}
 if(b.dataset.gcat){gcat=b.dataset.gcat;gpage=0;$$('[data-gcat]').forEach(x=>x.setAttribute('aria-pressed',x===b));renderGloss();return}
 if(b.dataset.az){const rows=gRows(),i=rows.findIndex(g=>first(g[0])===b.dataset.az);if(i>=0){gpage=Math.floor(i/gfit());renderGloss()}return}
 if(b.dataset.go){go(b.dataset.go);return}
 if(b.dataset.id)pick(b.dataset.id);else if(b.dataset.vi){st.vi=+b.dataset.vi;render()}else if(b.dataset.m){st.mode=b.dataset.m;render()}
 else if(b.id==='spin'){st.spin=!st.spin;b.setAttribute('aria-pressed',st.spin);window.view3d?.opts(st)}
 else if(b.id==='fs'){const s=$('#stage');(document.fullscreenElement?document.exitFullscreen():s.requestFullscreen?.())?.catch?.(()=>{})}});
if(!document.fullscreenEnabled)$('#fs').hidden=true;
document.addEventListener('fullscreenchange',()=>$('#fs').textContent=document.fullscreenElement?'Exit full screen':'Full screen');

/* ---------- about stats ---------- */
$('#stats').innerHTML=[[D.length,'specimens and cells'],[D.reduce((a,d)=>a+d.v.length,0),'appearance variants'],[Object.keys(NAMES).length,'microscopic elements'],[G.length,'glossary terms']].map(([n,l])=>`<div class="stat"><b>${n}</b><span>${l}</span></div>`).join('');

/* ---------- routing ---------- */
function fromHash(){const h=location.hash.slice(1);if(h==='glossary'||h==='about'||h==='quiz'){if(view!==h)setView(h);return}if(h&&D.some(d=>d.id===h)){if(view!=='explore')setView('explore');if(h!==st.id)pick(h)}}
addEventListener('hashchange',fromHash);
window.SPECUI={render,st};
const h0=location.hash.slice(1);if(D.some(d=>d.id===h0)){home=false;st.id=h0;st.mode=modesOf(D.find(d=>d.id===h0))[0]}
render();if(h0==='glossary'||h0==='about'||h0==='quiz')setView(h0);
