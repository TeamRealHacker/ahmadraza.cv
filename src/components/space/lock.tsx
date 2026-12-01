"use client";

import { useEffect, useRef, useState, type FormEvent, type KeyboardEvent } from "react";
import { LockIcon } from "@/components/ui-icons";
import { api } from "./api";

const coarse = () => typeof window !== "undefined" && matchMedia("(pointer: coarse)").matches;

function Dots({ n, max = 8, shake }: { n: number; max?: number; shake: number }) {
  const shown = Math.max(4, Math.min(max, n + (n < max ? 1 : 0)));
  return (
    <span className="sp-dots" data-shake={shake % 2} aria-hidden="true">
      {Array.from({ length: shown }, (_, i) => <i key={i} className={i < n ? "on" : ""} />)}
    </span>
  );
}

/**
 * Two-step lock: a PIN on an iOS-style keypad (or the keyboard), then the
 * password ("word"). Both are checked together server-side; the response
 * never says which one was wrong.
 */
export function LockScreen({ onUnlocked }: { onUnlocked: () => void }) {
  const [step, setStep] = useState<"pin" | "word">("pin");
  const [pin, setPin] = useState("");
  const [word, setWord] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [shake, setShake] = useState(0);
  const [touch, setTouch] = useState(false);
  const pinRef = useRef<HTMLInputElement>(null);
  const wordRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- pointer type is only known in the browser
    setTouch(coarse());
  }, []);
  useEffect(() => {
    if (step === "pin" && !coarse()) pinRef.current?.focus({ preventScroll: true });
    if (step === "word") wordRef.current?.focus({ preventScroll: true });
  }, [step]);

  const press = (d: string) => { setError(""); setPin((p) => (p.length < 8 ? p + d : p)); };
  const back = () => setPin((p) => p.slice(0, -1));
  const next = () => {
    if (pin.length < 4) { setError("The PIN has at least 4 digits."); setShake((s) => s + 1); return; }
    setError("");
    setStep("word");
  };

  const submit = async (e?: FormEvent) => {
    e?.preventDefault();
    if (!word) return;
    setBusy(true);
    const res = await api<{ left?: number; retryAfter?: number }>("/unlock", { method: "POST", json: { pin, pass: word } });
    setBusy(false);
    if (res.ok) { setPin(""); setWord(""); onUnlocked(); return; }
    setShake((s) => s + 1);
    setWord("");
    setPin("");
    setStep("pin");
    if (res.status === 429) {
      const m = Math.max(1, Math.ceil((res.data.retryAfter ?? 900) / 60));
      setError(`Too many tries. Try again in about ${m} minute${m === 1 ? "" : "s"}.`);
    } else if (res.status === 401) {
      const left = res.data.left;
      setError(left !== undefined && left > 0 && left <= 3 ? `That didn't match. ${left} ${left === 1 ? "try" : "tries"} left.` : "That didn't match.");
    } else {
      setError(res.data.error ?? "Couldn't unlock right now.");
    }
  };

  const onPinKey = (e: KeyboardEvent<HTMLInputElement>) => {
    if (e.key === "Enter") { e.preventDefault(); next(); }
  };

  return (
    <div className="sp-lock" role="group" aria-labelledby="sp-lock-t">
      <span className="sp-lock-ico" aria-hidden="true"><LockIcon /></span>
      <h3 id="sp-lock-t" className="sp-lock-t">{step === "pin" ? "Enter PIN" : "And the word"}</h3>
      <p className="sp-lock-sub">This canvas is private.</p>

      {step === "pin" ? (
        <>
          <label className="sp-pin">
            <span className="visually-hidden">PIN</span>
            <input
              ref={pinRef}
              type="password"
              inputMode={touch ? "none" : "numeric"}
              readOnly={touch}
              autoComplete="off"
              pattern="\d*"
              maxLength={8}
              value={pin}
              onChange={(e) => { setError(""); setPin(e.target.value.replace(/\D/g, "").slice(0, 8)); }}
              onKeyDown={onPinKey}
              aria-describedby={error ? "sp-lock-err" : undefined}
            />
            <Dots n={pin.length} shake={shake} />
          </label>
          <div className="sp-keypad" role="group" aria-label="Keypad">
            {["1", "2", "3", "4", "5", "6", "7", "8", "9"].map((d) => (
              <button key={d} type="button" onClick={() => press(d)}>{d}</button>
            ))}
            <button type="button" className="sp-key-fn" onClick={back} aria-label="Delete last digit" disabled={!pin}>⌫</button>
            <button type="button" onClick={() => press("0")}>0</button>
            <button type="button" className="sp-key-go" onClick={next} aria-label="Next" disabled={pin.length < 4}>→</button>
          </div>
        </>
      ) : (
        <form className="sp-word" onSubmit={submit}>
          <label>
            <span className="visually-hidden">Password</span>
            <input
              ref={wordRef}
              type="password"
              autoComplete="current-password"
              placeholder="Password"
              value={word}
              maxLength={128}
              onChange={(e) => setWord(e.target.value)}
              aria-describedby={error ? "sp-lock-err" : undefined}
            />
          </label>
          <div className="sp-form-actions">
            <button type="button" className="sp-btn sp-btn-quiet" onClick={() => { setStep("pin"); setWord(""); }}>Back</button>
            <button type="submit" className="sp-btn sp-btn-solid" disabled={busy || !word}>{busy ? "Unlocking…" : "Unlock"}</button>
          </div>
        </form>
      )}
      <p id="sp-lock-err" className="sp-err" role="alert">{error}</p>
    </div>
  );
}

