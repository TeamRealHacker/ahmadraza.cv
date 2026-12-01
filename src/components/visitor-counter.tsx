"use client";

import { useEffect, useState } from "react";

/**
 * "You are visitor #N". Counted server-side without cookies: a salted daily
 * hash of IP + user agent, so each visitor counts once a day and bots don't
 * count at all. No consent banner is needed for it.
 */
export function VisitorCounter() {
  const [count, setCount] = useState<number | null>(null);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    const ctrl = new AbortController();
    /* once per tab: client navigations re-mount the footer, not the visit */
    let cached: number | null = null;
    try { cached = Number(sessionStorage.getItem("ar_visitor_n")) || null; } catch {}
    if (cached) {
      // eslint-disable-next-line react-hooks/set-state-in-effect -- restore this tab's number
      setCount(cached);
      return;
    }
    fetch("/api/visitors", { method: "POST", signal: ctrl.signal, credentials: "same-origin" })
      .then((r) => (r.ok ? r.json() : Promise.reject(new Error(String(r.status)))))
      .then((d: { count: number }) => {
        setCount(d.count);
        try { sessionStorage.setItem("ar_visitor_n", String(d.count)); } catch {}
      })
      .catch((e) => e?.name !== "AbortError" && setFailed(true));
    return () => ctrl.abort();
  }, []);

  return (
    <p className="footer-visitor" aria-live="polite">
      <span className="footer-visitor-dot" aria-hidden="true" />
      {failed ? (
        <span>Thanks for stopping by.</span>
      ) : (
        <span>
          You are visitor{" "}
          <strong className="tabular-nums">
            {count === null ? <><span className="skeleton skeleton-inline" aria-hidden="true" /><span className="visually-hidden">loading</span></> : `#${count.toLocaleString("en-US")}`}
          </strong>
        </span>
      )}
    </p>
  );
}
