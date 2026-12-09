/* Stained-slide view.
   Paints a blood-smear field the way it looks under oil immersion — Wright–Giemsa colors, or
   new methylene blue / brilliant cresyl blue for the supravital stains — with the cell being
   studied in the middle of the field. Every cell is a tappable region so parts can still be named.
   Used by the explorer's "Stained slide" view and by the quiz. */
import {rnd,rr} from './materials.js';

const W=2048,H=1366,TAU=Math.PI*2;
const probe=document.createElement('canvas').getContext('2d');

/* ---------- stain colors ---------- */
/* Calibrated against Wright–Giemsa photomicrographs: cream background, dusty pink-mauve red cells,
   blue-purple nuclei. Real slides vary with the lab's stain, buffer pH and lighting. */
const WRIGHT={bg:'#f6ecdf',body:'#c3929e',pale:'#dcc3c5',rim:'#a47a88',dense:'#b5858f'};
/* new methylene blue (reticulocytes) and brilliant cresyl blue (HbH): blue-green cells */
const VITAL={bg:'#e6eef0',body:'#a5c4c2',pale:'#d5e6e3',rim:'#82a6a4',dense:'#97b8b6'};
/* crystal violet (Heinz bodies): pale lilac-gray cells, deep purple bodies */
const CV={bg:'#f2eff4',body:'#d2c3d2',pale:'#e6dce6',rim:'#ae97b0',dense:'#c8b6c9'};
const PAL={wright:WRIGHT,vital:VITAL,cv:CV};

/* ---------- drawing helpers ---------- */
const circ=(x,y,r)=>{const p=new Path2D();p.arc(x,y,r,0,TAU);return p};
function polar(f,cx=0,cy=0,n=180){const p=new Path2D();for(let i=0;i<n;i++){const a=i/n*TAU,r=f(a),x=cx+Math.cos(a)*r,y=cy+Math.sin(a)*r;i?p.lineTo(x,y):p.moveTo(x,y)}p.closePath();return p}
/* a smooth random wobble around 1, for outlines that are never perfectly round */
function wob(amp=.04,k=4){const w=[];for(let i=0;i<k;i++)w.push([2+i+(rnd()*3|0),rr(0,TAU),amp*rr(.5,1)/(1+i*.4)]);return a=>1+w.reduce((s,[n,ph,m])=>s+Math.sin(a*n+ph)*m,0)}
/* an ellipse (rx, ry, turned by rot) with a wobbly edge, centred on cx, cy */
function lobe(cx,cy,rx,ry,rot=0,amp=.07){const w=wob(amp,4);return polar(a=>w(a)/Math.sqrt((Math.cos(a-rot)/rx)**2+(Math.sin(a-rot)/ry)**2),cx,cy,140)}
/* closed outline around a centre line; hw(t) is the half-width from t=0 to t=1 */
function band(pts,hw){const n=pts.length,L=[],R=[];
 for(let i=0;i<n;i++){const a=pts[Math.max(0,i-1)],b=pts[Math.min(n-1,i+1)];let dx=b[0]-a[0],dy=b[1]-a[1];const l=Math.hypot(dx,dy)||1,w=hw(i/(n-1));dx/=l;dy/=l;L.push([pts[i][0]-dy*w,pts[i][1]+dx*w]);R.push([pts[i][0]+dy*w,pts[i][1]-dx*w])}
 const p=new Path2D();[...L,...R.reverse()].forEach(([x,y],i)=>i?p.lineTo(x,y):p.moveTo(x,y));p.closePath();return p}
const arcPts=(cx,cy,r,a0,a1,n=48)=>Array.from({length:n},(_,i)=>{const a=a0+(a1-a0)*i/(n-1);return[cx+Math.cos(a)*r,cy+Math.sin(a)*r]});
const linePts=(x0,y0,x1,y1,n=24)=>Array.from({length:n},(_,i)=>[x0+(x1-x0)*i/(n-1),y0+(y1-y0)*i/(n-1)]);
/* record a tappable region in canvas coordinates */
function reg(S,p,kind,part){const P=new Path2D();P.addPath(p,S.ctx.getTransform());S.regions.push({p:P,kind,part})}
const soft=(ctx,b)=>{ctx.filter=b?`blur(${b}px)`:'none'};   // ignored where canvas filters are not supported
function dots(ctx,clip,box,n,r0,r1,col,a0=.5,a1=a0){ctx.save();if(clip)ctx.clip(clip);ctx.fillStyle=col;for(let i=0;i<n;i++){ctx.globalAlpha=rr(a0,a1);ctx.beginPath();ctx.arc(rr(box[0],box[2]),rr(box[1],box[3]),rr(r0,r1),0,TAU);ctx.fill()}ctx.restore()}
/* fill a nucleus and give it clumped chromatin and a slightly darker edge */
function chromatin(ctx,p,box,{base,dark,light,n,size,edge='rgba(35,12,60,.5)',lw=1.6,coarse=.6}){ctx.save();ctx.fillStyle=base;ctx.fill(p);ctx.clip(p);
 for(let i=0;i<n;i++){ctx.globalAlpha=rr(.25,.6);ctx.fillStyle=rnd()<coarse?dark:light;ctx.beginPath();ctx.ellipse(rr(box[0],box[2]),rr(box[1],box[3]),size*rr(.4,1.5),size*rr(.3,1.1),rr(0,TAU),0,TAU);ctx.fill()}
 ctx.globalAlpha=1;ctx.lineWidth=lw*2;ctx.strokeStyle=edge;ctx.stroke(p);ctx.restore()}
function radial(ctx,r,stops,x=0,y=0,r0=0){const g=ctx.createRadialGradient(x,y,r0,x,y,r);stops.forEach(([t,c])=>g.addColorStop(t,c));return g}

