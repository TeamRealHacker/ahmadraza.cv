/* Renders the Open Graph cards in public/og (1200x630) from the live design.
   Usage: node scripts/make-og.cjs <projects.json> ; needs puppeteer-core + Chrome. */
const fs = require("fs"), path = require("path");
/* puppeteer-core by default; set PLAYWRIGHT=/path/to/playwright to use Playwright's Chromium instead.
   ONLY=socials,resume renders just those cards. */
const puppeteer = process.env.PLAYWRIGHT ? null : require(process.env.PUPPETEER || "puppeteer-core");
const root = path.resolve(__dirname, "..");
const pub = path.join(root, "public");
const b64 = (f, mime) => `data:${mime};base64,${fs.readFileSync(path.join(pub, f)).toString("base64")}`;
const font = `data:font/woff2;base64,${fs.readFileSync(path.join(root, "src/fonts/geist-latin.woff2")).toString("base64")}`;
const serif = `data:font/woff2;base64,${fs.readFileSync(path.join(root, "src/fonts/instrument-serif-italic.woff2")).toString("base64")}`;
const avatar = b64("images/ahmad-raza.webp", "image/webp");
const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]);

const css = `
@font-face{font-family:Geist;src:url(${font}) format("woff2");font-weight:100 900}
@font-face{font-family:Serif;src:url(${serif}) format("woff2");font-style:italic}
*{box-sizing:border-box;margin:0}
body{width:1200px;height:630px;overflow:hidden;font-family:Geist,sans-serif;color:#151513;
 background:#fbfbfa;position:relative}
.glow{position:absolute;right:-180px;top:-220px;width:760px;height:760px;border-radius:50%;
 background:radial-gradient(circle,rgba(129,140,248,.28),rgba(165,180,252,.12) 40%,rgba(251,251,250,0) 70%)}
.glow2{position:absolute;left:-260px;bottom:-360px;width:700px;height:700px;border-radius:50%;
 background:radial-gradient(circle,rgba(99,102,241,.08),rgba(251,251,250,0) 65%)}
.top{position:absolute;left:72px;right:72px;top:56px;display:flex;justify-content:space-between;align-items:center;font-size:24px;color:#6b6a66}
.brand{display:flex;align-items:center;gap:14px;color:#151513;font-weight:600}
.brand img{width:44px;height:44px;border-radius:50%;object-fit:cover;box-shadow:0 0 0 3px #fff,0 4px 14px rgba(0,0,0,.12)}
.bottom{position:absolute;left:72px;right:72px;bottom:52px;display:flex;justify-content:space-between;align-items:center;font-size:22px;color:#6b6a66}
.rule{position:absolute;left:72px;right:72px;bottom:104px;height:1px;background:#e5e6eb}
.rule:before{content:"";position:absolute;left:0;top:0;width:120px;height:2px;background:#4f46e5}
.kick{font-size:22px;letter-spacing:.14em;text-transform:uppercase;color:#4f46e5;font-weight:600}
em{font-family:Serif;font-weight:400;color:#4f46e5}
.chips{display:flex;gap:10px;flex-wrap:wrap}
.chip{font-size:19px;padding:7px 16px;border:1px solid #e2e3ea;border-radius:999px;background:rgba(255,255,255,.75);color:#3d3c39}
`;

function frame(inner, foot = "Full Stack Developer · known as MrReal · Team RealHackers") {
  return `<!doctype html><html><head><style>${css}</style></head><body><div class="glow"></div><div class="glow2"></div>
  <div class="top"><div class="brand"><img src="${avatar}">Ahmad Raza</div><div>ahmadraza.cv</div></div>
  ${inner}<div class="rule"></div><div class="bottom"><div>${foot}</div><div>Faisalabad, Pakistan</div></div></body></html>`;
}

function pageCard(kicker, title, sub) {
  return frame(`<div style="position:absolute;left:72px;top:160px;width:1056px">
    <div class="kick">${kicker}</div>
    <div style="font-size:96px;font-weight:650;letter-spacing:-.035em;line-height:1.02;margin-top:18px">${title}</div>
    <div style="font-size:32px;color:#5e5d59;margin-top:22px;max-width:900px;line-height:1.3">${sub}</div></div>`);
}

