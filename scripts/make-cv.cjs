/* Renders Ahmad Raza's one-page résumé from the site's own data:
 *   public/resume/Ahmad-Raza-Resume.pdf   (A4, vector text, Geist)
 *   public/resume/page-1.jpg              (1240×1754 preview for the viewer)
 *   public/resume/page-1-thumb.webp       (small card preview for the dock + side card)
 *
 * Usage: PLAYWRIGHT=/path/to/node_modules/playwright node scripts/make-cv.cjs
 *
 * Content comes ONLY from src/data/site.ts, experience.ts and projects.ts (the
 * same facts the site shows). No degrees, employers, dates or years of
 * experience are invented here — WASA and Minal Enterprises carry no dates or
 * titles because Ahmad has not given them. Edit the data, not this file.
 */
const fs = require("fs"), path = require("path");
const { chromium } = require(process.env.PLAYWRIGHT || "playwright");
const root = path.resolve(__dirname, "..");
const out = path.join(root, "public", "resume");
fs.mkdirSync(out, { recursive: true });
const font = `data:font/woff2;base64,${fs.readFileSync(path.join(root, "src/fonts/geist-latin.woff2")).toString("base64")}`;
const serif = `data:font/woff2;base64,${fs.readFileSync(path.join(root, "src/fonts/instrument-serif-italic.woff2")).toString("base64")}`;
const photo = `data:image/webp;base64,${fs.readFileSync(path.join(root, "public/images/ahmad-raza.webp")).toString("base64")}`;
const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]);

/* ---- facts (mirrors src/data; keep in sync) ---- */
const P = {
  name: "Ahmad Raza",
  aka: "MrReal",
  title: "Full Stack Developer · Founder, Team RealHackers",
  contact: [
    ["Email", "hello@ahmadraza.cv", "mailto:hello@ahmadraza.cv"],
    ["Web", "ahmadraza.cv", "https://ahmadraza.cv"],
    ["GitHub", "github.com/MrRealORG", "https://github.com/MrRealORG"],
    ["LinkedIn", "linkedin.com/in/ahmadstack", "https://www.linkedin.com/in/ahmadstack"],
    ["Based in", "Faisalabad, Punjab, Pakistan", ""],
  ],
  summary:
    "Developer and designer, known online as MrReal. I build premium websites, AI-powered tools, software, automation systems and digital products — plus the logos, YouTube thumbnails and video edits around them. Self-taught, obsessed with details, performance and things that just work.",
  experience: [
    { org: "Team RealHackers", role: "Founder & Full-Stack Developer", when: "Jan 2024 – Present", where: "Faisalabad, Pakistan",
      note: "Design & engineering studio (also known as RealDevs) — websites, apps, AI tools, software and automation, logos, YouTube thumbnails and video editing." },
    { org: "WASA Faisalabad", role: "Worked with", when: "", where: "Faisalabad, Pakistan",
      note: "Water & Sanitation Agency. Built a native Android app in Kotlin for internal management (under NDA)." },
    { org: "Minal Enterprises", role: "Worked with", when: "", where: "Faisalabad, Pakistan",
      note: "Website for a printing, packaging & finishing house — minalenterprises.org." },
  ],
  projects: [
    ["PK Launcher", "2026", "Free Minecraft: Java Edition launcher for Windows — real FPS gains and a mod-finding assistant.", "Tauri · Rust · JavaScript"],
    ["Flownook", "2026", "Local-first Windows app for notes, focus sessions and study rooms, with offline AI and a built-in MCP server.", "WebView2 · Local-first · AI"],
    ["POX", "2026", "AI-powered, offline-first restaurant POS — terminal, kitchen display, tables, stock and reports.", "React 19 · Tauri 2 · Rust"],
    ["Wispify", "2026", "Desktop music player: hold F8, say the song, it plays — offline and free.", "Tauri 2 · React · Rust · Whisper"],
    ["CenterFace AI", "2026", "Browser AI video editor with face, nose and point tracking — nothing uploaded.", "AI · Video"],
    ["Kite", "2026", "One-to-one Android messenger with reactions, replies, themes and an admin dashboard.", "Flutter · Firebase · Dart"],
    ["Danger Agent X", "2026", "AI cybersecurity agent for investigation, threat analysis and security automation.", "AI · OSINT · Automation"],
    ["Auto Max", "2025", "YouTube Shorts automation: finds the best segments and generates ready-to-publish clips.", "Vite · AI · Video"],
    ["RealXrTTs", "2026", "Text to natural, expressive, human-like speech.", "React · AI · TTS"],
    ["Tark Place", "2026", "E-commerce storefront for a wireless audio brand with Cash-on-Delivery checkout.", "E-commerce · UI/UX"],
  ],
  services: ["Websites", "Apps (Windows & Android)", "AI tools & automation", "Logos & identity", "YouTube thumbnails", "Video editing"],
  skills: ["UX/UI", "AI", "Web Development", "Android", "iOS", "SEO", "Automation", "Software Engineering", "JavaScript", "React", "Python", "Cloud"],
  education: ["Matriculation (Computer Science)", "ICS", "Self-taught software developer & technology practitioner"],
  elsewhere: [
    ["YouTube", "@TeamRealHackers"], ["Hugging Face", "RealMrHacker"], ["DEV", "ahmadstack"], ["GitHub", "MrRealORG · TeamRealHacker"], ["Studio", "realhackers.pages.dev"],
  ],
};