/* ---------- red cells ---------- */
function rbcPath(shape,r){
 if(shape==='sphere'){const w=wob(.012);return polar(a=>r*.8*w(a))}
 if(shape==='echino'){const n=rr(14,21)|0,ph=rr(0,TAU),w=wob(.01);return polar(a=>r*w(a)*(.92+.1*Math.pow(.5+.5*Math.cos(n*a+ph),4)),0,0,420)}
 if(shape==='acantho'){const sp=[],k=rr(3,7.99)|0;let a=rr(0,TAU);for(let i=0;i<k;i++){a+=TAU/k*rr(.45,1.55);sp.push([a,r*rr(.18,.45),rr(.06,.11)])}const w=wob(.03);
  return polar(t=>{let x=r*.8*w(t);for(const[a,L,wd]of sp){const d=Math.atan2(Math.sin(t-a),Math.cos(t-a));x+=L*Math.exp(-((d/wd)**2))}return x},0,0,520)}
 if(shape==='schisto'){/* helmet cell: a straight cut across one side with a horn at each end */
  const c=.3,th=Math.acos(c),p=new Path2D();p.moveTo(r*c,r*Math.sin(th));p.arc(0,0,r,th,TAU-th,false);
  p.lineTo(r*(c+.32),-r*.86);p.lineTo(r*(c+.05),-r*.6);p.quadraticCurveTo(r*(c-.1),0,r*(c+.05),r*.6);p.lineTo(r*(c+.32),r*.86);p.closePath();return p}
 if(shape==='tri'){const p=new Path2D(),v=[0,2.1,4.2].map(a=>[Math.cos(a+rr(-.2,.2))*r*.75,Math.sin(a+rr(-.2,.2))*r*.75]);p.moveTo(...v[0]);for(let i=1;i<=3;i++){const a=v[i-1],b=v[i%3];p.quadraticCurveTo((a[0]+b[0])*.32,(a[1]+b[1])*.32,b[0],b[1])}p.closePath();return p}
 if(shape==='frag'){const w=wob(.16,4);return polar(a=>r*.45*w(a))}
 if(shape==='tear'){const p=new Path2D(),a=.5,q=r*.9;p.arc(0,0,q,a,TAU-a,false);
  p.bezierCurveTo(r*1.15,-r*.28,r*1.45,-r*.1,r*1.95,-r*.05);p.quadraticCurveTo(r*2.03,0,r*1.95,r*.05);p.bezierCurveTo(r*1.45,r*.1,r*1.15,r*.28,q*Math.cos(a),q*Math.sin(a));p.closePath();return p}
 if(shape==='sickle')return band(arcPts(0,r*1.5,r*1.6,-Math.PI/2-.82,-Math.PI/2+.82,64),t=>r*.34*Math.pow(Math.sin(Math.PI*t),.7));
 const w=wob(.015);return polar(a=>r*w(a))}
const PART={disc:'Normal red cell — pink-mauve with a pale center about ⅓ of the cell',sphere:'Spherocyte — small, dense, no central pallor',target:'Target cell — dark center, pale ring, dark rim (bull’s-eye)',
 sickle:'Sickle cell — dense crescent with pointed ends',echino:'Echinocyte (burr cell) — 10–30 short, even projections all around',acantho:'Acanthocyte — dense cell with a few uneven spikes, knobbed tips',
 schisto:'Schistocyte (helmet cell) — straight cut edge with a horn at each end',tri:'Schistocyte — triangular fragment',frag:'Schistocyte — small irregular fragment',
 tear:'Dacrocyte (teardrop cell) — one tapering tail',ellipto:'Elliptocyte — oval cell, pale center stretched along its length'};
const PALLOR={disc:.42,target:.4,ellipto:.36,echino:.26,tear:.3};

function redCell(S,x,y,o={}){const {ctx}=S,C=PAL[S.stain],r=(o.r||S.s)*(o.r?1:rr(.95,1.05)),sh=o.shape||'disc';
 ctx.save();ctx.translate(x,y);ctx.rotate(o.rot??rr(0,TAU));if(o.sx)ctx.scale(o.sx,o.sy);
 const p=rbcPath(sh,r),pal=o.pallor??PALLOR[sh]??0,body=o.body||(pal?C.body:C.dense),pale=o.pale||C.pale,rim=o.rim||C.rim;
 const f=sh==='sickle'?1.35:sh==='tear'?2.05:1,g=ctx.createRadialGradient(0,0,0,0,0,r*f);  /* long shapes need a wider gradient so their ends keep the body color */
 if(sh==='target'){g.addColorStop(0,body);g.addColorStop(.16,body);g.addColorStop(.29,pale);g.addColorStop(.5,pale);g.addColorStop(.66,body)}
 else if(pal){g.addColorStop(0,pale);g.addColorStop(pal*.55/f,pale);g.addColorStop(Math.min(.9,pal+.24)/f,body)}
 else g.addColorStop(0,body);
 g.addColorStop(.9,body);g.addColorStop(1,rim);
 ctx.fillStyle=g;ctx.fill(p);
 ctx.lineWidth=Math.max(1.2,r*.03);ctx.strokeStyle=rim;ctx.globalAlpha=.55;ctx.stroke(p);ctx.globalAlpha=1;
 reg(S,p,o.kind||(S.stain==='wright'?'Red blood cell':'Red blood cell (supravital stain)'),o.part||(S.stain==='vital'?'Mature red cell — pale blue-green, no RNA left':S.stain==='cv'?'Red cell — pale lilac-gray with crystal violet':PART[sh]||PART.disc));
 if(o.inner){ctx.save();if(!o.out)ctx.clip(p);o.inner(ctx,r,S);ctx.restore()}
 ctx.restore()}

/* ---------- red-cell inclusions and parasites (drawn in the cell's own coordinates) ---------- */
function ringForm(ctx,S,x,y,q,{dots=1,rot=rr(0,TAU),kind='P. falciparum ring forms',part='Ring form — thin blue ring of cytoplasm with a red chromatin dot',flat=1}={}){
 ctx.save();ctx.translate(x,y);ctx.rotate(rot);ctx.scale(1,flat);ctx.strokeStyle='#4f62b7';ctx.lineWidth=q*.3;ctx.beginPath();ctx.arc(0,0,q,0,TAU);ctx.stroke();
 ctx.lineWidth=q*.55;ctx.beginPath();ctx.arc(0,0,q,2.5,3.8);ctx.stroke();
 ctx.fillStyle='#a3155d';for(let i=0;i<dots;i++){ctx.beginPath();ctx.arc(q*Math.cos(i*.9-.45*(dots-1)),q*Math.sin(i*.9-.45*(dots-1)),q*.36,0,TAU);ctx.fill()}
 reg(S,circ(0,0,q*1.7),kind,part);ctx.restore()}
/* a pear-shaped (piriform) Babesia form: narrow tip at x,y, broad end along direction a */
function pear(ctx,S,x,y,L,a,part){ctx.save();ctx.translate(x,y);ctx.rotate(a);const b=L*.3,cx=L-b,p=new Path2D();p.moveTo(L*.04,0);p.quadraticCurveTo(cx*.55,-b*1.05,cx,-b);p.arc(cx,0,b,-Math.PI/2,Math.PI/2);p.quadraticCurveTo(cx*.55,b*1.05,L*.04,0);p.closePath();
 ctx.fillStyle='rgba(205,212,240,.55)';ctx.fill(p);ctx.lineWidth=L*.08;ctx.strokeStyle='#4f62b7';ctx.stroke(p);ctx.fillStyle='#a3155d';ctx.beginPath();ctx.arc(cx+b*.35,0,b*.42,0,TAU);ctx.fill();
 reg(S,p,'Babesia',part);ctx.restore()}
