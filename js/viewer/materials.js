/* Shared random numbers, materials and geometry helpers. */
import * as THREE from 'three';
const Y=new THREE.Vector3(0,1,0);
/* seeded random so each specimen looks the same every visit */
let seed=1;const setSeed=v=>{seed=v};const rnd=()=>{seed|=0;seed=seed+0x6D2B79F5|0;let t=Math.imul(seed^seed>>>15,1|seed);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296};
const rr=(a,b)=>a+(b-a)*rnd();

/* chromatin bump texture */
const nc=document.createElement('canvas');nc.width=nc.height=256;{const x=nc.getContext('2d');x.fillStyle='#808080';x.fillRect(0,0,256,256);for(let i=0;i<900;i++){const v=Math.random()*255|0;x.fillStyle=`rgba(${v},${v},${v},.55)`;x.beginPath();x.arc(Math.random()*256,Math.random()*256,Math.random()*7+1,0,7);x.fill()}}
const noiseTex=new THREE.CanvasTexture(nc);noiseTex.wrapS=noiseTex.wrapT=THREE.RepeatWrapping;noiseTex.repeat.set(3,2);

/* materials */
const C=c=>new THREE.Color(c);
const M={
 rbc:(c='#a8121d')=>new THREE.MeshPhysicalMaterial({color:c,roughness:.33,clearcoat:.55,clearcoatRoughness:.3,sheen:.8,sheenColor:C('#ff8080'),sheenRoughness:.45,side:THREE.DoubleSide}),
 memb:(c,tr=.92,ad=9)=>new THREE.MeshPhysicalMaterial({color:c,transmission:tr,thickness:4,roughness:.2,ior:1.37,attenuationColor:C(c),attenuationDistance:ad,sheen:.35,sheenColor:C('#ffffff'),sheenRoughness:.7,side:THREE.DoubleSide}),
 nuc:(c='#3d2170')=>new THREE.MeshPhysicalMaterial({color:c,roughness:.62,bumpMap:noiseTex,bumpScale:1.2,sheen:1,sheenColor:C('#a88ce6'),sheenRoughness:.6,side:THREE.DoubleSide}),
 gran:(c,r=.45,e='#000000')=>new THREE.MeshStandardMaterial({color:c,roughness:r,emissive:e}),
 xtal:(c='#ffffff',e='#000000',ei=0)=>new THREE.MeshPhysicalMaterial({color:c,emissive:e,emissiveIntensity:ei,transmission:1,thickness:1.5,roughness:.03,ior:1.6,iridescence:.85,iridescenceIOR:1.4,clearcoat:1,side:THREE.DoubleSide}),
 liq:(c,t,r=0)=>new THREE.MeshPhysicalMaterial({color:c,roughness:.08+t*.3+r,transmission:1-t,thickness:1.2,ior:1.34,attenuationColor:C(c),attenuationDistance:.5+3*(1-t),clearcoat:.35,clearcoatRoughness:.15,envMapIntensity:t>.8?.2:.8,specularIntensity:.5,side:THREE.DoubleSide}),
 glass:()=>new THREE.MeshPhysicalMaterial({color:'#ffffff',roughness:.04,metalness:0,transparent:true,opacity:.07,clearcoat:1,clearcoatRoughness:.04,specularIntensity:.8,envMapIntensity:.8,side:THREE.DoubleSide,depthWrite:false}),
};
const tag=(o,l,k)=>{o.userData.label=l;if(k)o.userData.kind=k;return o};
function bump(g,a=.04,s=1,f=1){const p=g.attributes.position,v=new THREE.Vector3(),W=[];let q=Math.abs(s*9301+49297)%233280;const r=()=>(q=(q*9301+49297)%233280)/233280;for(let k=0;k<6;k++){const d=new THREE.Vector3(r()-.5,r()-.5,r()-.5).normalize();W.push([d,(1.1+r()*2.4)*f,r()*6.3,1/(1+k*.6)])}for(let i=0;i<p.count;i++){v.fromBufferAttribute(p,i);let n=0;for(const w of W)n+=Math.sin(v.dot(w[0])*w[1]+w[2])*w[3];n=1+a*n*.55;p.setXYZ(i,v.x*n,v.y*n,v.z*n)}g.computeVertexNormals();return g}
function link(a,b,r,m){const d=new THREE.Vector3().subVectors(b,a),L=d.length(),me=new THREE.Mesh(new THREE.CylinderGeometry(r,r,L,10),m);me.position.copy(a).addScaledVector(d,.5);me.quaternion.setFromUnitVectors(Y,d.normalize());return me}
function lobes(pts,r,m,label){const g=new THREE.Group();pts.forEach((p,i)=>{const s=new THREE.Mesh(bump(new THREE.SphereGeometry(r*rr(.88,1.1),40,28),.09,i*3+1,1.6),m);s.position.copy(p);s.scale.set(1.15,.95,.8);s.rotation.set(rnd()*3,rnd()*3,0);g.add(s)});for(let i=1;i<pts.length;i++)g.add(link(pts[i-1],pts[i],r*.17,m));return tag(g,label)}
function granules(n,r,col,R,avoid,label,mat){const im=new THREE.InstancedMesh(new THREE.SphereGeometry(r,10,8),mat||M.gran(col),n),o=new THREE.Object3D();let k=0,tries=0;while(k<n&&tries++<n*40){const p=new THREE.Vector3(rr(-1,1),rr(-1,1),rr(-1,1));if(p.length()>1)continue;p.multiplyScalar(R*.86);if(avoid.some(a=>p.distanceTo(a.p)<a.r))continue;o.position.copy(p);o.scale.setScalar(rr(.7,1.25));o.updateMatrix();im.setMatrixAt(k++,o.matrix)}im.count=k;return tag(im,label)}
const body=(R,c,label,tr,ad)=>tag(new THREE.Mesh(bump(new THREE.SphereGeometry(R,80,56),.022,R,1.4),M.memb(c,tr,ad)),label);
export {C,M,Y,body,bump,granules,link,lobes,nc,noiseTex,rnd,rr,setSeed,tag};