function homeCard() {
  return frame(`<div style="position:absolute;left:72px;top:150px;display:flex;align-items:center;gap:56px">
     <img src="${avatar}" style="width:240px;height:240px;border-radius:50%;object-fit:cover;box-shadow:0 0 0 8px #fff,0 18px 50px rgba(30,27,75,.16)">
     <div><div class="kick">Known as MrReal</div><div style="font-size:112px;font-weight:650;letter-spacing:-.04em;line-height:1;margin-top:14px">Ahmad <em>Raza</em></div>
     <div style="font-size:32px;color:#5e5d59;margin-top:20px;line-height:1.3;max-width:640px">Websites, apps &amp; AI tools — PK Launcher, Wispify, Flownook, POX.</div></div></div>`,
     "Full Stack Developer · known as MrReal · Team RealHackers");
}

function projectCard(p) {
  const img = b64(p.image.replace(/^\//, ""), "image/webp");
  const portrait = p.shape === "portrait" || p.shape === "square";
  const w = portrait ? 310 : 560, h = portrait ? 380 : 350;
  const nda = p.confidential ? `<div style="position:absolute;left:16px;top:16px;font-size:17px;font-weight:600;padding:6px 12px;border-radius:999px;background:rgba(21,21,19,.82);color:#fff">Confidential · NDA</div>` : "";
  const tl = esc(p.tagline);
  return frame(`<div style="position:absolute;left:72px;top:150px;width:${1056 - w - 56}px">
      <div class="kick">Case study${p.year ? " · " + esc(p.year) : ""}</div>
      <div style="font-size:${p.title.length > 14 ? 66 : 80}px;font-weight:650;letter-spacing:-.035em;line-height:1.02;margin-top:16px">${esc(p.title)}</div>
      <div style="font-size:28px;color:#5e5d59;margin-top:16px;line-height:1.3">${tl}</div>
      <div class="chips" style="margin-top:26px">${p.stack.slice(0, 3).map((s) => `<span class="chip">${esc(s)}</span>`).join("")}</div></div>
    <div style="position:absolute;right:72px;top:${portrait ? 118 : 140}px;width:${w}px;height:${h}px;border-radius:22px;overflow:hidden;border:1px solid #e2e3ea;box-shadow:0 30px 70px rgba(30,27,75,.18);background:#fff">
      <img src="${img}" style="width:100%;height:100%;object-fit:cover;object-position:top">${nda}</div>`,
    "A project by Ahmad Raza (MrReal)");
}

(async () => {
  const projects = JSON.parse(fs.readFileSync(process.argv[2], "utf8"));
  const cards = [
    ["home", homeCard()],
    ["work", pageCard("Work", "Apps, AI tools <em>&amp;</em> websites", "Selected projects by Ahmad Raza — from PK Launcher and Flownook to client sites.")],
    ["about", pageCard("About", "Ahmad Raza <em>(MrReal)</em>", "Self-taught full stack developer &amp; designer, founder of Team RealHackers in Faisalabad.")],
    ["experience", pageCard("Experience", "What I’ve <em>built</em>", "Founder &amp; developer at Team RealHackers — websites, AI tools, software and automation.")],
    ["contact", pageCard("Contact", "Say <em>hello</em>", "Websites, apps, AI tools, logos, thumbnails and video editing — hello@ahmadraza.cv")],
    ["life", pageCard("Life", "Moments <em>&amp;</em> notes", "Snapshots and small updates from Ahmad Raza (MrReal).")],
    ["socials", pageCard("Socials", "Find me <em>online</em>", "GitHub, YouTube, LinkedIn, Hugging Face, my projects and résumé — every link of Ahmad Raza (MrReal).")],
    ["resume", pageCard("Résumé", "Ahmad Raza <em>CV</em>", "Founder &amp; full-stack developer, Team RealHackers. One page — view it or download the PDF.")],
    ...projects.map((p) => [`work-${p.slug}`, projectCard(p)]),
  ];
  const only = process.env.ONLY ? process.env.ONLY.split(",") : null;
  const browser = puppeteer
    ? await puppeteer.launch({ executablePath: process.env.CHROME, args: ["--no-sandbox"] })
    : await require(process.env.PLAYWRIGHT).chromium.launch();
  const page = await browser.newPage();
  if (page.setViewport) await page.setViewport({ width: 1200, height: 630, deviceScaleFactor: 1 });
  else await page.setViewportSize({ width: 1200, height: 630 });
  for (const [name, html] of cards) {
    if (only && !only.includes(name)) continue;
    await page.setContent(html, { waitUntil: "load" });
    await page.evaluate(() => document.fonts.ready);
    await page.screenshot({ path: path.join(pub, "og", `${name}.jpg`), type: "jpeg", quality: 88 });
    console.log("og/" + name + ".jpg");
  }
  await browser.close();
})();