const INC={
 hj:(ctx,r,S)=>{const x=r*rr(.25,.45),y=r*rr(-.3,.3),q=r*.13;ctx.fillStyle=radial(ctx,q*1.15,[[0,'#2a0f4a'],[.75,'#3a1a63'],[1,'rgba(58,26,99,0)']],x,y);ctx.beginPath();ctx.arc(x,y,q*1.15,0,TAU);ctx.fill();
  reg(S,circ(x,y,q*1.8),'Red blood cell','Howell–Jolly body — one round, dark purple DNA remnant')},
 stipple:(ctx,r,S,n=95)=>{for(let i=0;i<n;i++){const a=rnd()*TAU,d=Math.sqrt(rnd())*r*.92,big=rnd()<.35;ctx.fillStyle=big?'#3e1d63':'#4a2f80';ctx.globalAlpha=rr(.65,.95);ctx.beginPath();ctx.arc(Math.cos(a)*d,Math.sin(a)*d,r*(big?rr(.04,.06):rr(.02,.035)),0,TAU);ctx.fill()}ctx.globalAlpha=1},
 pappen:(ctx,r,S)=>{const a=rr(0,TAU),cl=rnd()<.6?[a,a+rr(1.8,2.6)]:[a];for(const b of cl){const cx=Math.cos(b)*r*.68,cy=Math.sin(b)*r*.68;ctx.fillStyle='#34307e';
  for(let i=0,n=rr(4,8);i<n;i++){ctx.globalAlpha=rr(.7,.95);const q=r*rr(.03,.055);ctx.beginPath();ctx.ellipse(cx+rr(-1,1)*r*.13,cy+rr(-1,1)*r*.13,q,q*rr(.6,1),rr(0,3),0,TAU);ctx.fill()}
  ctx.globalAlpha=1;reg(S,circ(cx,cy,r*.24),'Red blood cell','Pappenheimer bodies — small cluster of blue iron granules near the edge')}},
 heinz:(ctx,r,S)=>{for(let i=0,k=1+(rnd()*2.6|0);i<k;i++){const a=rr(0,TAU),q=r*rr(.1,.16),x=Math.cos(a)*(r-q*.45),y=Math.sin(a)*(r-q*.45);
  ctx.fillStyle=radial(ctx,q*1.1,[[0,'#2e1056'],[.8,'#3f1b6c'],[1,'rgba(63,27,108,0)']],x,y);ctx.beginPath();ctx.arc(x,y,q*1.1,0,TAU);ctx.fill();
  reg(S,circ(x,y,q*1.8),'Red blood cell (supravital stain)','Heinz body — deep purple round clump stuck to the inner membrane, often bulging at the edge')}},
 cabot:(ctx,r)=>{const p=new Path2D();for(let i=0;i<=120;i++){const t=i/120*TAU,x=r*.6*Math.cos(t),y=r*.42*Math.sin(2*t);i?p.lineTo(x,y):p.moveTo(x,y)}ctx.lineWidth=r*.035;ctx.strokeStyle='rgba(150,58,128,.9)';ctx.stroke(p)},
 hbh:(ctx,r)=>{const n=120;ctx.fillStyle='#33667e';for(let i=0;i<n;i++){const d=Math.sqrt((i+.5)/n)*r*.9,a=i*2.39996;ctx.globalAlpha=.8;ctx.beginPath();ctx.arc(Math.cos(a)*d,Math.sin(a)*d,r*.035,0,TAU);ctx.fill()}ctx.globalAlpha=1},
 hbc:(ctx,r,S)=>{const L=r*.78,h=r*.27,p=new Path2D();ctx.rotate(rr(0,3));p.moveTo(-L,0);p.lineTo(-L+h,-h);p.lineTo(L-h,-h);p.lineTo(L,0);p.lineTo(L-h,h);p.lineTo(-L+h,h);p.closePath();
  const g=ctx.createLinearGradient(0,-h,0,h);g.addColorStop(0,'#b9434f');g.addColorStop(.5,'#9b2b38');g.addColorStop(1,'#81202c');ctx.fillStyle=g;ctx.fill(p);ctx.lineWidth=1.6;ctx.strokeStyle='#6a1520';ctx.stroke(p);
  reg(S,p,'Red blood cell','HbC crystal — dense hexagonal “bar of gold”; the cell around it looks empty')},
 hbsc:(ctx,r,S)=>{const k=rnd()<.5?2:1;for(let i=0;i<k;i++){ctx.save();ctx.rotate(rr(0,TAU));const p=band(linePts(r*.05,0,r*1.32,0,28),t=>r*.2*(t>.82?Math.sqrt(Math.max(0,1-((t-.82)/.18)**2)):1));
  const g=ctx.createLinearGradient(0,-r*.2,0,r*.2);g.addColorStop(0,'#b33e4b');g.addColorStop(1,'#87222f');ctx.fillStyle=g;ctx.fill(p);ctx.lineWidth=1.4;ctx.strokeStyle='#6a1520';ctx.stroke(p);
  reg(S,p,'Red blood cell','HbSC crystal — blunt finger-like crystal bulging out of the cell');ctx.restore()}},
 malaria:(ctx,r,S)=>{ringForm(ctx,S,r*.12,-r*.22,r*.22,{dots:2});ringForm(ctx,S,-r*.32,r*.26,r*.19);const a=rr(0,TAU);
  ringForm(ctx,S,Math.cos(a)*r*.86,Math.sin(a)*r*.86,r*.17,{rot:a+Math.PI/2,flat:.55,part:'Appliqué (accolé) form — ring flattened against the cell edge'})},
 ring1:(ctx,r,S)=>ringForm(ctx,S,rr(-.3,.3)*r,rr(-.3,.3)*r,r*.2,{dots:rnd()<.3?2:1}),
 vivax:(ctx,r,S)=>{dots(ctx,null,[-r,-r,r,r],260,r*.014,r*.022,'#cf5680',.5,.85);
  const pods=Array.from({length:5},()=>[rr(0,TAU),r*rr(.14,.3),rr(.18,.32)]),w=wob(.12,5),p=polar(a=>{let x=r*.26*w(a);for(const[b,L,wd]of pods){const d=Math.atan2(Math.sin(a-b),Math.cos(a-b));x+=L*Math.exp(-((d/wd)**2))}return x},r*.04,-r*.04,320);
  ctx.fillStyle='rgba(88,104,190,.88)';ctx.fill(p);const fa=rr(0,TAU),fr=lobe(Math.cos(fa)*r*.62,Math.sin(fa)*r*.62,r*.09,r*.06,fa,.2);ctx.fill(fr);
  ctx.fillStyle='rgba(238,214,222,.9)';[[.12,.05,.08],[-.15,-.12,.06]].forEach(([x,y,q])=>{ctx.beginPath();ctx.arc(x*r,y*r,q*r,0,TAU);ctx.fill()});
  ctx.fillStyle='#a3155d';ctx.beginPath();ctx.arc(r*.3,-r*.18,r*.09,0,TAU);ctx.fill();
  dots(ctx,p,[-r*.3,-r*.3,r*.3,r*.3],12,r*.02,r*.035,'#a07325',.85,1);
  reg(S,p,'Plasmodium vivax','Amoeboid trophozoite — irregular blue cytoplasm, red chromatin, golden-brown pigment')},
 babesia:(ctx,r,S)=>{const rot=rr(0,TAU);for(let i=0;i<4;i++)pear(ctx,S,0,0,r*.46,rot+i*Math.PI/2,'Babesia — four pear-shaped forms joined at their tips (“Maltese cross”); no pigment')},
 babesia2:(ctx,r,S)=>{const a=rr(0,TAU);pear(ctx,S,-r*.05,0,r*.34,a,'Babesia — paired pear-shaped forms');pear(ctx,S,-r*.05,0,r*.34,a+Math.PI*.85,'Babesia — paired pear-shaped forms');ringForm(ctx,S,r*.45,-r*.3,r*.11,{kind:'Babesia',part:'Babesia ring — small, no pigment'})},
 retic:(ctx,r,S,amt=1)=>{ctx.strokeStyle=ctx.fillStyle='#1f2c80';ctx.lineCap='round';for(let i=0;i<26*amt;i++){let x=rr(-.65,.65)*r,y=rr(-.65,.65)*r;if(Math.hypot(x,y)>r*.82)continue;ctx.lineWidth=r*rr(.022,.042);ctx.globalAlpha=rr(.7,.95);ctx.beginPath();ctx.moveTo(x,y);for(let j=0;j<4;j++){x+=rr(-.18,.18)*r;y+=rr(-.18,.18)*r;ctx.lineTo(x,y)}ctx.stroke()}
  for(let i=0;i<40*amt;i++){const a=rnd()*TAU,d=Math.sqrt(rnd())*r*.85;ctx.globalAlpha=rr(.6,.95);ctx.beginPath();ctx.arc(Math.cos(a)*d,Math.sin(a)*d,r*rr(.02,.04),0,TAU);ctx.fill()}ctx.globalAlpha=1}};