/**
 * First-run (or reset) screen. Shown only while the owner is signed in to
 * /admin; the server re-checks that session before storing anything.
 */
export function SetupScreen({ reset, onDone, onCancel }: { reset?: boolean; onDone: () => void; onCancel?: () => void }) {
  const [pin, setPin] = useState("");
  const [pin2, setPin2] = useState("");
  const [pass, setPass] = useState("");
  const [pass2, setPass2] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    if (!/^\d{4,8}$/.test(pin)) return setError("The PIN must be 4 to 8 digits.");
    if (pin !== pin2) return setError("The two PINs don't match.");
    if (pass.length < 8) return setError("The password needs at least 8 characters.");
    if (pass !== pass2) return setError("The two passwords don't match.");
    setBusy(true);
    const res = await api("/setup", { method: "POST", json: { pin, pass } });
    setBusy(false);
    if (!res.ok) return setError(res.data.error ?? "Couldn't save that.");
    setPin(""); setPin2(""); setPass(""); setPass2("");
    window.sessionStorage.removeItem("ar_space_setup");
    onDone();
  };

  return (
    <form className="sp-lock sp-setup" onSubmit={submit} aria-labelledby="sp-setup-t">
      <span className="sp-lock-ico" aria-hidden="true"><LockIcon /></span>
      <h3 id="sp-setup-t" className="sp-lock-t">{reset ? "Change PIN & password" : "Set up your canvas"}</h3>
      <p className="sp-lock-sub">
        {reset
          ? "Every signed-in device is locked out when you save."
          : "Choose a PIN and a password. Only hashes are stored, so nobody can read them back — not even from the database."}
      </p>
      <div className="sp-setup-grid">
        <label><span>PIN (4–8 digits)</span><input type="password" inputMode="numeric" pattern="\d*" autoComplete="new-password" maxLength={8} value={pin} onChange={(e) => setPin(e.target.value.replace(/\D/g, ""))} required /></label>
        <label><span>PIN again</span><input type="password" inputMode="numeric" pattern="\d*" autoComplete="new-password" maxLength={8} value={pin2} onChange={(e) => setPin2(e.target.value.replace(/\D/g, ""))} required /></label>
        <label><span>Password (8+ characters)</span><input type="password" autoComplete="new-password" maxLength={128} value={pass} onChange={(e) => setPass(e.target.value)} required /></label>
        <label><span>Password again</span><input type="password" autoComplete="new-password" maxLength={128} value={pass2} onChange={(e) => setPass2(e.target.value)} required /></label>
      </div>
      <p className="sp-err" role="alert">{error}</p>
      <div className="sp-form-actions">
        {onCancel ? <button type="button" className="sp-btn sp-btn-quiet" onClick={onCancel}>Cancel</button> : null}
        <button type="submit" className="sp-btn sp-btn-solid" disabled={busy}>{busy ? "Saving…" : reset ? "Save new PIN" : "Save & open canvas"}</button>
      </div>
    </form>
  );
}
