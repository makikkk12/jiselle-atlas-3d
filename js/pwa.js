/* Offline support (service worker) and the Install button. */
const btn=document.getElementById('install'),dlg=document.getElementById('iosdlg');
const inApk=/BodyFluids3DApp/.test(navigator.userAgent);
const standalone=matchMedia('(display-mode: standalone)').matches||navigator.standalone===true;
let deferred=null;
if('serviceWorker' in navigator&&/^https?:$/.test(location.protocol))navigator.serviceWorker.register('sw.js').catch(()=>{});
addEventListener('beforeinstallprompt',e=>{e.preventDefault();deferred=e;if(!inApk)btn.hidden=false});
addEventListener('appinstalled',()=>{btn.hidden=true;deferred=null});
const ios=/iphone|ipad|ipod/i.test(navigator.userAgent)||(navigator.platform==='MacIntel'&&navigator.maxTouchPoints>1);
if(ios&&!standalone&&!inApk)btn.hidden=false;
async function install(){if(deferred){deferred.prompt();try{await deferred.userChoice}catch(e){}deferred=null;btn.hidden=true}else dlg.hidden=false}
btn.addEventListener('click',install);
document.querySelectorAll('[data-install]').forEach(b=>b.addEventListener('click',install));
dlg.querySelector('button').addEventListener('click',()=>{dlg.hidden=true});
dlg.addEventListener('click',e=>{if(e.target===dlg)dlg.hidden=true});
addEventListener('keydown',e=>{if(e.key==='Escape')dlg.hidden=true});
if(inApk||standalone)document.querySelectorAll('.web-only').forEach(e=>{e.hidden=true});
