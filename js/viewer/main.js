/* 3D stage: renderer, lighting, scene building, picking and the render loop. */
import * as THREE from 'three';
import {OrbitControls} from 'three/addons/controls/OrbitControls.js';
import {RoomEnvironment} from 'three/addons/environments/RoomEnvironment.js';
import {EffectComposer} from 'three/addons/postprocessing/EffectComposer.js';
import {RenderPass} from 'three/addons/postprocessing/RenderPass.js';
import {UnrealBloomPass} from 'three/addons/postprocessing/UnrealBloomPass.js';
import {OutputPass} from 'three/addons/postprocessing/OutputPass.js';
import {C,Y,noiseTex,rnd,rr,setSeed,tag} from './materials.js';
import {baso,blast,eos,lymph,mega,mono,neut,nrbc,plasmaC,plt,rbc,rbcInc,retic} from './cells.js';
import {FAC,sperm} from './micro.js';
import {bagC,cup,froth,readCard,tube} from './containers.js';
import {paintSmear,pickSmear} from './smear.js';
const stage=document.getElementById('stage'),tip=document.getElementById('tip');
const renderer=new THREE.WebGLRenderer({antialias:true,powerPreference:'high-performance'});
renderer.setPixelRatio(Math.min(devicePixelRatio,2));
renderer.toneMapping=THREE.ACESFilmicToneMapping;renderer.toneMappingExposure=1.1;
stage.prepend(renderer.domElement);
const scene=new THREE.Scene();
const pmrem=new THREE.PMREMGenerator(renderer);
scene.environment=pmrem.fromScene(new RoomEnvironment(renderer),.04).texture;
const camera=new THREE.PerspectiveCamera(35,1,.05,4000);
const controls=new OrbitControls(camera,renderer.domElement);controls.enableDamping=true;controls.dampingFactor=.08;
const composer=new EffectComposer(renderer);composer.addPass(new RenderPass(scene,camera));
const bloom=new UnrealBloomPass(new THREE.Vector2(512,512),.32,.55,.88);composer.addPass(bloom);composer.addPass(new OutputPass());

/* lights */
const key=new THREE.DirectionalLight('#ffffff',1.7);key.position.set(5,9,7);scene.add(key);
const rim=new THREE.DirectionalLight('#ff4d63',1.6);rim.position.set(-7,3,-6);scene.add(rim);
const fill=new THREE.DirectionalLight('#8f7dff',.7);fill.position.set(-6,-3,5);scene.add(fill);

/* backdrop sphere (opaque so transmissive liquids see it) */
const bgc=document.createElement('canvas');bgc.width=4;bgc.height=256;{const x=bgc.getContext('2d'),g=x.createLinearGradient(0,0,0,256);g.addColorStop(0,'#2a2133');g.addColorStop(.55,'#120f17');g.addColorStop(1,'#050407');x.fillStyle=g;x.fillRect(0,0,4,256)}
const bgTex=new THREE.CanvasTexture(bgc);bgTex.colorSpace=THREE.SRGBColorSpace;
const bg=new THREE.Mesh(new THREE.SphereGeometry(1500,32,16),new THREE.MeshBasicMaterial({map:bgTex,side:THREE.BackSide,fog:false,depthWrite:false}));bg.userData.nopick=1;scene.add(bg);

/* drifting dust for depth */
const dustG=new THREE.BufferGeometry(),dp=new Float32Array(900*3);for(let i=0;i<dp.length;i++)dp[i]=(Math.random()-.5)*2;dustG.setAttribute('position',new THREE.BufferAttribute(dp,3));
const dust=new THREE.Points(dustG,new THREE.PointsMaterial({color:'#d9c9ff',size:.006,transparent:true,opacity:.5,depthWrite:false,sizeAttenuation:true}));dust.userData.nopick=1;scene.add(dust);

/* ---------- scene building ---------- */
let cur=null,anim=[],mode='spec',spin=true,fieldBox=null,smearOn=false;
/* Stained-slide view: a flat painted smear seen straight down; drag pans instead of rotating. */
const slideBg=new THREE.Color();
function setSmear(on){smearOn=on;bg.visible=dust.visible=!on;scene.background=on?slideBg:null;controls.enableRotate=!on;
 controls.mouseButtons.LEFT=on?THREE.MOUSE.PAN:THREE.MOUSE.ROTATE;controls.touches.ONE=on?THREE.TOUCH.PAN:THREE.TOUCH.ROTATE;controls.screenSpacePanning=true}