const css = `
@font-face{font-family:Geist;src:url(${font}) format("woff2");font-weight:100 900}
@font-face{font-family:Serif;src:url(${serif}) format("woff2");font-style:italic}
@page{size:A4;margin:0}
*{box-sizing:border-box;margin:0;padding:0}
html,body{width:210mm;height:297mm}
body{font-family:Geist,sans-serif;color:#171716;background:#fff;-webkit-print-color-adjust:exact;print-color-adjust:exact;position:relative;overflow:hidden;font-size:9.1pt;line-height:1.45}
.page{position:absolute;inset:0;padding:15mm 15mm 12mm}
.glow{position:absolute;right:-60mm;top:-70mm;width:170mm;height:170mm;border-radius:50%;background:radial-gradient(circle,rgba(129,140,248,.22),rgba(165,180,252,.08) 45%,rgba(255,255,255,0) 70%)}
.band{position:absolute;left:0;top:0;bottom:0;width:3.2mm;background:linear-gradient(#818cf8,#4f46e5 60%,#4338ca)}
header{position:relative;display:grid;grid-template-columns:1fr auto;gap:8mm;align-items:center;padding-bottom:6mm;border-bottom:.3mm solid #e6e7ec}
.who{display:flex;align-items:center;gap:6mm}
.photo{flex:none;width:25mm;height:25mm;border-radius:50%;object-fit:cover;box-shadow:0 0 0 1.2mm #fff,0 0 0 1.5mm #818cf8,0 4mm 9mm -3mm rgba(30,27,75,.3)}
.mark{display:inline-grid;place-items:center;width:11mm;height:11mm;border-radius:3mm;background:linear-gradient(150deg,#818cf8,#4f46e5);color:#fff;font-weight:650;font-size:11pt;letter-spacing:.02em;box-shadow:inset 0 .3mm 0 rgba(255,255,255,.5)}
h1{font-size:28pt;font-weight:600;letter-spacing:-.025em;line-height:1;white-space:nowrap}
.role2{margin-top:.8mm;font-size:9.6pt;color:#6d6d69;white-space:nowrap}.role2 em{font-family:Serif;color:#4f46e5;font-size:11.5pt}
h1 em{font-family:Serif;font-weight:400;color:#4f46e5;font-size:.82em;letter-spacing:0;margin-left:2mm}
.role{margin-top:2.4mm;font-size:11pt;color:#3d3c39;white-space:nowrap}
.contact{display:grid;grid-template-columns:auto auto;gap:1.1mm 4mm;font-size:8.4pt;text-align:left}
.contact dt{color:#8b8a84;text-transform:uppercase;letter-spacing:.08em;font-size:6.6pt;padding-top:.5mm}
.contact dd a,.contact dd{color:#171716;text-decoration:none}
.summary{margin-top:5.5mm;font-size:10pt;line-height:1.55;color:#2c2b28;max-width:165mm}
.grid{display:grid;grid-template-columns:1fr 54mm;gap:9mm;margin-top:6mm}
h2{display:flex;align-items:center;gap:3mm;font-size:7.2pt;font-weight:650;letter-spacing:.16em;text-transform:uppercase;color:#4f46e5;margin:0 0 3mm}
h2:after{content:"";flex:1;height:.25mm;background:#e8e9ef}
section+section{margin-top:5mm}
.job{margin-bottom:3.6mm}
.job-top{display:flex;justify-content:space-between;gap:4mm;align-items:baseline}
.job b{font-size:10.4pt;font-weight:600}
.job .r{color:#6d6d69;margin-left:1.6mm}
.when{font-size:8.2pt;color:#6d6d69;white-space:nowrap;font-variant-numeric:tabular-nums}
.job p{margin-top:.8mm;color:#2c2b28}
.projects{display:grid;grid-template-columns:1fr 1fr;gap:3.2mm 6mm}
.proj b{font-weight:600;font-size:9.6pt}
.proj .y{font-size:7.6pt;color:#8b8a84;margin-left:1.4mm;font-variant-numeric:tabular-nums}
.proj p{color:#3d3c39;font-size:8.4pt;line-height:1.42;margin-top:.5mm}
.proj .s{display:block;color:#4f46e5;font-size:7.4pt;margin-top:.6mm;letter-spacing:.01em}
aside ul{list-style:none}
.chips{display:flex;flex-wrap:wrap;gap:1.4mm}
.chips li{font-size:7.8pt;padding:.7mm 2.2mm;border:.25mm solid #e2e4ec;border-radius:10mm;background:#f8f9fc;color:#3d3c39}
.list li{padding:1mm 0;border-bottom:.25mm dashed #e9eaf0;font-size:8.5pt}
.list li:last-child{border-bottom:0}
.edu li{position:relative;padding:0 0 2.2mm 4mm;font-size:8.5pt}
.edu li:before{content:"";position:absolute;left:0;top:1.6mm;width:1.6mm;height:1.6mm;border-radius:50%;background:#818cf8}
.edu li:after{content:"";position:absolute;left:.7mm;top:3.6mm;bottom:-.2mm;width:.25mm;background:#dfe1ea}
.edu li:last-child:after{display:none}
.kv li{display:flex;justify-content:space-between;gap:2mm;padding:.9mm 0;font-size:8.3pt;border-bottom:.25mm dashed #e9eaf0}
.kv li span{color:#8b8a84}
.kv li:last-child{border-bottom:0}
footer{position:absolute;left:15mm;right:15mm;bottom:9mm;display:flex;justify-content:space-between;font-size:7.4pt;color:#8b8a84;border-top:.25mm solid #ebecf1;padding-top:2.4mm}
footer em{font-family:Serif;color:#4f46e5;font-size:9pt}
`;