/* ---------- the cell in the middle of the field ---------- */
/* Each subject returns R (how much room it needs), draw(ctx) in its own coordinates, and optionally
   hug (red cells pressed against it), mix(i) (how to draw field red cell number i, nearest first) and focus. */
const SHAPE={sphere:{shape:'sphere'},sickle:{shape:'sickle'},target:{shape:'target'},echino:{shape:'echino'},ellipto:{shape:'ellipto',sx:1.32,sy:.66},
 schisto:{shape:'schisto'},tear:{shape:'tear',r:.92},acantho:{shape:'acantho'}};
/* how common each red-cell change is in the rest of the field */
const SHARE={sphere:.22,sickle:.14,target:.2,echino:.85,ellipto:.38,acantho:.15};
function shaped(S,k){const o={...SHAPE[k]};if(o.r)o.r*=S.s;return o}
function redSubject(S,d,v){const k=v.k||'disc',s=S.s;
 let main={},mix=null,R=s*1.25;
 if(SHAPE[k]){main=shaped(S,k);if(k==='sickle'||k==='tear')R=s*2.05;
  if(SHARE[k])mix=()=>rnd()<SHARE[k]?{...shaped(S,k),...(k==='ellipto'&&rnd()<.35?{sx:1.55,sy:.5}:{})}:null;
  if(k==='schisto'){main.r=s*.86;mix=i=>i===2||i===6?{shape:'tri',r:s*rr(.6,.8)}:i===4?{shape:'frag',r:s}:i===9?{shape:'schisto',r:s*.8}:rnd()<.08?{shape:'sphere',r:s*.85,part:'Microspherocyte — small dense fragment'}:null}
  if(k==='tear')mix=i=>i===5?{shape:'tear',r:s*.9}:null;
  if(k==='sickle')mix=i=>i===3||i===8?{shape:'sickle'}:rnd()<.12?{shape:'target'}:null}
 else{const inc=d.cell==='rbcinc'||['hj','stipple','malaria'].includes(k);
  if(inc){main={inner:INC[k]};
   if(k==='stipple'){main.part='Basophilic stippling — many fine blue dots spread evenly through the cell';mix=i=>i===4?{inner:(c,r,S)=>INC.stipple(c,r,S,50),part:'Red cell with basophilic stippling'}:null}
   if(k==='pappen')main.part='Red cell with Pappenheimer bodies';
   if(k==='hj')main.part='Red cell with a Howell–Jolly body';
   if(k==='cabot')main.part='Cabot ring — thin red-violet loop or figure-8 inside the cell';
   if(k==='heinz'){main.out=1;main.part='Red cell with Heinz bodies (crystal violet or new methylene blue)';mix=()=>rnd()<.25?{inner:INC.heinz,out:1}:null}
   if(k==='hbh'){main.part='HbH inclusions — many small, even blue-green dots (“golf ball”)';mix=()=>rnd()<.45?{inner:INC.hbh,part:'HbH inclusions — “golf ball” cell'}:null}
   if(k==='hbc'){Object.assign(main,{pallor:0,body:'#e7d6d4',part:'Red cell that looks empty around the crystal'});mix=()=>rnd()<.14?{shape:'target'}:null}
   if(k==='hbsc'){Object.assign(main,{out:1,pallor:0,body:'#e3cccd',part:'Red cell partly emptied by the crystal'});mix=()=>rnd()<.12?{shape:'target'}:null}
   if(k==='malaria'){main.kind='P. falciparum ring forms';main.part='Infected red cell — normal size, several rings';mix=i=>i===1||i===5?{inner:INC.ring1,kind:'P. falciparum ring forms',part:'Infected red cell — normal size'}:null}
   if(k==='vivax'){Object.assign(main,{r:s*1.38,pallor:0,body:'#e6d0d1',rim:'#b8939d',kind:'Plasmodium vivax',part:'Enlarged, pale infected red cell with fine pink Schüffner dots'});R=s*1.7}
   if(k==='babesia'){main.kind='Babesia';main.part='Infected red cell — rings in a tetrad';mix=i=>i===3?{inner:INC.babesia2,kind:'Babesia',part:'Infected red cell'}:null}
   if(k==='gameto')return gametocyte(S)}}
 return{R,mix,focus:s*9,draw:()=>redCell(S,0,0,main)}}

