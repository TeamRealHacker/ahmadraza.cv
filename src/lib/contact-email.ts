/**
 * Contact-form emails: the branded notification to Ahmad and the auto-reply
 * to the visitor. Table layout + inline CSS for Gmail / Outlook / Apple Mail,
 * dark "space" look that matches ahmadraza.cv. The Goku avatar ships inline as
 * an attachment referenced by cid:avatar, so no hosted image is needed.
 * Nothing here names the mail provider.
 */
import { AVATAR_PNG_BASE64 } from "./email-avatar";

export const esc = (s: string) =>
  s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;").replace(/'/g, "&#39;");

/** Inline avatar attachment (Resend: content_id → referenced as cid:avatar). */
export const AVATAR_ATTACHMENT = { filename: "avatar.png", content: AVATAR_PNG_BASE64, content_id: "avatar", content_type: "image/png" };

const FONT = "-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,'Helvetica Neue',Helvetica,Arial,sans-serif";
const C = {
  page: "#07070a",
  card: "#111114",
  line: "#24242b",
  ink: "#f5f5f7",
  body: "#d4d4d8",
  muted: "#8b8b96",
  faint: "#5f5f6b",
  accent: "#818cf8",
  quote: "#0c0c10",
};

export function karachiTime(d = new Date()): string {
  return (
    new Intl.DateTimeFormat("en-GB", {
      timeZone: "Asia/Karachi",
      weekday: "short",
      day: "numeric",
      month: "short",
      year: "numeric",
      hour: "numeric",
      minute: "2-digit",
      hour12: true,
    })
      .format(d)
      .replace(/\b(am|pm)\b/i, (m) => m.toUpperCase()) + " PKT"
  );
}

const link = (href: string, label: string, color = C.ink, extra = "") =>
  `<a href="${esc(href)}" style="color:${color};text-decoration:none;${extra}">${label}</a>`;

const paragraphs = (s: string) => esc(s).replace(/\r?\n/g, "<br>");

/** Round avatar with a soft gradient ring (padding on a rounded cell = ring; works without box-shadow). */
function avatar(size: number): string {
  const ring = Math.max(2, Math.round(size / 26));
  return `<table role="presentation" cellpadding="0" cellspacing="0" border="0" style="border-collapse:separate;"><tr>
<td style="padding:${ring}px;border-radius:999px;background:#6366f1;background-image:linear-gradient(135deg,#c7d2fe 0%,#818cf8 45%,#4f46e5 100%);">
<table role="presentation" cellpadding="0" cellspacing="0" border="0" style="border-collapse:separate;"><tr><td style="padding:${ring}px;border-radius:999px;background:#07070a;">
<img src="cid:avatar" width="${size}" height="${size}" alt="Ahmad Raza" style="display:block;width:${size}px;height:${size}px;border-radius:999px;border:0;outline:none;">
</td></tr></table></td></tr></table>`;
}

/** Bulletproof button: a rounded cell with a padded link inside. */
function button(href: string, label: string): string {
  return `<table role="presentation" cellpadding="0" cellspacing="0" border="0" class="btn" style="border-collapse:separate;"><tr>
<td align="center" bgcolor="#f5f5f7" style="border-radius:14px;background:#f5f5f7;">
<a href="${esc(href)}" style="display:inline-block;padding:15px 28px;font-family:${FONT};font-size:15px;font-weight:600;line-height:1;color:#0a0a0c;text-decoration:none;border-radius:14px;">${label}</a>
</td></tr></table>`;
}

function pill(href: string, label: string): string {
  return `<td style="padding:0 8px 8px 0;"><table role="presentation" cellpadding="0" cellspacing="0" border="0" style="border-collapse:separate;"><tr>
<td style="border:1px solid ${C.line};border-radius:999px;background:#17171c;">
<a href="${esc(href)}" style="display:inline-block;padding:8px 14px;font-family:${FONT};font-size:12.5px;font-weight:500;color:${C.body};text-decoration:none;">${label}</a>
</td></tr></table></td>`;
}

/** Brand row: avatar + name + site, used in the hero of both emails. */
function brand(): string {
  return `<table role="presentation" cellpadding="0" cellspacing="0" border="0"><tr>
<td style="vertical-align:middle;">${avatar(44)}</td>
<td style="vertical-align:middle;padding-left:14px;font-family:${FONT};">
<div style="font-size:15px;font-weight:650;color:${C.ink};letter-spacing:-.01em;line-height:1.25;">Ahmad Raza</div>
<div style="font-size:13px;line-height:1.4;">${link("https://ahmadraza.cv", "ahmadraza.cv", C.muted)}</div>
</td></tr></table>`;
}

/** Dark hero band with a subtle nebula gradient. */
function hero(inner: string): string {
  return `<tr><td class="px" style="padding:30px 40px 34px;border-radius:20px 20px 0 0;background-color:#0d0b1a;background-image:radial-gradient(120% 140% at 100% 0%,rgba(129,140,248,.32) 0%,rgba(96,165,250,.10) 38%,rgba(13,11,26,0) 70%),radial-gradient(90% 120% at 0% 100%,rgba(240,171,252,.14) 0%,rgba(13,11,26,0) 60%),linear-gradient(180deg,#120f24 0%,#0b0a14 100%);border-bottom:1px solid ${C.line};">
${inner}
</td></tr>`;
}

