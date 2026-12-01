export function toggleTheme() {
  const root = document.documentElement;
  const next = root.classList.contains("dark") ? "light" : "dark";
  root.classList.toggle("dark", next === "dark");
  root.style.colorScheme = next;
  try {
    localStorage.setItem("theme", next);
  } catch {}
}

/** Session key for the first-visit intro. */
export const INTRO_KEY = "ar_intro_seen";

/**
 * Runs before first paint.
 * 1. Restores light/dark (saved choice, else the OS setting) with no flash.
 * 2. Arms the intro on every hard load of the home page and on the first
 *    page of a session elsewhere (~1.9 s): never with reduced
 *    motion, never on the hidden rooms. The intro is pure CSS over content
 *    that is already server-rendered underneath, so it never delays LCP or
 *    hides anything from crawlers. Any key, click, touch or wheel skips it,
 *    and it removes itself after ~2s regardless.
 */
export const themeInitScript = `(function(){
var d=document.documentElement;
try{var t=localStorage.getItem('theme');if(t!=='light'&&t!=='dark'){t=matchMedia('(prefers-color-scheme: dark)').matches?'dark':'light'}
d.classList.toggle('dark',t==='dark');d.style.colorScheme=t;if(localStorage.getItem('ar_skin')==='velvet')d.classList.add('skin-velvet');}catch(e){}
try{
var p=location.pathname;
if((p==='/'||!sessionStorage.getItem('${INTRO_KEY}'))&&!matchMedia('(prefers-reduced-motion: reduce)').matches&&!/^\\/(admin|vault)/.test(p)&&!/bot|crawl|spider|slurp|lighthouse|pagespeed/i.test(navigator.userAgent)){
sessionStorage.setItem('${INTRO_KEY}','1');d.setAttribute('data-intro','');
var done=function(){d.removeAttribute('data-intro');['keydown','pointerdown','wheel','touchstart'].forEach(function(e){removeEventListener(e,done,true)})};
['keydown','pointerdown','wheel','touchstart'].forEach(function(e){addEventListener(e,done,{capture:true,passive:true})});
setTimeout(done,2050);
}}catch(e){}
})();`;