function buildSmear(d,v){const sm=paintSmear(d,v),tex=new THREE.CanvasTexture(sm.canvas);tex.colorSpace=THREE.SRGBColorSpace;tex.anisotropy=renderer.capabilities.getMaxAnisotropy();
 const PW=100,PH=PW*sm.h/sm.w,plane=new THREE.Mesh(new THREE.PlaneGeometry(PW,PH),new THREE.MeshBasicMaterial({map:tex,toneMapped:false}));plane.userData.smear=sm;cur.userData.main.add(plane);
 slideBg.set(sm.bg);setSmear(true);cur.userData.plane={PW,PH,focus:sm.focus/sm.w*PW};fitSmear()}
function fitSmear(){const P=cur&&cur.userData.plane;if(!P)return;const t=2*Math.tan(THREE.MathUtils.degToRad(camera.fov/2)),a=camera.aspect||1;
 const dist=Math.max(P.focus/a,P.focus*.72)/t;controls.target.set(0,0,0);camera.up.set(0,1,0);camera.position.set(0,0,dist);
 controls.minDistance=P.focus*.18/t;controls.maxDistance=Math.max(P.PH,P.PW/a)/t*1.02;camera.near=.05;camera.far=dist*20;camera.updateProjectionMatrix();controls.update()}