function gametocyte(S){const r=S.s;return{R:r*1.7,focus:r*9,draw(ctx){
 const bib=band(arcPts(0,r*1.47,r*1.56,-Math.PI/2-.9,-Math.PI/2+.9,64),t=>r*.48*Math.pow(Math.sin(Math.PI*t),.5));
 ctx.fillStyle='rgba(224,196,201,.85)';ctx.fill(bib);ctx.lineWidth=1.5;ctx.strokeStyle='rgba(164,122,136,.55)';ctx.stroke(bib);reg(S,bib,'P. falciparum gametocyte','Faint remnant of the red-cell membrane around the crescent (“Laveran’s bib”)');
 const body=band(arcPts(0,r*1.5,r*1.62,-Math.PI/2-.86,-Math.PI/2+.86,64),t=>r*.34*Math.pow(Math.sin(Math.PI*t),.42));
 const g=ctx.createLinearGradient(-r*1.4,0,r*1.4,0);g.addColorStop(0,'#7e7bc4');g.addColorStop(.5,'#9a97d4');g.addColorStop(1,'#7e7bc4');ctx.fillStyle=g;ctx.fill(body);
 ctx.lineWidth=2;ctx.strokeStyle='rgba(80,76,160,.7)';ctx.stroke(body);reg(S,body,'P. falciparum gametocyte','Banana-shaped gametocyte with lilac-blue cytoplasm');
 ctx.save();ctx.clip(body);soft(ctx,r*.05);ctx.fillStyle='rgba(196,86,140,.75)';ctx.beginPath();ctx.ellipse(0,-r*.12,r*.42,r*.19,0,0,TAU);ctx.fill();soft(ctx,0);ctx.restore();
 reg(S,lobe(0,-r*.12,r*.42,r*.22),'P. falciparum gametocyte','Central chromatin');
 dots(ctx,body,[-r*.35,-r*.3,r*.35,r*.05],16,r*.025,r*.045,'#2f2410',.85,1)}}}

function retSubject(S){return{R:S.s*1.3,focus:S.s*9,mix:()=>rnd()<.07?{inner:(c,r,s)=>INC.retic(c,r,s,.35),r:S.s*1.05,kind:'Reticulocyte',part:'Reticulocyte — a little dark blue RNA left'}:null,
 draw:()=>redCell(S,0,0,{r:S.s*1.12,inner:INC.retic,kind:'Reticulocyte',part:'Reticulocyte — dark blue network of clumped RNA (new methylene blue)'})}}

/* ---------- white cells ---------- */
const NEUT_N={base:'#58327f',dark:'#2f1652',light:'#7d56a6'};
function neutro(S,k){const u=S.u,R=(k==='hyper'?7:6.3)*u;return{R,draw(ctx){
 const w=wob(.035,5),cyt=polar(a=>R*w(a));ctx.fillStyle=radial(ctx,R,[[0,'#f2dde5'],[.85,'#ead0dc'],[1,'#d9b9cc']],0,0,R*.2);ctx.fill(cyt);
 dots(ctx,cyt,[-R,-R,R,R],1000,u*.16,u*.3,'#a874a8',.22,.5);
 reg(S,cyt,'Neutrophil','Pale pink cytoplasm with fine lilac (specific) granules');
 if(k==='band'){const p=band(arcPts(0,0,u*2.9,-.45,3.5,64),t=>u*1.05*Math.min(1,Math.sqrt(Math.sin(Math.PI*t))*1.7)*(.9+.1*Math.sin(t*11)));
  chromatin(ctx,p,[-5*u,-5*u,5*u,5*u],{...NEUT_N,n:260,size:u*.5});reg(S,p,'Neutrophil','Band nucleus — curved like a C or U, no thin threads between parts');return}
 const hyp=k==='hyper',n=hyp?6:3+(rnd()<.6),rad=hyp?3.5*u:3.0*u,span=hyp?4.7:3.6,a0=rr(0,TAU),L=[];
 for(let i=0;i<n;i++){const a=a0+i*span/(n-1)+rr(-.12,.12),rr2=rad*rr(.85,1.08);L.push([Math.cos(a)*rr2,Math.sin(a)*rr2])}
 ctx.strokeStyle='#4a2872';ctx.lineCap='round';ctx.lineWidth=u*.28;for(let i=1;i<n;i++){ctx.beginPath();ctx.moveTo(...L[i-1]);ctx.quadraticCurveTo((L[i-1][0]+L[i][0])*.45,(L[i-1][1]+L[i][1])*.45,...L[i]);ctx.stroke()}
 const part=hyp?'Hypersegmented nucleus — 6 or more lobes':'Segmented nucleus — 3 to 5 lobes joined by thin chromatin threads';
 L.forEach(([x,y])=>{const p=lobe(x,y,(hyp?1.25:1.55)*u*rr(.9,1.1),(hyp?1.05:1.25)*u,rr(0,3),.1);chromatin(ctx,p,[x-2*u,y-2*u,x+2*u,y+2*u],{...NEUT_N,n:70,size:u*.45});reg(S,p,'Neutrophil',part)})}}}

function smallLymph(S){const u=S.u,R=4.5*u;return{R,draw(ctx){
 const w=wob(.03),cyt=polar(a=>R*w(a));ctx.fillStyle=radial(ctx,R,[[0,'#b9c6e6'],[.8,'#a2b4df'],[1,'#8ea2d6']]);ctx.fill(cyt);reg(S,cyt,'Lymphocyte','Thin rim of sky-blue cytoplasm');
 const n=lobe(u*.55,u*.15,3.75*u,3.55*u,rr(0,3),.04);chromatin(ctx,n,[-4*u,-4*u,5*u,4*u],{base:'#45286f',dark:'#26113f',light:'#62438f',n:300,size:u*.55,coarse:.7});
 reg(S,n,'Lymphocyte','Round, dense nucleus with clumped chromatin — fills most of the cell')}}}

