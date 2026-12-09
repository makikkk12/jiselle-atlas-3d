/* Service worker: precaches the whole site so it works offline, then refreshes files in the background.
   Bump VERSION whenever you publish changes. */
const VERSION='jiselle-atlas-v7';
const ASSETS=[
 "./",
 "./assets/fonts/archivo-latin-500-normal.woff2",
 "./assets/fonts/archivo-latin-700-normal.woff2",
 "./assets/fonts/archivo-latin-800-normal.woff2",
 "./assets/fonts/ibm-plex-sans-latin-400-normal.woff2",
 "./assets/fonts/ibm-plex-sans-latin-500-normal.woff2",
 "./assets/fonts/ibm-plex-sans-latin-600-normal.woff2",
 "./css/about.css",
 "./css/android.css",
 "./css/base.css",
 "./css/explorer.css",
 "./css/fonts.css",
 "./css/glossary.css",
 "./css/nav.css",
 "./css/quiz.css",
 "./icons/apple-touch-icon.png",
 "./icons/favicon-64.png",
 "./icons/icon-192.png",
 "./icons/icon-512.png",
 "./icons/maskable-512.png",
 "./index.html",
 "./js/app.js",
 "./js/boot.js",
 "./js/data/glossary.js",
 "./js/data/specimens.js",
 "./js/pwa.js",
 "./js/quiz.js",
 "./js/ui.js",
 "./js/viewer/cells.js",
 "./js/viewer/containers.js",
 "./js/viewer/main.js",
 "./js/viewer/materials.js",
 "./js/viewer/micro.js",
 "./js/viewer/smear.js",
 "./manifest.webmanifest",
 "./vendor/three/addons/controls/OrbitControls.js",
 "./vendor/three/addons/environments/RoomEnvironment.js",
 "./vendor/three/addons/postprocessing/EffectComposer.js",
 "./vendor/three/addons/postprocessing/MaskPass.js",
 "./vendor/three/addons/postprocessing/OutputPass.js",
 "./vendor/three/addons/postprocessing/Pass.js",
 "./vendor/three/addons/postprocessing/RenderPass.js",
 "./vendor/three/addons/postprocessing/ShaderPass.js",
 "./vendor/three/addons/postprocessing/UnrealBloomPass.js",
 "./vendor/three/addons/shaders/CopyShader.js",
 "./vendor/three/addons/shaders/LuminosityHighPassShader.js",
 "./vendor/three/addons/shaders/OutputShader.js",
 "./vendor/three/three.module.min.js"
];
self.addEventListener('install',e=>{e.waitUntil(caches.open(VERSION).then(c=>c.addAll(ASSETS)).then(()=>self.skipWaiting()))});
self.addEventListener('activate',e=>{e.waitUntil(caches.keys().then(ks=>Promise.all(ks.filter(k=>k!==VERSION).map(k=>caches.delete(k)))).then(()=>self.clients.claim()))});
self.addEventListener('fetch',e=>{
  const req=e.request,url=new URL(req.url);
  if(req.method!=='GET'||url.origin!==location.origin||url.pathname.endsWith('.apk'))return;
  e.respondWith(caches.open(VERSION).then(async c=>{
    const hit=await c.match(req,{ignoreSearch:true})||(req.mode==='navigate'?await c.match('./'):undefined);
    const net=fetch(req).then(res=>{if(res.ok)c.put(req,res.clone());return res}).catch(()=>hit);
    return hit||net;
  }));
});
