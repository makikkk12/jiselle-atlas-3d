/* Runs before first paint: compact layout inside the Android app or the installed phone app. */
if(/BodyFluids3DApp/.test(navigator.userAgent)||(matchMedia('(display-mode: standalone)').matches&&Math.min(screen.width,screen.height)<760))document.documentElement.classList.add('android');