function dispose(o){o.traverse(c=>{if(c.geometry)c.geometry.dispose();const ms=c.material?[].concat(c.material):[];ms.forEach(m=>{for(const k in m)if(m[k]&&m[k].isTexture&&m[k]!==noiseTex)m[k].dispose();m.dispose()})})}
function sprite(text,size=1){const c=document.createElement('canvas');c.width=256;c.height=96;const x=c.getContext('2d');x.font='700 54px Archivo, Arial';x.fillStyle='#ffffff';x.textAlign='center';x.fillText(text,128,66);const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;const s=new THREE.Sprite(new THREE.SpriteMaterial({map:t,transparent:true,depthWrite:false}));s.scale.set(size*2.67,size,1);s.userData.nopick=1;return s}
function scaleBar(len,text,pos,th){const g=new THREE.Group(),b=new THREE.Mesh(new THREE.BoxGeometry(len,th,th),new THREE.MeshBasicMaterial({color:'#ffffff'}));g.add(b);const s=sprite(text,th*7);s.position.y=-th*5;g.add(s);g.position.copy(pos);g.userData.nopick=1;b.userData.nopick=1;return g}
function layersFor(d,v){return v.layers||[[d.fill,v.c,v.t,d.n+' — '+v.n.toLowerCase(),v.r||0]]}
function frame(obj,k=1.15){const s=new THREE.Box3().setFromObject(obj).getBoundingSphere(new THREE.Sphere()),dist=s.radius/Math.sin(THREE.MathUtils.degToRad(camera.fov/2))*k;controls.target.copy(s.center);const dir=new THREE.Vector3(.35,.22,1).normalize();camera.position.copy(s.center).addScaledVector(dir,dist);controls.minDistance=dist*.25;controls.maxDistance=dist*3;camera.near=dist/200;camera.far=dist*60;camera.updateProjectionMatrix();bg.scale.setScalar(dist/40);dust.scale.setScalar(dist*1.4);dust.material.size=dist*.004;return s}
function build(d,v,s){setSeed([...d.id+v.n].reduce((a,c)=>a*31+c.charCodeAt(0)|0,7));if(cur){scene.remove(cur);dispose(cur)}anim=[];fieldBox=null;cur=new THREE.Group();scene.add(cur);mode=s.mode;scene.fog=null;bg.material.color.set('#ffffff');
 const main=new THREE.Group();cur.add(main);cur.userData.main=main;setSmear(false);
 if(d.cell&&s.mode==='smear'){buildSmear(d,v);opts(s);return}
 if(d.cell){let o;if(d.cell==='rbc'||d.cell==='rbcinc'){o=d.cell==='rbc'?rbc(v.k):rbcInc(v.k);o.rotation.x=.9}else if(d.cell==='plt'){o=new THREE.Group();for(let i=0;i<7;i++){const p=plt(i>3);p.position.set(rr(-7,7),rr(-4,4),rr(-3,3));p.rotation.set(rnd()*3,rnd()*3,0);o.add(p)}const r=rbc();r.position.set(11,0,-2);r.rotation.x=-1;r.userData.kind='Red blood cell (for size)';o.add(r)}
  else o={neut:()=>neut(v.k),lymph:()=>lymph(v.k),mono,eos,baso,retic,nrbc,plasma:plasmaC,blast:()=>blast(v.k==='auer'),mega}[d.cell]();main.add(o);
  if(d.cell!=='rbc'&&d.cell!=='rbcinc'&&d.cell!=='plt'){const bb=new THREE.Box3().setFromObject(o),R=bb.max.x;[[R+5.5,2.5,-1],[R+3.5,-4.5,1.5]].forEach(p=>{const r=rbc('disc',d.cell==='retic'?'#5f8d8a':undefined);r.position.set(...p);r.rotation.set(-1+rnd(),rnd(),0);r.userData.kind='Red blood cell (for size, ~7.5 µm)';main.add(r)})}
  const bb=new THREE.Box3().setFromObject(main);{const sm=d.cell==='plt'||d.cell==='rbc'||d.cell==='rbcinc'||d.cell==='retic',L=d.cell==='mega'?20:sm?5:10;main.add(scaleBar(L,L+' µm',new THREE.Vector3((bb.min.x+bb.max.x)/2,bb.min.y-(d.cell==='mega'?6:2.5),0),d.cell==='mega'?.5:sm?.12:.22))}
  frame(main,1.05);bg.material.color.set('#e8d6ff');}
 /* The read-through card is only for judging the clarity of light fluids: not blood, blood products, stool, pus or sputum. */
 else if(s.mode==='spec'){const card=readCard(d.box==='rack'||d.box==='multi'?13:8);if(d.g!=='Blood'&&d.g!=='Blood bank'&&!['stool','pus','sputum'].includes(d.id))cur.add(card);
  const disk=new THREE.Mesh(new THREE.CylinderGeometry(d.box==='rack'||d.box==='multi'?7.5:4.6,d.box==='rack'||d.box==='multi'?7.7:4.8,.3,96),new THREE.MeshPhysicalMaterial({color:'#121016',roughness:.55,clearcoat:.6,clearcoatRoughness:.3,envMapIntensity:.25}));disk.position.y=-.16;cur.add(tag(disk,'Lab bench'));
  if(d.box==='rack'){d.rack.forEach((t,i)=>{const tb=tube({cap:t[0],tl:[t[1],t[2]],num:String(i+1),layers:[[d.fill,'#6a0610',1,'Blood in '+t[1]+' tube ('+t[2]+')']]});tb.position.x=(i-2.5)*1.75;main.add(tb);const sp=sprite(String(i+1),.8);sp.position.set(tb.position.x,11.6,0);cur.add(sp)});card.position.set(0,6,-2.2)}
  else if(d.box==='multi'){d.tubes.forEach((nm,i)=>{const pc=v.per?v.per[i]:[v.c,v.t];const tb=tube({cap:d.cap,tl:['CSF tube '+(i+1),nm],num:String(i+1),layers:[[d.fill,pc[0],pc[1],'Tube '+(i+1)+' ('+nm+')']]});tb.position.x=(i-1.5)*1.9;main.add(tb)});card.position.set(0,6,-2.2)}
  else if(d.box==='cup'){main.add(cup({layers:layersFor(d,v),froth:d.froth,tl:d.tl||[d.n,'']}));card.position.set(0,4.4,-3.6)}
  else if(d.box==='bag'){main.add(bagC({small:d.small,name:d.bag[0],sub:d.bag[1],layers:layersFor(d,v)}));card.position.set(0,d.small?3.6:6.4,-2.8)}
  else{main.add(tube({cap:d.cap,tl:d.tl,layers:layersFor(d,v),froth:d.froth,flecks:d.flecks}));card.position.set(0,5.4,-1.8)}
  main.add(scaleBar(1,'1 cm',new THREE.Vector3(d.box==='cup'?-3.4:d.box==='bag'?-4.6:d.box==='tube'?-1.8:-6.4,.4,1.6),.05));
  frame(cur,.9);controls.target.y=d.box==='cup'?2.6:d.box==='bag'?(d.small?3.8:6.2):5;}
 else{const W=84,H=52,Dd=36,list=v.micro||d.micro,placed=[];fieldBox=new THREE.Vector3(W/2,H/2,Dd/2);
  for(const [k,n] of list)for(let i=0;i<n;i++){const o=FAC[k]();o.userData.kind=o.userData.kind||NAMES[k];const r=new THREE.Box3().setFromObject(o).getBoundingSphere(new THREE.Sphere()).radius;let p,t=0;do{p=new THREE.Vector3(rr(-W/2,W/2),rr(-H/2,H/2),rr(-Dd/2,Dd/2));t++}while(t<30&&placed.some(q=>q.p.distanceTo(p)<q.r+r*.8));placed.push({p,r});o.position.copy(p);o.rotation.set(rnd()*6,rnd()*6,rnd()*6);if(k==='sperm')o.rotation.set(0,rnd()*6,rr(-.4,.4));o.userData.av=new THREE.Vector3(rr(-.15,.15),rr(-.15,.15),rr(-.15,.15));o.userData.dv=new THREE.Vector3(rr(-.6,.6),rr(-.4,.4),rr(-.3,.3));main.add(o);anim.push(o)}
  const tint=C(v.c&&v.c!=='#000'?v.c:(v.per?v.per[0][0]:'#f0c95a'));const fogc=tint.clone().multiplyScalar(.22);scene.fog=new THREE.FogExp2(fogc,.0042);bg.material.color.copy(tint).lerp(C('#ffffff'),.3).multiplyScalar(2.4);
  cur.userData.empty=!anim.length;main.add(scaleBar(10,'10 µm',new THREE.Vector3(-W/2+10,-H/2-4,Dd/2-4),.3));
  const s0=new THREE.Sphere(new THREE.Vector3(),48);controls.target.set(0,0,0);const dist=48/Math.sin(THREE.MathUtils.degToRad(camera.fov/2))*.9;camera.position.set(0,6,dist);controls.minDistance=8;controls.maxDistance=dist*2.2;camera.near=.5;camera.far=dist*60;camera.updateProjectionMatrix();bg.scale.setScalar(dist/40);dust.scale.setScalar(dist*1.4);dust.material.size=dist*.004}
 opts(s)}