function shell(preheader: string, rows: string, footer: string): string {
  return `<!doctype html>
<html lang="en" xmlns="http://www.w3.org/1999/xhtml"><head>
<meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<meta name="x-apple-disable-message-reformatting">
<meta name="format-detection" content="telephone=no,date=no,address=no,email=no,url=no">
<meta name="color-scheme" content="dark"><meta name="supported-color-schemes" content="dark">
<title>${esc(preheader)}</title>
<style>
  a[x-apple-data-detectors]{color:inherit!important;text-decoration:none!important;}
  u + #body a{color:inherit;text-decoration:none;}
  @media (max-width:620px){
    .px{padding-left:22px!important;padding-right:22px!important;}
    .h1{font-size:25px!important;line-height:1.25!important;}
    .wrap{padding:12px 8px!important;}
    .btn{width:100%!important;}
    .btn a{display:block!important;}
    .lbl{width:92px!important;}
  }
</style>
</head>
<body id="body" style="margin:0;padding:0;background:${C.page};-webkit-text-size-adjust:100%;">
<div style="display:none;max-height:0;overflow:hidden;opacity:0;color:transparent;font-size:1px;line-height:1px;">${esc(preheader)}&#8199;&#847;&#8199;&#847;&#8199;&#847;&#8199;&#847;&#8199;&#847;&#8199;&#847;</div>
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" bgcolor="${C.page}" style="background:${C.page};">
<tr><td align="center" class="wrap" style="padding:36px 16px;">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="max-width:600px;border-collapse:separate;background:${C.card};border:1px solid ${C.line};border-radius:20px;">
${rows}
</table>
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="max-width:600px;">
<tr><td class="px" align="center" style="padding:22px 40px 8px;font-family:${FONT};font-size:12px;line-height:1.7;color:${C.faint};">${footer}</td></tr>
</table>
</td></tr></table>
</body></html>`;
}

const kicker = (label: string) =>
  `<span style="display:inline-block;padding:5px 11px;border-radius:999px;background:rgba(129,140,248,.14);border:1px solid rgba(129,140,248,.35);font-family:${FONT};font-size:11px;font-weight:600;letter-spacing:.08em;text-transform:uppercase;color:#a5b4fc;">${label}</span>`;

function quote(text: string, accent = C.accent): string {
  return `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="border-collapse:separate;"><tr>
<td width="4" style="width:4px;border-radius:4px 0 0 4px;background:${accent};background-image:linear-gradient(180deg,#c7d2fe,#818cf8 50%,#4f46e5);font-size:0;line-height:0;">&nbsp;</td>
<td style="padding:20px 22px;background:${C.quote};border:1px solid ${C.line};border-left:0;border-radius:0 14px 14px 0;font-family:${FONT};font-size:15.5px;line-height:1.7;color:${C.body};">${paragraphs(text)}</td>
</tr></table>`;
}

const label = (s: string) =>
  `<td class="lbl" width="96" style="width:96px;padding:12px 12px 12px 0;vertical-align:top;font-family:${FONT};font-size:11.5px;font-weight:600;letter-spacing:.07em;text-transform:uppercase;color:${C.faint};">${s}</td>`;
const value = (html: string) =>
  `<td style="padding:12px 0;vertical-align:top;font-family:${FONT};font-size:15px;line-height:1.45;color:${C.ink};">${html}</td>`;

export type ContactMessage = { name: string; email: string; message: string; at?: Date };

