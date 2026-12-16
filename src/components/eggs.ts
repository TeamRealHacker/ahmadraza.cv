/**
 * Easter eggs. Plain DOM, no React: this whole file is its own chunk, fetched
 * once the page is idle (or on the first theme switch), so none of it is on
 * the first-load path. Everything here is event-driven: no timers that run
 * on their own, no rAF loops, no layout reads.
 */

const THEME_EVENT = "ar:theme";

/* ------------------------------------------------------------ lines */
const TO_LIGHT = [
  "too bright! 😎",
  "ow. my retinas.",
  "who turned the sun on?",
  "light mode? bold choice.",
  "flashbang deployed.",
  "the snow can't see itself now.",
  "sunglasses recommended beyond this point.",
  "the bugs can see you now.",
  "light mode: for people who fear nothing.",
  "brightness 100%. vibes 40%.",
  "you woke the lamp. it's not happy.",
  "it's 3 am somewhere, you know.",
  "lavender mode unlocked.",
  "somewhere, a developer just winced.",
];
const TO_DARK = [
  "ahh, much better.",
  "lights out. snow on.",
  "your eyes say thank you.",
  "welcome back to the dark side.",
  "night mode: engaged.",
  "the bugs hide better in here.",
  "back where the snow glows.",
  "cozy again. ☕",
  "dark mode, like a real developer.",
  "the lamp gets a break.",
  "shhh. the code is sleeping.",
];
const AVATAR = [
  "", "", "hey, that tickles.", "that's my face, you know.", "ok, you can stop now.",
  "seriously?", "fine. you win. 🌀",
];
const COPY_LINES = [
  "copied! credit appreciated, not required.",
  "ctrl+c detected. i'm flattered.",
  "take it. it's yours now. 📋",
];
const WORDS: Record<string, string> = {
  hire: "great idea. the contact page is one click away →",
  sudo: "nice try. permission denied. 🔒",
  hello: "hello to you too 👋",
  snow: "it's already snowing. look up. ❄️",
  coffee: "brewing… ☕ (this is a static site, sorry)",
};

/** A bag of lines: every line once in random order, and never the same line twice in a row. */
function bag(lines: string[]) {
  let pool: string[] = [];
  let last = "";
  return () => {
    if (!pool.length) {
      pool = lines.slice().sort(() => Math.random() - 0.5);
      if (pool[pool.length - 1] === last && pool.length > 1) pool.unshift(pool.pop() as string);
    }
    last = pool.pop() as string;
    return last;
  };
}

/* ------------------------------------------------------------ toast */
const CSS = `
.egg-toast{position:fixed;left:50%;top:max(14px,env(safe-area-inset-top));z-index:95;display:flex;align-items:center;gap:8px;
max-width:calc(100vw - 32px);padding:7px 14px 7px 10px;border-radius:999px;font:500 13px/1.3 var(--font-sans);letter-spacing:.005em;
color:var(--fg);background:color-mix(in oklab,var(--card) 94%,transparent);border:1px solid var(--line-strong);
box-shadow:0 1px 2px rgba(0,0,0,.12),0 12px 28px -14px rgba(20,16,60,.5);pointer-events:none;
transform:translate3d(-50%,-12px,0) scale(.96);opacity:0;transition:transform .42s var(--spring),opacity .22s var(--ease)}
.egg-toast.is-in{transform:translate3d(-50%,0,0) scale(1);opacity:1}
.egg-toast i{width:18px;height:18px;flex:none;border-radius:6px;display:grid;place-items:center;font-style:normal;font-size:11px;
background:color-mix(in oklab,var(--accent) 18%,transparent);color:var(--accent-ink)}
html.egg-roll main{animation:eggRoll 1.1s var(--ease-io)}
@keyframes eggRoll{to{transform:rotate(360deg)}}
.avatar.egg-spin{animation:eggSpin .8s var(--spring)}
@keyframes eggSpin{to{transform:rotate(360deg)}}
.avatar.egg-boop{animation:eggBoop .28s var(--spring)}
@keyframes eggBoop{50%{transform:scale(.94)}}
@media (prefers-reduced-motion:reduce){.egg-toast{transition:opacity .2s}html.egg-roll main,.avatar.egg-spin,.avatar.egg-boop{animation:none}}
`;

let el: HTMLDivElement | null = null;
let hideT = 0, outT = 0;
export function toast(text: string, icon = "✦") {
  if (!el) {
    el = document.createElement("div");
    el.className = "egg-toast";
    el.setAttribute("role", "status");
    el.setAttribute("aria-live", "polite");
    document.body.appendChild(el);
  }
  const t = el;
  window.clearTimeout(hideT); window.clearTimeout(outT);
  t.classList.remove("is-in");
  t.innerHTML = "";
  const i = document.createElement("i"); i.textContent = icon; i.setAttribute("aria-hidden", "true");
  const s = document.createElement("span"); s.textContent = text;
  t.append(i, s);
  /* force the start state for one frame, then slide in */
  requestAnimationFrame(() => requestAnimationFrame(() => t.classList.add("is-in")));
  hideT = window.setTimeout(() => t.classList.remove("is-in"), 2400);
}