const NAMES=window.SPEC.NAMES;
function opts(s){spin=s.spin;document.getElementById('hint').textContent=smearOn?'Wright-stained slide · drag to move · pinch or scroll to zoom · tap a cell to name it':cur&&cur.userData.empty?'Normally almost cell-free — nothing to see at this magnification':'Drag to rotate · tap a part to name it'}

/* ---------- picking ---------- */
const ray=new THREE.Raycaster(),ptr=new THREE.Vector2();let downAt=null;
function labelAt(e){const b=renderer.domElement.getBoundingClientRect();ptr.set((e.clientX-b.left)/b.width*2-1,-(e.clientY-b.top)/b.height*2+1);ray.setFromCamera(ptr,camera);const hits=ray.intersectObjects(cur?cur.children:[],true).filter(h=>{let o=h.object;while(o){if(o.userData.nopick)return false;o=o.parent}return true});if(!hits.length)return null;{const h=hits[0],sm=h.object.userData.smear;if(sm)return h.uv?pickSmear(sm,h.uv.x*sm.w,(1-h.uv.y)*sm.h):null}let o=(hits.find(h=>!h.object.userData.soft)||hits[0]).object,part=null,kind=null;while(o){if(!part&&o.userData.label)part=o.userData.label;if(!kind&&o.userData.kind)kind=o.userData.kind;o=o.parent}return{part,kind}}
function showTip(e,l){if(!l){tip.style.opacity=0;return}const b=stage.getBoundingClientRect();tip.innerHTML='';if(l.kind){const k=document.createElement('b');k.textContent=l.kind;tip.append(k)}if(l.part&&l.part!==l.kind)tip.append(document.createTextNode(l.part));let x=e.clientX-b.left+14,y=e.clientY-b.top+14;tip.style.opacity=1;const w=tip.offsetWidth,h=tip.offsetHeight;if(x+w>b.width-8)x=e.clientX-b.left-w-14;if(y+h>b.height-8)y=e.clientY-b.top-h-14;tip.style.left=Math.max(6,x)+'px';tip.style.top=Math.max(6,y)+'px'}
let hov=0;renderer.domElement.addEventListener('pointermove',e=>{if(e.pointerType!=='mouse'||e.buttons||(window.view3d.quiz&&!window.view3d.quiz.tips))return;if(hov)return;hov=requestAnimationFrame(()=>{hov=0;showTip(e,labelAt(e))})});
/* Tap or click names a part. On touch, a finger lifting off fires pointerleave right after pointerup,
   so only a mouse leaving the stage hides the label; a touch label stays until the next drag or tap. */