function reactive(S){const u=S.u,s=S.s,B=8.4*u,str=rr(0,TAU),w=wob(.07,5),a0=rr(0,TAU),hug=[];
 [0,1.85,3.7].forEach(da=>{const a=a0+da+rr(-.25,.25),d=B+s*.45;hug.push([Math.cos(a)*d,Math.sin(a)*d,s*rr(.96,1.03)])});
 const base=a=>B*w(a)*(1+.12*Math.cos(2*(a-str)));
 /* where a red cell presses on the cell, the cytoplasm edge follows the red cell's outline */
 const rad=a=>{let r=base(a);const dx=Math.cos(a),dy=Math.sin(a);for(const[x,y,q]of hug){const qq=q+u*.25,b=dx*x+dy*y,c=x*x+y*y-qq*qq,disc=b*b-c;if(disc>0){const t=b-Math.sqrt(disc);if(t>0&&t<r)r=t}}return r};
 return{R:B*1.15,hug,focus:B*3.3,draw(ctx){const cyt=polar(rad,0,0,480);
  ctx.fillStyle=radial(ctx,B*1.12,[[0,'#ddd5df'],[.45,'#c6c3da'],[.8,'#9c9fcc'],[1,'#6f78bb']],-u*1.4,u*.4,u*2);ctx.fill(cyt);
  ctx.save();ctx.clip(cyt);soft(ctx,u*.7);ctx.lineWidth=u*2.4;ctx.strokeStyle='rgba(84,92,172,.5)';ctx.stroke(cyt);
  for(const[x,y,q]of hug){ctx.beginPath();ctx.arc(x,y,q+u*.7,0,TAU);ctx.lineWidth=u*1.8;ctx.strokeStyle='rgba(76,82,166,.6)';ctx.stroke()}soft(ctx,0);ctx.restore();
  reg(S,cyt,'Reactive lymphocyte','Abundant pale cytoplasm turning blue at the edges, scalloped where it flows around (“hugs”) the red cells');
  const n=lobe(-u*1.4,u*.4,3.6*u,3*u,rr(0,3),.09);chromatin(ctx,n,[-6*u,-4*u,3*u,5*u],{base:'#7255a7',dark:'#523888',light:'#9079bd',n:320,size:u*.5,coarse:.5});
  reg(S,n,'Reactive lymphocyte','Large oval to irregular nucleus — chromatin less clumped than a small lymphocyte')}}}

function mono(S){const u=S.u,R=8.8*u;return{R:R*1.12,focus:R*3.2,draw(ctx){
 const w=wob(.07,5),cyt=polar(a=>R*w(a),0,0,240);ctx.fillStyle=radial(ctx,R*1.05,[[0,'#cbc9de'],[.75,'#b8b8d4'],[1,'#a3a6cb']]);ctx.fill(cyt);
 dots(ctx,cyt,[-R,-R,R,R],1600,u*.12,u*.22,'#c38abd',.22,.42);
 reg(S,cyt,'Monocyte','Blue-gray “ground glass” cytoplasm with fine dust-like granules');
 const n=band(arcPts(u*.6,u*.4,u*2.4,.7,4.3,64),t=>u*(1.9+.25*Math.sin(t*7))*Math.min(1,Math.sqrt(Math.sin(Math.PI*t))*1.7));
 chromatin(ctx,n,[-5*u,-5*u,5*u,5*u],{base:'#7556a4',dark:'#55357f',light:'#a68dcb',n:650,size:u*.32,coarse:.45});
 ctx.save();ctx.clip(n);ctx.strokeStyle='rgba(78,47,124,.45)';ctx.lineWidth=u*.25;ctx.beginPath();ctx.moveTo(-u*1,-u*1.5);ctx.quadraticCurveTo(u*.5,-u*.2,u*.2,u*1.8);ctx.stroke();ctx.restore();
 reg(S,n,'Monocyte','Folded, kidney- or horseshoe-shaped nucleus with lacy chromatin');
 for(let i=0,k=rr(4,8);i<k;i++){const a=rr(0,TAU),d=rr(5.4,7.6)*u,q=u*rr(.35,.8),x=Math.cos(a)*d,y=Math.sin(a)*d;ctx.fillStyle='rgba(240,242,248,.92)';ctx.beginPath();ctx.arc(x,y,q,0,TAU);ctx.fill();ctx.lineWidth=1.2;ctx.strokeStyle='rgba(150,152,190,.6)';ctx.stroke();reg(S,circ(x,y,q*1.3),'Monocyte','Vacuole')}}}}

function eos(S){const u=S.u,R=6.7*u;return{R,draw(ctx){
 const w=wob(.03,5),cyt=polar(a=>R*w(a));ctx.fillStyle='#efd2c8';ctx.fill(cyt);reg(S,cyt,'Eosinophil','Cytoplasm packed with large, round orange-red granules');
 const L=[[-2*u,.7*u],[2*u,-.3*u]];ctx.strokeStyle='#4a2872';ctx.lineWidth=u*.35;ctx.beginPath();ctx.moveTo(...L[0]);ctx.lineTo(...L[1]);ctx.stroke();
 L.forEach(([x,y])=>{const p=lobe(x,y,2*u,1.65*u,rr(0,3),.06);chromatin(ctx,p,[x-2.2*u,y-2.2*u,x+2.2*u,y+2.2*u],{base:'#5a3381',dark:'#361a5c',light:'#7b55a4',n:80,size:u*.45});reg(S,p,'Eosinophil','Bilobed nucleus (“spectacles”)')});
 const G=[];for(let t=0;t<4000;t++){const q=u*rr(.42,.52),a=rnd()*TAU,d=Math.sqrt(rnd())*(R-q*1.3),x=Math.cos(a)*d,y=Math.sin(a)*d;
  if(L.some(([lx,ly])=>Math.hypot(x-lx,y-ly)<1.7*u)&&rnd()<.85)continue;if(G.some(g=>Math.hypot(g[0]-x,g[1]-y)<(g[2]+q)*.88))continue;G.push([x,y,q])}
 for(const[x,y,q]of G){ctx.fillStyle=radial(ctx,q,[[0,'#f5ad8e'],[.55,'#e27852'],[1,'#c9603f']],x-q*.25,y-q*.25);ctx.beginPath();ctx.arc(x,y,q,0,TAU);ctx.fill()}}}}