/* ------------------------------------------------------------ init */
let started = false;
export function init(pendingTheme?: string) {
  if (started) { if (pendingTheme) onTheme(pendingTheme); return; }
  started = true;
  const style = document.createElement("style");
  style.textContent = CSS;
  document.head.appendChild(style);

  const light = bag(TO_LIGHT), dark = bag(TO_DARK), copy = bag(COPY_LINES);
  onTheme = (to: string) => toast(to === "light" ? light() : dark(), to === "light" ? "☀" : "☾");
  window.addEventListener(THEME_EVENT, (e) => onTheme(String((e as CustomEvent).detail)));
  if (pendingTheme) onTheme(pendingTheme);

  /* for the curious ones with devtools open */
  try {
    console.log(
      "%c❄ ahmadraza.cv %c\n\nhey, fellow dev 👋 poking around? respect.\n" +
        "• try the konami code (↑ ↑ ↓ ↓ ← → ← → b a)\n• type \"hire\" anywhere\n• and whatever you do, do not click the red button.\n\n" +
        "say hi → https://ahmadraza.cv/contact",
      "font:600 14px/1.6 system-ui;color:#818cf8",
      "font:12px/1.6 ui-monospace,monospace;color:inherit",
    );
  } catch {}

  /* avatar: click it a few times */
  let taps = 0, tapT = 0;
  document.addEventListener("click", (e) => {
    const a = (e.target as Element | null)?.closest?.(".profile .avatar, .about-top .avatar");
    if (!a) return;
    window.clearTimeout(tapT);
    tapT = window.setTimeout(() => { taps = 0; }, 2200);
    taps++;
    const line = AVATAR[Math.min(taps, AVATAR.length - 1)];
    a.classList.remove("egg-spin", "egg-boop");
    void (a as HTMLElement).offsetWidth; /* restart the animation (one click, not per frame) */
    a.classList.add(taps >= AVATAR.length - 1 ? "egg-spin" : "egg-boop");
    if (line) toast(line, taps >= AVATAR.length - 1 ? "🌀" : "👀");
    if (taps >= AVATAR.length - 1) taps = 0;
  });

  /* copying text */
  let copyT = 0;
  document.addEventListener("copy", () => {
    const now = Date.now();
    if (now - copyT < 8000) return; /* not on every copy */
    copyT = now;
    toast(copy(), "📋");
  });

  /* konami code + magic words (outside text fields) */
  const KONAMI = ["arrowup", "arrowup", "arrowdown", "arrowdown", "arrowleft", "arrowright", "arrowleft", "arrowright", "b", "a"];
  let k = 0, buf = "";
  window.addEventListener("keydown", (e) => {
    if (e.metaKey || e.ctrlKey || e.altKey) return;
    const t = e.target as HTMLElement | null;
    if (t && (t.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(t.tagName))) return;
    const key = e.key.toLowerCase();
    k = key === KONAMI[k] ? k + 1 : key === KONAMI[0] ? 1 : 0;
    if (k === KONAMI.length) {
      k = 0;
      toast("cheat code accepted. +30 lives. 🎮", "↑");
      const r = document.documentElement;
      if (!matchMedia("(prefers-reduced-motion: reduce)").matches) {
        r.classList.add("egg-roll");
        window.setTimeout(() => r.classList.remove("egg-roll"), 1200);
      }
      return;
    }
    if (key.length !== 1) return;
    buf = (buf + key).slice(-8);
    for (const w in WORDS) if (buf.endsWith(w)) { buf = ""; toast(WORDS[w], "⌨"); break; }
  });

  /* footer: what time it is where he is, and what he's probably doing */
  const lt = document.querySelector<HTMLElement>("[data-localtime]");
  if (lt) {
    const fmt = new Intl.DateTimeFormat("en-US", { timeZone: "Asia/Karachi", hour: "numeric", minute: "2-digit" });
    const hr = new Intl.DateTimeFormat("en-US", { timeZone: "Asia/Karachi", hour: "numeric", hourCycle: "h23" });
    const tick = () => {
      const d = new Date();
      const h = +hr.format(d);
      const mood = h < 6 ? "probably still coding" : h < 12 ? "chai first, code later" : h < 17 ? "shipping things" : h < 21 ? "fixing what shipped" : "one more commit";
      lt.textContent = `${fmt.format(d).toLowerCase()} in Faisalabad · ${mood}`;
      window.setTimeout(tick, 60000 - (d.getTime() % 60000) + 50);
    };
    tick();
  }

  /* the footer ticker only runs while it is on screen */
  const tk = document.querySelectorAll<HTMLElement>("[data-ticker]");
  if (tk.length && "IntersectionObserver" in window && !matchMedia("(prefers-reduced-motion: reduce)").matches) {
    const io = new IntersectionObserver((es) => { for (const x of es) x.target.toggleAttribute("data-run", x.isIntersecting); });
    tk.forEach((n) => io.observe(n));
  }
}
let onTheme: (to: string) => void = () => {};
