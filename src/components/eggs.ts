/**
 * Easter eggs, the comic speech bubble, the footer scene's controller and the
 * card tilt. Plain DOM, no React: this whole file is its own chunk, fetched
 * once the page is idle (or on the first theme switch), so none of it is on
 * the first-load path.
 *
 * Cost rules: everything is event-driven. The only rAF loops are the gravity
 * egg (stops once the pile settles) and the parallax/tilt writers (one frame
 * per pointer move, nothing while idle). Layout is read once per event (a
 * bubble's anchor, a card's rect on enter), never per frame.
 */

const THEME_EVENT = "ar:theme";
const RM = () => matchMedia("(prefers-reduced-motion: reduce)").matches;
const rand = (a: number, b: number) => a + Math.random() * (b - a);
const inField = (t: EventTarget | null) => {
  const e = t as HTMLElement | null;
  return !!e && (e.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(e.tagName));
};

/* ------------------------------------------------------------ lines */
const TO_LIGHT = [
  "too bright! 😎", "ow. my retinas.", "who turned the sun on?", "light mode? bold choice.", "flashbang deployed.",
  "the snow can't see itself now.", "sunglasses recommended beyond this point.", "the bugs can see you now.",
  "light mode: for people who fear nothing.", "brightness 100%. vibes 40%.", "you woke the lamp. it's not happy.",
  "it's 3 am somewhere, you know.", "lavender mode unlocked.", "somewhere, a developer just winced.",
];
const TO_DARK = [
  "ahh, much better.", "lights out. snow on.", "your eyes say thank you.", "welcome back to the dark side.",
  "night mode: engaged.", "the bugs hide better in here.", "back where the snow glows.", "cozy again. ☕",
  "dark mode, like a real developer.", "the lamp gets a break.", "shhh. the code is sleeping.",
];
const AVATAR = ["", "", "hey, that tickles.", "that's my face, you know.", "ok, you can stop now.", "seriously?", "fine. you win. 🌀"];
const COPY_LINES = ["copied! credit appreciated, not required.", "ctrl+c detected. i'm flattered.", "take it. it's yours now. 📋"];
const WISH = [
  "wish granted: one bug-free deploy. (terms apply)", "wish noted. processing… in 3 to 5 business years.",
  "you wished for a portfolio this good? already done.", "shooting star caught! make it count. ✨",
  "wish granted: your next build passes first try.",
];
const BOTTOM = ["there's nothing below. seriously.", "still nothing. it's just footer all the way down.", "ok, you found the basement. it's only snow down here."];
const WAKE = ["huh? i'm awake! i was just… compiling.", "oh hi. i wasn't sleeping. i was resting my eyes.", "back! did i miss a deploy?"];
const MOON = ["houston, we have a visitor. 👋", "careful. it's the only moon we've got.", "you cracked the moon. great. just great.", "it heals. moons do that.", "one small click for you…"];
const WORDS: Record<string, string> = {
  hire: "great idea. the contact page is one click away →",
  sudo: "nice try. permission denied. 🔒",
  hello: "hello to you too 👋",
  coffee: "brewing… ☕ (this is a static site, sorry)",
  chai: "now you're speaking my language. ☕",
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

/* ------------------------------------------------------------ css */
const CSS = `
.cb{position:fixed;z-index:96;left:0;top:0;max-width:min(300px,calc(100vw - 20px));padding:9px 16px 10px;
font:400 18px/1.14 var(--font-comic);letter-spacing:.02em;color:#17141f;
background:radial-gradient(rgba(23,20,31,.07) .9px,transparent 1.1px) 0 0/5px 5px,#fffdf6;
border:2.5px solid #17141f;border-radius:22px 20px 23px 19px/20px 22px 19px 23px;box-shadow:4px 4px 0 rgba(23,20,31,.82);
pointer-events:none;opacity:0;transform-origin:var(--tx,26px) calc(100% + 16px);text-wrap:balance}
.dark .cb{box-shadow:4px 4px 0 #4f46e5}
.cb.up{transform-origin:var(--tx,26px) -16px}
.cb-tail{position:absolute;left:calc(var(--tx,26px) - 13px);top:calc(100% - 2.5px);width:26px;height:20px;overflow:visible}
.cb.up .cb-tail{top:auto;bottom:calc(100% - 2.5px);transform:scaleY(-1)}
.cb.side{transform-origin:-18px var(--ty,20px)}
.cb.side .cb-tail{left:-20.5px;top:calc(var(--ty,20px) - 10px);transform:rotate(90deg)}
.cb-tail path{fill:#fffdf6;stroke:#17141f;stroke-width:2.5;stroke-linejoin:round}
.cb-tail circle{fill:#fffdf6;stroke:#17141f;stroke-width:2}
.cb.is-in{animation:cbPop .5s cubic-bezier(.2,1.6,.4,1) both}
.cb.is-out{animation:cbOut .2s ease-in both}
.cb-mini{font-size:15.5px;padding:6px 12px 7px;border-width:2px;box-shadow:3px 3px 0 rgba(23,20,31,.8)}
.dark .cb-mini{box-shadow:3px 3px 0 #4f46e5}
.cb-zz span{display:inline-block;animation:cbZ 1.6s ease-in-out infinite}
.cb-zz span:nth-child(2){animation-delay:.25s}.cb-zz span:nth-child(3){animation-delay:.5s}
@keyframes cbZ{50%{transform:translateY(-4px) rotate(-8deg)}}
@keyframes cbPop{0%{opacity:0;transform:scale(.2) rotate(-10deg)}60%{opacity:1;transform:scale(1.06) rotate(1.5deg)}100%{opacity:1;transform:none}}
@keyframes cbOut{to{opacity:0;transform:scale(.86) translateY(4px)}}
.cb-head{position:fixed;z-index:96;left:16px;bottom:var(--hb,96px);width:48px;height:48px;border-radius:50%;overflow:hidden;
border:2.5px solid #17141f;background:#fffdf6;box-shadow:3px 3px 0 rgba(23,20,31,.8);opacity:0;pointer-events:none;transform:scale(.3)}
.dark .cb-head{box-shadow:3px 3px 0 #4f46e5}
.cb-head img{width:100%;height:100%;display:block;object-fit:cover}
.cb-head.is-in{animation:cbPop .45s cubic-bezier(.2,1.6,.4,1) both}
.cb-head.is-out{animation:cbOut .2s ease-in both}
.egg-talk{animation:eggTalk .5s var(--spring)}
@keyframes eggTalk{30%{transform:rotate(-5deg) scale(1.05)}60%{transform:rotate(3deg)}}
html.egg-roll main{animation:eggRoll 1.1s var(--ease-io)}
@keyframes eggRoll{to{transform:rotate(360deg)}}
.avatar.egg-spin{animation:eggSpin .8s var(--spring)}
@keyframes eggSpin{to{transform:rotate(360deg)}}
.avatar.egg-boop{animation:eggBoop .28s var(--spring)}
@keyframes eggBoop{50%{transform:scale(.94)}}
.avatar.egg-sleep{filter:saturate(.4) brightness(.85);transform:rotate(8deg)}
.profile-name .tt-c::selection{background:#4f46e5;color:#fff}
@media (prefers-reduced-motion:reduce){.cb.is-in,.cb-head.is-in{animation:cbFade .2s both}.cb-zz span,html.egg-roll main,.avatar.egg-spin,.avatar.egg-boop,.egg-talk{animation:none}}
@keyframes cbFade{from{opacity:0}to{opacity:1}}
`;

/* ------------------------------------------------------------ the comic bubble */
type SayOpts = { from?: Element | null; mini?: boolean; hold?: boolean; ms?: number; think?: boolean; html?: string; stay?: boolean };
const TAIL = '<svg class="cb-tail" viewBox="0 0 26 20" aria-hidden="true"><path d="M4 0 C 9 7, 9 13, 4 19 C 13 14, 19 8, 23 0"/></svg>';
const THINK = '<svg class="cb-tail" viewBox="0 0 26 20" aria-hidden="true"><circle cx="9" cy="6" r="4"/><circle cx="5" cy="15" r="2.4"/></svg>';
let bub: HTMLDivElement | null = null, head: HTMLDivElement | null = null;
let bubT = 0, outT = 0, headT = 0, scrollY0 = 0, bubFixed = true, live: HTMLElement | null = null;

const dockHidden = () => !!document.querySelector(".dock[data-hide]");
function visibleRect(el: Element | null) {
  if (!el) return null;
  const r = el.getBoundingClientRect();
  if (r.width < 4 || r.bottom < 10 || r.top > innerHeight - 10 || r.right < 0 || r.left > innerWidth) return null;
  return r;
}
function showHead() {
  if (!head) {
    head = document.createElement("div");
    head.className = "cb-head";
    head.setAttribute("aria-hidden", "true");
    const img = document.createElement("img");
    img.src = "/fx/space/head.webp"; img.alt = ""; img.width = 48; img.height = 48;
    head.appendChild(img);
    document.body.appendChild(head);
  }
  const hb = dockHidden() ? 22 : 96;
  head.style.setProperty("--hb", hb + "px");
  head.classList.remove("is-out");
  head.classList.add("is-in");
  /* fixed and of known size: its rect needs no layout read */
  return new DOMRect(16, innerHeight - hb - 48, 48, 48);
}
/** Who is talking: his avatar if it is on screen, else the dock's face, else a little floating head. */
function speaker(): { el: Element | null; r: DOMRect; fixed: boolean } {
  for (const sel of [".profile .avatar", ".about-top .avatar"]) {
    const el = document.querySelector(sel);
    const r = visibleRect(el);
    if (r) return { el, r, fixed: false };
  }
  if (!dockHidden()) {
    const el = document.querySelector(".dock .dock-face");
    const r = visibleRect(el);
    if (r) return { el, r, fixed: true };
  }
  return { el: null, r: showHead(), fixed: true };
}
function hideBubble() {
  if (!bub) return;
  window.clearTimeout(bubT);
  bub.classList.remove("is-in");
  bub.classList.add("is-out");
  if (head?.classList.contains("is-in")) { head.classList.remove("is-in"); head.classList.add("is-out"); }
  window.removeEventListener("scroll", onBubScroll);
}
function onBubScroll() { if (!bubFixed && Math.abs(scrollY - scrollY0) > 60) hideBubble(); }

export function say(text: string, o: SayOpts = {}) {
  if (!bub) {
    bub = document.createElement("div");
    bub.className = "cb";
    bub.setAttribute("aria-hidden", "true");
    document.body.appendChild(bub);
    live = document.createElement("div");
    live.className = "visually-hidden";
    live.setAttribute("role", "status");
    live.setAttribute("aria-live", "polite");
    document.body.appendChild(live);
  }
  if (live) live.textContent = text;
  const b = bub;
  window.clearTimeout(bubT); window.clearTimeout(outT); window.clearTimeout(headT);
  let anchor: { el: Element | null; r: DOMRect; fixed: boolean };
  const fr = o.from ? visibleRect(o.from) : null;
  if (o.from && fr) anchor = { el: o.from, r: fr, fixed: false };
  else {
    anchor = speaker();
    if (anchor.el) { head?.classList.remove("is-in"); }
  }
  b.className = "cb" + (o.mini ? " cb-mini" : "") + (o.think ? " cb-think" : "");
  b.innerHTML = "";
  const span = document.createElement("span");
  if (o.html) { span.className = "cb-zz"; span.innerHTML = o.html; } else span.textContent = text;
  b.appendChild(span);
  b.insertAdjacentHTML("beforeend", o.think ? THINK : TAIL);
  /* measure once (the bubble is fixed and was just filled) */
  const { r } = anchor;
  const isFace = !!anchor.el?.classList.contains("avatar");
  const roomRight = innerWidth - r.right - 30;
  /* beside his face when there is room on the right, like a comic panel */
  const side = isFace && roomRight >= 150;
  b.style.left = "0px"; b.style.top = "0px";
  b.style.maxWidth = side ? Math.min(300, roomRight) + "px" : "";
  const bw = b.offsetWidth, bh = b.offsetHeight;
  b.classList.toggle("side", side);
  if (side) {
    const top = Math.max(8, Math.min(innerHeight - bh - 8, r.top + r.height * 0.32 - bh / 2));
    b.style.left = r.right + 22 + "px"; b.style.top = top + "px";
    b.style.setProperty("--ty", Math.max(14, Math.min(bh - 14, r.top + r.height * 0.32 - top)) + "px");
    b.classList.remove("up");
  } else {
    const ax = r.left + r.width * (isFace ? 0.7 : 0.5);
    const up = r.top < bh + 34; /* not enough room above: speak downward */
    const left = Math.max(10, Math.min(innerWidth - bw - 10, ax - 30));
    const top = up ? r.bottom + 16 : r.top - bh - 16;
    const tx = Math.max(20, Math.min(bw - 20, ax - left));
    b.style.left = left + "px"; b.style.top = Math.max(8, top) + "px";
    b.style.setProperty("--tx", tx + "px");
    b.classList.toggle("up", up);
  }
  requestAnimationFrame(() => b.classList.add("is-in"));
  /* the speaker reacts */
  const el = anchor.el;
  if (el?.classList.contains("dock-face")) { el.setAttribute("data-happy", ""); headT = window.setTimeout(() => el.removeAttribute("data-happy"), 1400); }
  else if (el && !RM() && el.classList.contains("avatar")) { el.classList.remove("egg-talk"); void (el as HTMLElement).offsetWidth; el.classList.add("egg-talk"); }
  bubFixed = anchor.fixed;
  scrollY0 = scrollY;
  if (!o.stay && !o.hold) window.addEventListener("scroll", onBubScroll, { passive: true });
  else window.removeEventListener("scroll", onBubScroll);
  if (!o.hold) bubT = window.setTimeout(hideBubble, o.ms ?? Math.min(5200, 1900 + text.length * 45));
}
/** Kept for anything that still calls the old name. */
export const toast = (text: string) => say(text);

/* ------------------------------------------------------------ footer scene */
function footerScene() {
  const foot = document.querySelector<HTMLElement>(".site-foot");
  if (!foot) return;
  const wrap = foot.querySelector<HTMLElement>(".fs-moon-wrap");
  const moon = foot.querySelector<HTMLElement>(".foot-moon");
  const shoot = foot.querySelector<HTMLButtonElement>(".fs-shoot");
  const par = Array.from(foot.querySelectorAll<HTMLElement>("[data-par]"));
  let risen = false, visible = false, shotT = 0;
  const reduced = RM();

  const rise = () => {
    if (risen || !wrap || reduced) return;
    risen = true;
    /* the snow drift on the moon hides while it rises (it watches data-in), then lands with it */
    wrap.removeAttribute("data-in");
    wrap.classList.add("is-rising");
    requestAnimationFrame(() => wrap.setAttribute("data-in", ""));
  };
  const nextShot = (first = false) => {
    window.clearTimeout(shotT);
    if (!visible || reduced || !shoot) return;
    shotT = window.setTimeout(() => {
      if (!visible || document.hidden) return nextShot();
      shoot.style.top = rand(2, 22) + "%";
      shoot.style.left = rand(40, 78) + "%";
      shoot.removeAttribute("data-go");
      void shoot.offsetWidth;
      shoot.setAttribute("data-go", "");
      nextShot();
    }, first ? 3500 : rand(11000, 24000));
  };
  shoot?.addEventListener("animationend", () => shoot.removeAttribute("data-go"));
  const wish = bag(WISH);
  shoot?.addEventListener("click", () => { shoot.removeAttribute("data-go"); say(wish()); });

  if ("IntersectionObserver" in window) {
    const io = new IntersectionObserver((es) => {
      for (const e of es) {
        visible = e.isIntersecting;
        foot.toggleAttribute("data-run", visible && !reduced);
        if (visible) { rise(); nextShot(!risen || Math.random() < 0.3); } else window.clearTimeout(shotT);
      }
    }, { threshold: 0.08 });
    io.observe(foot);
    /* the moon rises a little later than the footer edge appears */
    if (wrap) new IntersectionObserver((es, o) => { for (const e of es) if (e.isIntersecting) { rise(); o.disconnect(); } }, { threshold: 0.35 }).observe(wrap);
  }

  /* pointer parallax on the star layers (never on the moon: its snow cap would slide off) */
  let pq = false, mx = 0, my = 0;
  if (!reduced && par.length) {
    foot.addEventListener("pointermove", (e) => {
      if (e.pointerType !== "mouse") return;
      mx = e.clientX / innerWidth - 0.5; my = e.clientY / innerHeight - 0.5;
      if (pq) return;
      pq = true;
      requestAnimationFrame(() => {
        pq = false;
        for (const el of par) { const k = +(el.dataset.par || 0); el.style.transform = `translate3d(${(-mx * k).toFixed(1)}px,${(-my * k).toFixed(1)}px,0)`; }
      });
    }, { passive: true });
  }

  /* the moon: poke it */
  if (moon && wrap) {
    const astro = wrap.querySelector(".fs-astro");
    let n = 0, resetT = 0, astroT = 0, crackT = 0;
    const poke = () => {
      window.clearTimeout(resetT);
      resetT = window.setTimeout(() => { n = 0; }, 9000);
      const i = n++ % MOON.length;
      if (i === 0 || i === 4) {
        wrap.setAttribute("data-astro", "");
        window.clearTimeout(astroT);
        astroT = window.setTimeout(() => wrap.removeAttribute("data-astro"), 4200);
        say(MOON[i], { from: astro ?? moon });
      } else if (i === 2) {
        moon.setAttribute("data-crack", "");
        window.clearTimeout(crackT);
        crackT = window.setTimeout(() => moon.removeAttribute("data-crack"), 3800);
        window.dispatchEvent(new CustomEvent("ar:snow", { detail: { burst: true } }));
        say(MOON[i], { from: moon });
      } else say(MOON[i], { from: moon });
    };
    moon.addEventListener("click", poke);
    moon.addEventListener("keydown", (e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); poke(); } });
  }
}
function setWorld(w: "earth" | "moon") {
  const moon = document.querySelector<HTMLElement>(".foot-moon");
  if (!moon) return false;
  if (w === "earth") {
    const img = moon.querySelector<HTMLImageElement>(".fs-tex-earth");
    if (img && !img.src && img.dataset.src) img.src = img.dataset.src;
  }
  moon.setAttribute("data-world", w);
  return true;
}