function baso(S){const u=S.u,R=5.6*u;return{R,draw(ctx){
 const w=wob(.04,5),cyt=polar(a=>R*w(a));ctx.fillStyle='#ddd0e8';ctx.fill(cyt);
 const n=lobe(0,0,3.2*u,2.6*u,rr(0,3),.12);chromatin(ctx,n,[-4*u,-4*u,4*u,4*u],{base:'#6c4c97',dark:'#4c2f78',light:'#8a6db4',n:120,size:u*.45});
 reg(S,cyt,'Basophil','Pale cytoplasm under the granules');reg(S,n,'Basophil','Nucleus — mostly hidden by the granules');
 for(let i=0;i<110;i++){const q=u*rr(.42,.9),a=rnd()*TAU,d=Math.sqrt(rnd())*(R-q*1.1),x=Math.cos(a)*d,y=Math.sin(a)*d;ctx.globalAlpha=rr(.82,.96);ctx.fillStyle=radial(ctx,q,[[0,'#4a2470'],[1,'#22103c']],x,y);ctx.beginPath();ctx.ellipse(x,y,q,q*rr(.75,1),rr(0,3),0,TAU);ctx.fill()}ctx.globalAlpha=1;
 reg(S,polar(a=>R*.92),'Basophil','Coarse purple-black granules (histamine, heparin) that cover the nucleus')}}}

function nrbc(S){const u=S.u,R=4.9*u;return{R,draw(ctx){
 const w=wob(.03),cyt=polar(a=>R*w(a));ctx.fillStyle=radial(ctx,R,[[0,'#d9b8c2'],[.85,'#cda6b5'],[1,'#bd95a6']]);ctx.fill(cyt);reg(S,cyt,'Nucleated RBC','Pink-gray cytoplasm — the color of hemoglobin, not sky-blue');
 const n=lobe(u*.7,-u*.2,2.2*u,2.1*u,0,.03);chromatin(ctx,n,[-2*u,-3*u,3.5*u,2.5*u],{base:'#27133d',dark:'#130722',light:'#3b2157',n:110,size:u*.4,lw:1});
 reg(S,n,'Nucleated RBC','Small, round, almost black (pyknotic) nucleus')}}}

function plasma(S){const u=S.u;return{R:7*u,draw(ctx){
 const cyt=lobe(0,0,6.6*u,4.8*u,0,.04);ctx.fillStyle=radial(ctx,6.8*u,[[0,'#6276bb'],[.75,'#5065ad'],[1,'#41559c']]);ctx.fill(cyt);
 reg(S,cyt,'Plasma cell','Deep blue cytoplasm — full of RNA for making antibody');
 ctx.save();ctx.clip(cyt);soft(ctx,u*.6);ctx.fillStyle='rgba(205,214,240,.9)';ctx.beginPath();ctx.ellipse(.4*u,0,1.9*u,1.7*u,0,0,TAU);ctx.fill();soft(ctx,0);ctx.restore();
 reg(S,lobe(.4*u,0,1.9*u,1.7*u,0,0),'Plasma cell','Pale perinuclear halo (Golgi zone)');
 const n=lobe(3*u,0,2.6*u,2.5*u,0,.03);chromatin(ctx,n,[0,-3*u,6*u,3*u],{base:'#5a3b80',dark:'#3a2060',light:'#6e5094',n:60,size:u*.35});
 ctx.fillStyle='#24113d';for(let i=0;i<9;i++){const a=i/9*TAU+rr(-.15,.15);ctx.globalAlpha=.85;ctx.beginPath();ctx.ellipse(3*u+Math.cos(a)*1.75*u,Math.sin(a)*1.75*u,.55*u,.42*u,a,0,TAU);ctx.fill()}
 ctx.beginPath();ctx.arc(3*u,0,.5*u,0,TAU);ctx.fill();ctx.globalAlpha=1;
 reg(S,n,'Plasma cell','Eccentric round nucleus with “clock-face” chromatin clumps')}}}

function blast(S,auer){const u=S.u,R=8*u;return{R,draw(ctx){
 const w=wob(.03,4),cyt=polar(a=>R*w(a));ctx.fillStyle=radial(ctx,R,[[0,'#a9b3da'],[.85,'#97a3d2'],[1,'#8291c6']]);ctx.fill(cyt);reg(S,cyt,'Myeloblast','Thin rim of blue cytoplasm, no granules');
 const n=lobe(-.4*u,0,6*u,5.8*u,rr(0,3),.03);chromatin(ctx,n,[-6.5*u,-6*u,6*u,6*u],{base:'#7b5ba9',dark:'#5f4292',light:'#9c83c4',n:1600,size:u*.17,coarse:.5,lw:1.2});
 reg(S,n,'Myeloblast','Large round nucleus with fine, even (“open”) chromatin');
 for(let i=0,k=rnd()<.5?2:3;i<k;i++){const a=rr(0,TAU),d=rr(1,3.2)*u,x=-.4*u+Math.cos(a)*d,y=Math.sin(a)*d,q=u*rr(.6,.85);ctx.fillStyle='rgba(178,172,216,.92)';ctx.beginPath();ctx.arc(x,y,q,0,TAU);ctx.fill();ctx.lineWidth=u*.12;ctx.strokeStyle='#5a478f';ctx.stroke();reg(S,circ(x,y,q*1.3),'Myeloblast','Nucleolus — pale blue-gray spot')}
 if(auer){const p=band(arcPts(0,0,6.75*u,-.3,.22,24),t=>u*.17*Math.min(1,Math.sin(Math.PI*t)*3));ctx.fillStyle='#cf2f5c';ctx.fill(p);reg(S,band(arcPts(0,0,6.75*u,-.3,.22,24),()=>u*.8),'Myeloblast','Auer rod — pink-red needle of fused granules: proves the blast is myeloid (AML)')}}}}

function mega(S){const u=S.u,R=27*u;return{R:R*1.1,focus:R*2.8,draw(ctx){
 const w=wob(.05,6),cyt=polar(a=>R*w(a),0,0,300);ctx.fillStyle=radial(ctx,R,[[0,'#ecd2e2'],[.8,'#e5c5da'],[1,'#d7b0ca']]);ctx.fill(cyt);
 dots(ctx,cyt,[-R,-R,R,R],7000,u*.14,u*.28,'#bf82b4',.3,.6);reg(S,cyt,'Megakaryocyte','Abundant pink-lilac cytoplasm full of fine granules');
 for(let i=0;i<11;i++){const x=rr(-8,8)*u,y=rr(-8,8)*u,p=lobe(x,y,rr(3.5,5.6)*u,rr(3.2,4.8)*u,rr(0,3),.1);chromatin(ctx,p,[x-6*u,y-6*u,x+6*u,y+6*u],{base:'#50307d',dark:'#341a5c',light:'#6f4c9b',n:120,size:u*.6});reg(S,p,'Megakaryocyte','Multilobed (polyploid) nucleus')}
 for(let i=0;i<14;i++){const a=rr(0,TAU),x=Math.cos(a)*(R+u*.6),y=Math.sin(a)*(R+u*.6);plateletAt(S,x,y,false,'Megakaryocyte','Platelet budding off the edge')}}}}