export function notifyEmail({ name, email, message, at = new Date() }: ContactMessage) {
  const when = karachiTime(at);
  const first = name.split(/\s+/)[0] || name;
  const mailto = `mailto:${email}?subject=${encodeURIComponent("Re: your message on ahmadraza.cv")}`;
  const divider = `<tr><td colspan="2" style="height:1px;line-height:1px;font-size:0;background:${C.line};">&nbsp;</td></tr>`;

  const rows = `
${hero(`${brand()}
<div style="height:30px;line-height:30px;font-size:0;">&nbsp;</div>
${kicker("Contact form")}
<h1 class="h1" style="margin:16px 0 10px;font-family:${FONT};font-size:30px;line-height:1.2;font-weight:700;letter-spacing:-.025em;color:${C.ink};">New message from your portfolio</h1>
<p style="margin:0;font-family:${FONT};font-size:15.5px;line-height:1.6;color:${C.body};"><strong style="color:${C.ink};font-weight:600;">${esc(name)}</strong> wants to talk. Their details and message are below.</p>`)}
<tr><td class="px" style="padding:30px 40px 6px;">
  <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="border-collapse:separate;border:1px solid ${C.line};border-radius:14px;background:#15151a;">
  <tr><td style="padding:4px 20px;">
    <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0">
      <tr>${label("Name")}${value(`<span style="font-weight:600;">${esc(name)}</span>`)}</tr>
      ${divider}
      <tr>${label("Email")}${value(link(`mailto:${email}`, esc(email), C.accent))}</tr>
      ${divider}
      <tr>${label("Received")}${value(`<span style="color:${C.body};">${esc(when)}</span>`)}</tr>
    </table>
  </td></tr></table>
</td></tr>
<tr><td class="px" style="padding:26px 40px 0;">
  <p style="margin:0 0 12px;font-family:${FONT};font-size:11.5px;font-weight:600;letter-spacing:.08em;text-transform:uppercase;color:${C.faint};">Message</p>
  ${quote(message)}
</td></tr>
<tr><td class="px" style="padding:30px 40px 36px;">
  ${button(mailto, `Reply to ${esc(first)} &rarr;`)}
  <p style="margin:14px 0 0;font-family:${FONT};font-size:13px;line-height:1.6;color:${C.muted};">Or just hit reply — it goes straight to ${link(`mailto:${email}`, esc(email), C.body)}.</p>
</td></tr>`;

  const html = shell(
    `${name}: ${message.replace(/\s+/g, " ").slice(0, 110)}`,
    rows,
    `Sent from the contact form on ${link("https://ahmadraza.cv", "ahmadraza.cv", C.muted)}`,
  );
  const text = `NEW MESSAGE FROM YOUR PORTFOLIO
================================

Name:      ${name}
Email:     ${email}
Received:  ${when}

Message
-------
${message}

Reply to ${first}: just hit reply, or write to ${email}

--
Sent from the contact form on ahmadraza.cv`;
  return { subject: `New message from ${name} — ahmadraza.cv`, html, text, attachments: [AVATAR_ATTACHMENT] };
}

export function autoReplyEmail({ name, message }: ContactMessage) {
  const first = name.split(/\s+/)[0] || name;
  const quoted = message.length > 600 ? `${message.slice(0, 600)}…` : message;

  const rows = `
${hero(`<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0"><tr><td align="center">
${avatar(84)}
<div style="height:20px;line-height:20px;font-size:0;">&nbsp;</div>
${kicker("Message received")}
<h1 class="h1" style="margin:16px 0 8px;font-family:${FONT};font-size:30px;line-height:1.2;font-weight:700;letter-spacing:-.025em;color:${C.ink};">Thanks, ${esc(first)}!</h1>
<p style="margin:0;font-family:${FONT};font-size:15.5px;line-height:1.6;color:${C.body};">Your message landed safely in my inbox.</p>
</td></tr></table>`)}
<tr><td class="px" style="padding:32px 40px 4px;font-family:${FONT};font-size:16px;line-height:1.7;color:${C.body};">
  <p style="margin:0 0 14px;">Hi ${esc(first)},</p>
  <p style="margin:0 0 14px;">Thanks for reaching out — I&rsquo;ve got your message and I&rsquo;ll reply soon, usually within a day. If anything else comes to mind, just reply to this email.</p>
</td></tr>
<tr><td class="px" style="padding:14px 40px 0;">
  <table role="presentation" cellpadding="0" cellspacing="0" border="0"><tr>
    <td style="vertical-align:middle;">${avatar(40)}</td>
    <td style="vertical-align:middle;padding-left:14px;font-family:${FONT};">
      <div style="font-size:15px;font-weight:650;color:${C.ink};line-height:1.3;">Ahmad Raza</div>
      <div style="font-size:13px;color:${C.muted};line-height:1.45;">Team RealHackers &middot; Developer &amp; designer</div>
    </td>
  </tr></table>
  <div style="height:18px;line-height:18px;font-size:0;">&nbsp;</div>
  <table role="presentation" cellpadding="0" cellspacing="0" border="0"><tr>
    ${pill("https://ahmadraza.cv", "ahmadraza.cv")}
    ${pill("https://github.com/MrRealORG", "GitHub")}
    ${pill("https://www.linkedin.com/in/ahmadstack", "LinkedIn")}
  </tr></table>
</td></tr>
<tr><td class="px" style="padding:24px 40px 38px;">
  <div style="height:1px;line-height:1px;font-size:0;background:${C.line};margin:0 0 24px;">&nbsp;</div>
  <p style="margin:0 0 12px;font-family:${FONT};font-size:11.5px;font-weight:600;letter-spacing:.08em;text-transform:uppercase;color:${C.faint};">Your message</p>
  ${quote(quoted)}
</td></tr>`;

  const html = shell(
    "Thanks — I got your message and I'll reply soon.",
    rows,
    `You&rsquo;re getting this because you used the contact form on ${link("https://ahmadraza.cv", "ahmadraza.cv", C.muted)}.`,
  );
  const text = `Thanks, ${first}!

Hi ${first},

Thanks for reaching out — I've got your message and I'll reply soon, usually within a day. If anything else comes to mind, just reply to this email.

Ahmad Raza
Team RealHackers · Developer & designer
https://ahmadraza.cv · https://github.com/MrRealORG · https://www.linkedin.com/in/ahmadstack

Your message:
${quoted}

--
You're getting this because you used the contact form on ahmadraza.cv.`;
  return { subject: "Thanks — I got your message", html, text, attachments: [AVATAR_ATTACHMENT] };
}