/* ------------------------------------------------------------ gravity */
type Body = { el: HTMLElement; y: number; d: number; D: number; v: number; rot: number; done: boolean; prevT: string };
let bodies: Body[] | null = null, gRaf = 0;
const GRAV_SEL = [
  "main .avatar", "main .cv-wrap", "main .profile-name", "main .profile-handle", "main .profile-bio", "main .profile-meta",
  "main .btn", "main .sec-title", "main .sec-link", "main .row", "main .chip", "main .links a", "main .wcard", "main .gh-repo",
  "main .msg-cta", "main .quote", "main .dncb", "main .page-title", "main .prose p", "main .gh-card", "main .theater",
  ".site-foot .foot-big", ".site-foot .foot-kicker", ".site-foot .btn", ".site-foot .foot-main",
].join(",");
function gravityOn() {
  if (bodies) return gravityOff();
  if (RM()) { say("gravity is off for reduced motion. polite physics."); return; }
  const H = innerHeight, W = innerWidth;
  const picked: { el: HTMLElement; r: DOMRect }[] = [];
  for (const el of Array.from(document.querySelectorAll<HTMLElement>(GRAV_SEL))) {
    if (picked.length >= 48) break;
    const r = el.getBoundingClientRect();
    if (r.bottom < 0 || r.top > H || r.width < 8 || r.height < 6 || r.width * r.height > W * H * 0.5) continue;
    if (picked.some((p) => p.el.contains(el) || el.contains(p.el))) continue;
    picked.push({ el, r });
  }
  if (!picked.length) { say("nothing to drop here. try somewhere busier."); return; }
  /* stack them: lowest first, on a 10 px heightmap along the bottom of the screen */
  const C = 10, cols = new Float32Array(Math.ceil(W / C) + 1).fill(H);
  picked.sort((a, z) => z.r.bottom - a.r.bottom);
  bodies = picked.map(({ el, r }) => {
    const c0 = Math.max(0, Math.floor(r.left / C)), c1 = Math.min(cols.length - 1, Math.floor(r.right / C));
    let floor = H;
    for (let c = c0; c <= c1; c++) floor = Math.min(floor, cols[c]);
    const top = Math.max(r.top, floor - r.height);
    for (let c = c0; c <= c1; c++) cols[c] = top + 2;
    const b: Body = { el, y: r.top, d: 0, D: top - r.top, v: rand(0, 120), rot: rand(-9, 9) * (r.width < 260 ? 1 : 0.25), done: false, prevT: el.style.transition };
    el.style.transition = "none";
    return b;
  });
  document.documentElement.classList.add("egg-gravity");
  let last = performance.now();
  const step = (now: number) => {
    const dt = Math.min(0.033, (now - last) / 1000); last = now;
    let moving = false;
    for (const b of bodies || []) {
      if (b.done) continue;
      b.v += 2600 * dt; b.d += b.v * dt;
      if (b.d >= b.D) { b.d = b.D; b.v = -b.v * 0.32; if (Math.abs(b.v) < 90) { b.done = true; b.v = 0; } }
      const k = b.D > 0 ? Math.min(1, b.d / b.D) : 1;
      b.el.style.transform = `translate3d(0,${b.d.toFixed(1)}px,0) rotate(${(b.rot * k).toFixed(2)}deg)`;
      if (!b.done) moving = true;
    }
    gRaf = moving ? requestAnimationFrame(step) : 0;
  };
  gRaf = requestAnimationFrame(step);
  say("gravity: on. press R (or G) to put it all back.");
}
function gravityOff() {
  if (!bodies) return;
  cancelAnimationFrame(gRaf);
  const bs = bodies; bodies = null;
  for (const b of bs) { b.el.style.transition = "transform .8s cubic-bezier(.34,1.56,.64,1)"; b.el.style.transform = ""; }
  window.setTimeout(() => { for (const b of bs) b.el.style.transition = b.prevT; document.documentElement.classList.remove("egg-gravity"); }, 900);
  say("and… we're back. nobody saw that.");
}