const html = `<!doctype html><html lang="en"><head><meta charset="utf-8"><title>Ahmad Raza — Resume</title><style>${css}</style></head><body>
<div class="glow"></div><div class="band"></div>
<div class="page">
<header>
  <div class="who">
    <img class="photo" src="${photo}" alt="">
    <div>
      <h1>${esc(P.name)}</h1>
      <p class="role">Founder &amp; Full-Stack Developer</p>
      <p class="role2">Team RealHackers · known as <em>${esc(P.aka)}</em></p>
    </div>
  </div>
  <dl class="contact">${P.contact.map(([k, v, h]) => `<dt>${esc(k)}</dt><dd>${h ? `<a href="${h}">${esc(v)}</a>` : esc(v)}</dd>`).join("")}</dl>
</header>
<p class="summary">${esc(P.summary)}</p>
<div class="grid">
  <main>
    <section><h2>Experience</h2>
      ${P.experience.map((e) => `<div class="job"><div class="job-top"><span><b>${esc(e.org)}</b><span class="r">${esc(e.role)}</span></span><span class="when">${esc(e.when || e.where)}</span></div><p>${esc(e.note)}</p></div>`).join("")}
    </section>
    <section><h2>Selected projects</h2>
      <div class="projects">${P.projects.map(([n, y, d, s]) => `<div class="proj"><b>${esc(n)}</b><span class="y">${esc(y)}</span><p>${esc(d)}</p><span class="s">${esc(s)}</span></div>`).join("")}</div>
    </section>
  </main>
  <aside>
    <section><h2>Services</h2><ul class="list">${P.services.map((s) => `<li>${esc(s)}</li>`).join("")}</ul></section>
    <section><h2>Skills</h2><ul class="chips">${P.skills.map((s) => `<li>${esc(s)}</li>`).join("")}</ul></section>
    <section><h2>Education</h2><ul class="edu">${P.education.map((s) => `<li>${esc(s)}</li>`).join("")}</ul></section>
    <section><h2>Elsewhere</h2><ul class="kv">${P.elsewhere.map(([k, v]) => `<li><span>${esc(k)}</span>${esc(v)}</li>`).join("")}</ul></section>
  </aside>
</div>
<footer><span>Ahmad Raza · <em>MrReal</em> · Team RealHackers</span><span>ahmadraza.cv · hello@ahmadraza.cv</span></footer>
</div></body></html>`;

(async () => {
  const b = await chromium.launch();
  const p = await b.newPage({ viewport: { width: 794, height: 1123 }, deviceScaleFactor: 1240 / 794 });
  await p.setContent(html, { waitUntil: "load" });
  await p.evaluate(() => document.fonts.ready);
  const over = await p.evaluate(() => document.querySelector(".page").scrollHeight > document.querySelector(".page").clientHeight + 1);
  if (over) console.warn("WARNING: content overflows one page");
  await p.pdf({ path: path.join(out, "Ahmad-Raza-Resume.pdf"), format: "A4", printBackground: true, preferCSSPageSize: true });
  const c = await p.context().newCDPSession(p);
  const r = await c.send("Page.captureScreenshot", { format: "jpeg", quality: 88, clip: { x: 0, y: 0, width: 794, height: 1123, scale: 1 } });
  fs.writeFileSync(path.join(out, "page-1.jpg"), Buffer.from(r.data, "base64"));
  /* small preview for the dock/side card */
  const t = await b.newPage({ viewport: { width: 150, height: 212 }, deviceScaleFactor: 1 });
  await t.setContent(`<img src="data:image/jpeg;base64,${r.data}" style="width:150px;height:212px;display:block;object-fit:cover;object-position:top">`);
  await t.waitForTimeout(150);
  await t.screenshot({ path: path.join(out, "page-1-thumb.png") });
  require("child_process").execFileSync("convert", [path.join(out, "page-1-thumb.png"), "-quality", "82", path.join(out, "page-1-thumb.webp")]);
  fs.unlinkSync(path.join(out, "page-1-thumb.png"));
  await b.close();
  for (const f of fs.readdirSync(out)) console.log(f, fs.statSync(path.join(out, f)).size);
})();