function plateletAt(S,x,y,act,kind='Platelet',part){const {ctx,u}=S,q=u*rr(1.1,1.7);ctx.save();ctx.translate(x,y);ctx.rotate(rr(0,TAU));
 if(act){ctx.strokeStyle='rgba(150,112,200,.8)';ctx.lineCap='round';for(let i=0,k=rr(3,6);i<k;i++){const a=rr(0,TAU),L=q*rr(1.6,2.8);ctx.lineWidth=u*rr(.12,.24);ctx.beginPath();ctx.moveTo(0,0);ctx.quadraticCurveTo(Math.cos(a+.3)*L*.5,Math.sin(a+.3)*L*.5,Math.cos(a)*L,Math.sin(a)*L);ctx.stroke()}}
 const w=wob(.18,4),p=polar(a=>q*w(a),0,0,80);ctx.fillStyle='rgba(200,176,224,.92)';ctx.fill(p);dots(ctx,p,[-q*.6,-q*.6,q*.6,q*.6],16,u*.12,u*.22,'#5b2a88',.7,.95);
 reg(S,circ(0,0,q*1.5),kind,part||(act?'Activated platelet — granular center with spiky pseudopods':'Platelet — small lilac fragment with purple granules, no nucleus'));ctx.restore()}
function platelets(S){const u=S.u;return{R:5*u,draw(){[[0,0],[1.9,.6],[.9,1.9],[-1.3,1.2],[-.4,-1.8]].forEach(([x,y],i)=>plateletAt(S,x*u,y*u,i===1||i===3))}}}

function subject(S,d,v){const k=v.k;return({
 rbc:()=>redSubject(S,d,v),rbcinc:()=>redSubject(S,d,v),retic:()=>retSubject(S),
 neut:()=>neutro(S,k),lymph:()=>k==='reactive'?reactive(S):smallLymph(S),mono:()=>mono(S),eos:()=>eos(S),baso:()=>baso(S),
 nrbc:()=>nrbc(S),plasma:()=>plasma(S),blast:()=>blast(S,k==='auer'),mega:()=>mega(S),plt:()=>platelets(S)}[d.cell]||(()=>redSubject(S,d,{k:'disc'})))()}

/* ---------- the field ---------- */
function backdrop(S,C){const {ctx}=S;ctx.fillStyle=C.bg;ctx.fillRect(0,0,W,H);
 for(let i=0;i<160;i++){const x=rr(0,W),y=rr(0,H),r=rr(60,260),tint=rnd()<.5?'255,255,255':(S.stain==='vital'?'170,200,205':'226,190,200');
  ctx.fillStyle=radial(ctx,r,[[0,`rgba(${tint},.10)`],[1,`rgba(${tint},0)`]],x,y);ctx.fillRect(x-r,y-r,2*r,2*r)}}
/* red cells spread as a monolayer: mostly separate, a few just touching */
function scatter(S,keep){const s=S.s,pts=[];for(let t=0;t<9000;t++){const x=rr(-s,W+s),y=rr(-s,H+s);
  if(keep.some(o=>Math.hypot(o.x-x,o.y-y)<o.r+s*1.02))continue;if(pts.some(p=>Math.hypot(p.x-x,p.y-y)<s*2.02*rr(.9,1)))continue;pts.push({x,y})}
 return pts.sort((a,b)=>Math.hypot(a.x-W/2,a.y-H/2)-Math.hypot(b.x-W/2,b.y-H/2))}

/* paint the slide for one specimen variant; returns the canvas and its tappable regions */
export function paintSmear(d,v){const c=document.createElement('canvas');c.width=W;c.height=H;const ctx=c.getContext('2d');
 const k=v.k||'',stain=d.cell==='retic'||(d.cell==='rbcinc'&&k==='hbh')?'vital':d.cell==='rbcinc'&&k==='heinz'?'cv':'wright',vital=stain!=='wright';
 const s=d.cell==='mega'?24:['rbc','rbcinc','retic'].includes(d.cell)?66:d.cell==='plt'?60:50;
 const S={ctx,regions:[],s,u:s/3.75,stain},C=PAL[stain];
 backdrop(S,C);
 const cx=W/2,cy=H/2,sub=subject(S,d,v),hug=(sub.hug||[]).map(([x,y,q])=>({x:cx+x,y:cy+y,r:q}));
 const pts=scatter(S,[{x:cx,y:cy,r:sub.R},...hug]);
 pts.forEach((p,i)=>redCell(S,p.x,p.y,(sub.mix&&sub.mix(i))||{}));
 hug.forEach(h=>redCell(S,h.x,h.y,{r:h.r}));
 if(!vital){/* platelets lie in the gaps between red cells */
  const n=d.cell==='plt'?18:4+(rnd()*5|0);for(let t=0,m=0;t<3000&&m<n;t++){const x=rr(40,W-40),y=rr(40,H-40);
   if(pts.some(p=>Math.hypot(p.x-x,p.y-y)<s*1.12)||hug.some(h=>Math.hypot(h.x-x,h.y-y)<h.r*1.12)||Math.hypot(x-cx,y-cy)<sub.R+s*.6)continue;plateletAt(S,x,y,d.cell==='plt'&&rnd()<.3);m++}}
 ctx.save();ctx.translate(cx,cy);sub.draw(ctx);ctx.restore();
 /* a touch of softness and a darker field edge, like a real photomicrograph */
 const o=document.createElement('canvas');o.width=W;o.height=H;const x=o.getContext('2d');x.filter='blur(0.7px)';x.drawImage(c,0,0);x.filter='none';
 x.fillStyle=radial(x,W*.62,[[0,'rgba(0,0,0,0)'],[1,'rgba(60,40,50,.10)']],W/2,H/2,H*.45);x.fillRect(0,0,W,H);
 return{canvas:o,regions:S.regions,w:W,h:H,bg:C.bg,focus:sub.focus||Math.max(sub.R*3.2,s*9)}}

/* name of the cell or part under canvas point x, y */
export function pickSmear(sm,x,y){for(let i=sm.regions.length-1;i>=0;i--)if(probe.isPointInPath(sm.regions[i].p,x,y)){const r=sm.regions[i];return{kind:r.kind,part:r.part}}return null}