/* ------------------------------------------------------------ init */
let started = false;
let onTheme: (to: string) => void = () => {};
export function init(pendingTheme?: string) {
  if (started) { if (pendingTheme) onTheme(pendingTheme); return; }
  started = true;
  const style = document.createElement("style");
  style.textContent = CSS;
  document.head.appendChild(style);
  const reduced = RM();

  const light = bag(TO_LIGHT), dark = bag(TO_DARK), copy = bag(COPY_LINES), bottom = BOTTOM, wake = bag(WAKE);
  onTheme = (to: string) => say(to === "light" ? light() : dark());
  window.addEventListener(THEME_EVENT, (e) => onTheme(String((e as CustomEvent).detail)));
  if (pendingTheme) onTheme(pendingTheme);

  footerScene();

  /* ---- devtools: a console snowball fight */
  try {
    let streak = 0, best = 0;
    const w = window as unknown as Record<string, unknown>;
    w.snowball = () => {
      const hit = Math.random() < 0.55;
      streak = hit ? streak + 1 : 0; best = Math.max(best, streak);
      console.log(hit ? `%c❄ SPLAT! direct hit. streak ${streak} (best ${best})` : "%c~ whoosh. missed. the snowman dodged.", `font:600 13px system-ui;color:${hit ? "#818cf8" : "#9b9aa8"}`);
      if (streak === 5) console.log("%c🏆 five in a row. your prize: nothing. as promised.", "font:600 13px system-ui;color:#f5c518");
      return hit ? "❄" : "…";
    };
    w.hire = () => { location.href = "/contact"; return "redirecting to the best decision of your day…"; };
    console.log(
      "%c   *  .  ❄    .   *\n  .   _===_   ❄  .\n ❄   (o . o)    *\n    <( : )>  .\n  . (  :  ) ❄\n%c\nhey, fellow dev 👋 poking around? respect.\n" +
        "• play: snowball()   (five in a row wins)\n• or: hire()\n• try the konami code, press G, hold space, type \"earth\"\n• and whatever you do, do not press the red button.\n\nsay hi → https://ahmadraza.cv/contact",
      "font:12px/1.2 ui-monospace,monospace;color:#a5b4fc",
      "font:12px/1.6 ui-monospace,monospace;color:inherit",
    );
  } catch {}

  /* ---- avatar: click it a few times; hover says hi once */
  let taps = 0, tapT = 0, hiSaid = false;
  document.addEventListener("click", (e) => {
    const a = (e.target as Element | null)?.closest?.(".profile .avatar, .about-top .avatar");
    if (!a) return;
    window.clearTimeout(tapT);
    tapT = window.setTimeout(() => { taps = 0; }, 2200);
    taps++;
    const line = AVATAR[Math.min(taps, AVATAR.length - 1)];
    a.classList.remove("egg-spin", "egg-boop", "egg-talk");
    void (a as HTMLElement).offsetWidth;
    a.classList.add(taps >= AVATAR.length - 1 ? "egg-spin" : "egg-boop");
    if (line) say(line);
    if (taps >= AVATAR.length - 1) taps = 0;
  });

  /* ---- hover / focus quips from things that have something to say */
  let quipAt = 0, quipEl: Element | null = null;
  const quip = (t: EventTarget | null) => {
    const el = (t as Element | null)?.closest?.("[data-quip], .profile .avatar, .about-top .avatar");
    if (!el || el === quipEl) return;
    const now = Date.now();
    if (now - quipAt < 5000) return;
    if (el.classList.contains("avatar")) { if (hiSaid) return; hiSaid = true; quipAt = now; quipEl = el; say("oh hi 👋"); return; }
    quipAt = now; quipEl = el;
    say((el as HTMLElement).dataset.quip || "", { from: el, mini: true, ms: 2200 });
  };
  document.addEventListener("pointerover", (e) => { if (e.pointerType === "mouse") quip(e.target); }, { passive: true });
  document.addEventListener("focusin", (e) => { if ((e.target as HTMLElement).matches?.(":focus-visible")) quip(e.target); });

  /* ---- card tilt with a frost glint (rect read once on enter) */
  if (!reduced && matchMedia("(hover: hover)").matches) {
    let card: HTMLElement | null = null, rect: DOMRect | null = null, tq = false, tx = 0, ty = 0;
    const leave = () => { if (card) { card.removeAttribute("data-tilt"); card.style.removeProperty("--rx"); card.style.removeProperty("--ry"); } card = null; rect = null; };
    document.addEventListener("pointerover", (e) => {
      if (e.pointerType !== "mouse") return;
      const c = (e.target as Element | null)?.closest?.<HTMLElement>(".wcard, .gh-repo, .msg-cta") ?? null;
      if (c === card) return;
      leave();
      if (!c || document.documentElement.classList.contains("egg-gravity")) return;
      card = c; rect = c.getBoundingClientRect(); c.setAttribute("data-tilt", "");
    }, { passive: true });
    document.addEventListener("pointermove", (e) => {
      if (!card || !rect) return;
      tx = (e.clientX - rect.left) / rect.width - 0.5; ty = (e.clientY - rect.top) / rect.height - 0.5;
      if (tq) return;
      tq = true;
      requestAnimationFrame(() => {
        tq = false;
        if (!card) return;
        card.style.setProperty("--rx", (-ty * 5).toFixed(2) + "deg");
        card.style.setProperty("--ry", (tx * 6).toFixed(2) + "deg");
      });
    }, { passive: true });
    window.addEventListener("scroll", leave, { passive: true });
    document.documentElement.addEventListener("pointerleave", leave);
  }

  /* ---- copying text */
  let copyT = 0;
  document.addEventListener("copy", () => {
    const now = Date.now();
    if (now - copyT < 8000) return;
    copyT = now;
    say(copy());
  });

  /* ---- double-click his name: the letters scatter and come back */
  document.addEventListener("dblclick", (e) => {
    const h = (e.target as Element | null)?.closest?.<HTMLElement>(".profile-name, .page-title");
    if (!h || reduced) return;
    window.getSelection()?.removeAllRanges();
    const cs = Array.from(h.querySelectorAll<HTMLElement>(".tt-w .tt-c"));
    h.classList.add("egg-scatter");
    for (const c of cs) { c.style.translate = `${rand(-170, 170).toFixed(0)}px ${rand(-130, 90).toFixed(0)}px`; c.style.rotate = `${rand(-200, 200).toFixed(0)}deg`; }
    window.setTimeout(() => { h.classList.remove("egg-scatter"); for (const c of cs) { c.style.translate = ""; c.style.rotate = ""; } }, 700);
    if (h.classList.contains("profile-name")) window.setTimeout(() => say("reassembled. mostly. 🧩"), 900);
  });

  /* ---- select his name: a secret */
  let selAt = 0;
  document.addEventListener("selectionchange", () => {
    const now = Date.now();
    if (now - selAt < 15000) return;
    const s = window.getSelection();
    if (!s || s.isCollapsed) return;
    const n = s.anchorNode;
    const el = n ? (n.nodeType === 1 ? (n as Element) : n.parentElement) : null;
    if (!el?.closest(".profile-name")) return;
    if (s.toString().replace(/\s/g, "").length < 3) return;
    selAt = now;
    say("secret unlocked: i still use light mode sometimes. don't tell anyone.");
  });

  /* ---- shake the mouse hard: blizzard */
  let lx = -1, ldir = 0, flips = 0, ft = 0, blizAt = 0;
  window.addEventListener("pointermove", (e) => {
    if (e.pointerType !== "mouse" || reduced) return;
    if (lx < 0) { lx = e.clientX; return; }
    const dx = e.clientX - lx; lx = e.clientX;
    if (Math.abs(dx) < 22) return;
    const dir = Math.sign(dx);
    if (dir === ldir) return;
    ldir = dir;
    const now = performance.now();
    if (now - ft > 900) { flips = 0; ft = now; }
    if (++flips >= 7 && now - blizAt > 7000) {
      flips = 0; blizAt = now;
      window.dispatchEvent(new CustomEvent("ar:snow", { detail: { burst: true } }));
      say("blizzard! ❄ you did this.");
    }
  }, { passive: true });

  /* ---- hold space: time stops */
  let frozen = false;
  const unfreeze = () => {
    if (!frozen) return;
    frozen = false;
    document.documentElement.classList.remove("egg-freeze");
    window.dispatchEvent(new CustomEvent("ar:snow", { detail: { freeze: false } }));
    say("…and time resumes. nobody saw that.");
  };
  window.addEventListener("keydown", (e) => {
    if (e.key !== " " || inField(e.target) || (e.target as Element | null)?.closest?.("button, a, [role=button], summary")) return;
    if (!e.repeat) return; /* a tap still scrolls the page; holding it stops time */
    e.preventDefault();
    if (frozen) return;
    frozen = true;
    document.documentElement.classList.add("egg-freeze");
    window.dispatchEvent(new CustomEvent("ar:snow", { detail: { freeze: true } }));
    say("⏸ time stopped. let go of space to start it again.", { hold: true });
  });
  window.addEventListener("keyup", (e) => { if (e.key === " ") unfreeze(); });
  window.addEventListener("blur", unfreeze);

  /* ---- idle for 30 s: he dozes off */
  let lastAct = Date.now(), asleep = false, idleT = 0;
  const sleep = () => {
    asleep = true;
    document.querySelector(".dock .dock-face")?.setAttribute("data-sleep", "");
    document.querySelector(".profile .avatar, .about-top .avatar")?.classList.add("egg-sleep");
    say("zzz", { hold: true, think: true, html: "<span>z</span><span>z</span><span>Z</span>" });
  };
  const check = () => {
    if (document.hidden || bodies || frozen) { idleT = window.setTimeout(check, 30000); return; }
    const idle = Date.now() - lastAct;
    if (idle >= 30000) { if (!asleep) sleep(); idleT = window.setTimeout(check, 30000); }
    else idleT = window.setTimeout(check, 30000 - idle + 60);
  };
  const act = () => {
    lastAct = Date.now();
    if (!asleep) return;
    asleep = false;
    document.querySelector(".dock .dock-face")?.removeAttribute("data-sleep");
    document.querySelector(".avatar.egg-sleep")?.classList.remove("egg-sleep");
    say(wake());
  };
  for (const ev of ["pointermove", "pointerdown", "keydown", "wheel", "touchstart", "scroll"]) window.addEventListener(ev, act, { passive: true });
  idleT = window.setTimeout(check, 30000);
  void idleT;

  /* ---- keep scrolling past the bottom */
  let atB = 0, bN = 0, bT = 0, bWin = 0;
  const atBottom = () => innerHeight + scrollY >= document.documentElement.scrollHeight - 4;
  const pushBottom = () => {
    const now = Date.now();
    if (now - atB < 280) return;
    atB = now;
    if (!atBottom()) return;
    if (now - bWin > 6000) { bN = 0; bWin = now; }
    bN++;
    if (bN === 4) say(bottom[Math.min(bT++, bottom.length - 1)]);
    if (bN === 9) { say(bottom[Math.min(bT++, bottom.length - 1)]); bN = 0; bWin = now; }
  };
  window.addEventListener("wheel", (e) => { if (e.deltaY > 0) pushBottom(); }, { passive: true });
  let ty0 = 0;
  window.addEventListener("touchstart", (e) => { ty0 = e.touches[0]?.clientY ?? 0; }, { passive: true });
  window.addEventListener("touchend", (e) => { const y = e.changedTouches[0]?.clientY ?? 0; if (ty0 - y > 50) pushBottom(); }, { passive: true });

  /* ---- keys: konami, gravity, magic words */
  const KONAMI = ["arrowup", "arrowup", "arrowdown", "arrowdown", "arrowleft", "arrowright", "arrowleft", "arrowright", "b", "a"];
  let k = 0, buf = "";
  window.addEventListener("keydown", (e) => {
    if (e.metaKey || e.ctrlKey || e.altKey || inField(e.target)) return;
    const key = e.key.toLowerCase();
    k = key === KONAMI[k] ? k + 1 : key === KONAMI[0] ? 1 : 0;
    if (k === KONAMI.length) {
      k = 0;
      say("cheat code accepted. +30 lives. 🎮");
      const r = document.documentElement;
      if (!reduced) { r.classList.add("egg-roll"); window.setTimeout(() => r.classList.remove("egg-roll"), 1200); }
      return;
    }
    if (key === "escape" && bodies) { gravityOff(); return; }
    if (key.length !== 1) return;
    buf = (buf + key).slice(-8);
    if (buf.endsWith("earth")) {
      buf = "";
      if (setWorld("earth")) {
        const m = document.querySelector(".foot-moon");
        m?.scrollIntoView({ behavior: reduced ? "auto" : "smooth", block: "center" });
        window.setTimeout(() => say("wrong planet? fixed. 🌍", { from: m, stay: true }), reduced ? 50 : 1100);
      }
      return;
    }
    if (buf.endsWith("moon")) { buf = ""; if (setWorld("moon")) say("moon restored. 🌕"); return; }
    if (buf.endsWith("snow")) { buf = ""; window.dispatchEvent(new CustomEvent("ar:snow", { detail: { burst: true } })); say("more snow? say no more. ❄"); return; }
    if (buf.endsWith("wish")) { buf = ""; say(WISH[Math.floor(Math.random() * WISH.length)]); return; }
    for (const w in WORDS) if (buf.endsWith(w)) { buf = ""; say(WORDS[w]); return; }
    if (key === "g") { gravityOn(); return; }
    if (key === "r" && bodies) { gravityOff(); return; }
    if (key === "?") say("eggs? what eggs? 🥚 (psst: try G.)");
  });

  /* ---- footer: what time it is where he is, and what he's probably doing */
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
}