let touches=0;
renderer.domElement.addEventListener('pointerdown',e=>{if(e.pointerType!=='mouse'){touches++;tip.style.opacity=0}downAt=touches>1?null:[e.clientX,e.clientY]});
renderer.domElement.addEventListener('pointerup',e=>{if(e.pointerType!=='mouse')touches=Math.max(0,touches-1);if(downAt&&Math.hypot(e.clientX-downAt[0],e.clientY-downAt[1])<(e.pointerType==='mouse'?6:12)){const l=labelAt(e),q=window.view3d.quiz;if(q&&q.onTap){if(q.onTap(l))showTip(e,l);else tip.style.opacity=0}else showTip(e,l)}downAt=null});
renderer.domElement.addEventListener('pointercancel',e=>{if(e.pointerType!=='mouse')touches=Math.max(0,touches-1);downAt=null});
renderer.domElement.addEventListener('pointerleave',e=>{if(e.pointerType==='mouse')tip.style.opacity=0});

/* ---------- loop ---------- */
function size(){const w=stage.clientWidth,h=stage.clientHeight;if(!w||!h)return;renderer.setSize(w,h,false);composer.setSize(w,h);bloom.setSize(w,h);camera.aspect=w/h;camera.updateProjectionMatrix();if(smearOn)fitSmear()}
const ro=new ResizeObserver(size);ro.observe(stage);size();
const clock=new THREE.Clock(),tmp=new THREE.Object3D(),va=new THREE.Vector3(),vb=new THREE.Vector3(),reduce=matchMedia('(prefers-reduced-motion: reduce)').matches;
function loop(){requestAnimationFrame(loop);if(!stage.clientWidth)return;const dt=Math.min(clock.getDelta(),.05),t=clock.elapsedTime;controls.update();
 if(cur){const main=cur.userData.main;if(smearOn){const P=cur.userData.plane,t=controls.target,dx=THREE.MathUtils.clamp(t.x,-P.PW/2,P.PW/2)-t.x,dy=THREE.MathUtils.clamp(t.y,-P.PH/2,P.PH/2)-t.y;if(dx||dy){t.x+=dx;t.y+=dy;camera.position.x+=dx;camera.position.y+=dy}}
  else if(spin&&!reduce&&mode!=='micro-field')main.rotation.y+=dt*(fieldBox?.04:.28);
  if(fieldBox&&!reduce)for(const o of anim){const u=o.userData;if(u.swim){o.translateX(u.swim*dt);o.rotation.y+=Math.sin(t*1.3+u.tail.ph)*dt*.25}else{o.rotation.x+=u.av.x*dt;o.rotation.y+=u.av.y*dt;o.position.addScaledVector(u.dv,dt)}if(u.jerk!==undefined){o.rotation.z+=Math.sin(t*11+u.jerk)*dt*.9;o.position.x+=Math.sin(t*6+u.jerk)*dt*1.5}for(const a of ['x','y','z']){if(o.position[a]>fieldBox[a]+6)o.position[a]=-fieldBox[a]-6;else if(o.position[a]<-fieldBox[a]-6)o.position[a]=fieldBox[a]+6}}
  for(const o of anim){const tl=o.userData.tail;if(!tl)continue;const N=tl.N,seg=1.45;for(let i=0;i<N;i++){const f=i/N,f2=(i+1)/N;va.set(-7.2-i*seg,(0.15+3.3*f)*Math.sin(i*.42-t*9+tl.ph),0);vb.set(-7.2-(i+1)*seg,(0.15+3.3*f2)*Math.sin((i+1)*.42-t*9+tl.ph),0);const L=va.distanceTo(vb);tmp.position.copy(va).add(vb).multiplyScalar(.5);tmp.quaternion.setFromUnitVectors(Y,vb.clone().sub(va).normalize());const r=.3*(1-f)+.07;tmp.scale.set(r,L,r);tmp.updateMatrix();tl.tm.setMatrixAt(i,tmp.matrix)}tl.tm.instanceMatrix.needsUpdate=true}}
 dust.rotation.y=t*.01;
 if(smearOn)renderer.render(scene,camera);else composer.render()}
window.view3d={dbg:{camera,controls},show:(d,v,s)=>{try{build(d,v,s)}catch(err){console.error(err)}},opts,hideTip:()=>{tip.style.opacity=0},quiz:null};
document.getElementById('load').remove();
window.SPECUI.render();loop();
