"use client";

import { useEffect, useRef, useState, type FormEvent } from "react";
import { play } from "@/lib/sound";

type Status = "idle" | "sending" | "sent" | "error";
type Fields = Partial<Record<"name" | "email" | "message", string>>;

const EMAIL_RE = /^[^\s@<>"',;]+@[^\s@<>"',;]+\.[a-z]{2,}$/i;
const MAX = 4000;
/* Optional Cloudflare Turnstile: rendered only when a site key is configured
   at build time (the server enforces it only when TURNSTILE_SECRET_KEY is set). */
const TURNSTILE_KEY = process.env.NEXT_PUBLIC_TURNSTILE_SITE_KEY || "";

function validate(v: { name: string; email: string; message: string }): Fields {
  const f: Fields = {};
  if (v.name.trim().length < 2) f.name = "Please enter your name.";
  if (!EMAIL_RE.test(v.email.trim())) f.email = "That email doesn't look right.";
  if (v.message.trim().length < 10) f.message = "A little more detail, please (10+ characters).";
  return f;
}

/** Contact form → /api/contact. Honeypot, client validation, animated states. */
export function ContactForm() {
  const [v, setV] = useState({ name: "", email: "", message: "" });
  const [errs, setErrs] = useState<Fields>({});
  const [status, setStatus] = useState<Status>("idle");
  const [note, setNote] = useState("");
  const [shake, setShake] = useState(0);
  const hp = useRef<HTMLInputElement>(null);
  const formRef = useRef<HTMLFormElement>(null);
  /* when the form appeared: the server drops submissions made in < 2.5 s */
  const shownAt = useRef(0);
  useEffect(() => {
    shownAt.current = Date.now();
    if (!TURNSTILE_KEY || document.querySelector("script[data-turnstile]")) return;
    const sc = document.createElement("script");
    sc.src = "https://challenges.cloudflare.com/turnstile/v0/api.js";
    sc.async = true; sc.defer = true; sc.dataset.turnstile = "";
    document.head.appendChild(sc);
  }, []);

  const set = (k: keyof typeof v) => (e: { target: { value: string } }) => {
    setV((s) => ({ ...s, [k]: e.target.value }));
    if (errs[k]) setErrs((x) => ({ ...x, [k]: undefined }));
  };

  async function submit(e: FormEvent) {
    e.preventDefault();
    if (status === "sending") return;
    const f = validate(v);
    if (Object.keys(f).length) {
      setErrs(f);
      setShake((n) => n + 1);
      return;
    }
    setStatus("sending");
    setNote("");
    try {
      const res = await fetch("/api/contact", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          ...v,
          company: hp.current?.value ?? "",
          t: Math.max(0, Date.now() - shownAt.current),
          ...(TURNSTILE_KEY
            ? { turnstile: formRef.current?.querySelector<HTMLInputElement>("[name='cf-turnstile-response']")?.value ?? "" }
            : {}),
        }),
      });
      const data = (await res.json().catch(() => ({}))) as { ok?: boolean; error?: string; fields?: Fields };
      if (res.ok && data.ok) {
        setStatus("sent");
        play("press");
        return;
      }
      if (data.fields) setErrs(data.fields);
      setNote(data.error || "Something went wrong — please try again.");
      setStatus("error");
      setShake((n) => n + 1);
    } catch {
      setNote("You seem to be offline — please try again.");
      setStatus("error");
      setShake((n) => n + 1);
    }
  }

  if (status === "sent") {
    return (
      <div className="cf cf-done" role="status" aria-live="polite">
        <svg className="cf-check" viewBox="0 0 52 52" aria-hidden="true">
          <circle cx="26" cy="26" r="24" fill="none" />
          <path d="M15 27l7 7 15-16" fill="none" />
        </svg>
        <h3 className="cf-done-t">Message sent</h3>
        <p className="cf-done-s">Thanks, {v.name.trim().split(/\s+/)[0]} — I&apos;ll get back to you at {v.email.trim()} soon.</p>
        <button
          type="button"
          className="btn"
          onClick={() => {
            setV({ name: "", email: "", message: "" });
            setStatus("idle");
          }}
        >
          Send another
        </button>
      </div>
    );
  }

  return (
    <form ref={formRef} className="cf" onSubmit={submit} noValidate data-shake={shake ? (shake % 2 ? "a" : "b") : undefined} aria-describedby="cf-note">
      <div className="cf-grid">
        <label className="cf-field">
          <span className="cf-label">Name</span>
          <input name="name" autoComplete="name" value={v.name} onChange={set("name")} maxLength={80} aria-invalid={!!errs.name} placeholder="Your name" />
          {errs.name ? <span className="cf-err">{errs.name}</span> : null}
        </label>
        <label className="cf-field">
          <span className="cf-label">Email</span>
          <input name="email" type="email" autoComplete="email" inputMode="email" value={v.email} onChange={set("email")} maxLength={160} aria-invalid={!!errs.email} placeholder="you@example.com" />
          {errs.email ? <span className="cf-err">{errs.email}</span> : null}
        </label>
      </div>
      <label className="cf-field">
        <span className="cf-label">
          Message <span className="cf-count" aria-hidden="true">{v.message.length}/{MAX}</span>
        </span>
        <textarea name="message" rows={6} value={v.message} onChange={set("message")} maxLength={MAX} aria-invalid={!!errs.message} placeholder="What are we building? A rough timeline and a link you like help a lot." />
        {errs.message ? <span className="cf-err">{errs.message}</span> : null}
      </label>
      {/* honeypot — hidden from people and screen readers */}
      <div className="cf-hp" aria-hidden="true">
        <label>Company <input ref={hp} name="company" tabIndex={-1} autoComplete="off" /></label>
      </div>
      {TURNSTILE_KEY ? <div className="cf-turnstile" data-sitekey={TURNSTILE_KEY} data-theme="auto" data-size="flexible" /> : null}
      <div className="cf-foot">
        <button type="submit" className="btn btn-solid cf-send" disabled={status === "sending"} data-busy={status === "sending" || undefined}>
          <span className="cf-send-l">{status === "sending" ? "Sending…" : "Send message"}</span>
          <span className="cf-spin" aria-hidden="true" />
        </button>
        <p id="cf-note" className={`cf-note${status === "error" ? " is-err" : ""}`} role="status" aria-live="polite">
          {status === "error" ? note : "Goes straight to my inbox. I usually reply within a day."}
        </p>
      </div>
    </form>
  );
}
