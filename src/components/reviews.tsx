"use client";

import { useEffect, useState } from "react";
import { TypedHeading } from "@/components/typed";

type Review = { id: string; name: string; rating: number; message: string; createdAt: string };

/**
 * Words from people Ahmad has worked with. Reviews are posted from the admin
 * console only. The four placeholder entries the old site shipped with
 * (ids starting "rseed") are never shown publicly — a portfolio must not show
 * invented testimonials. The section stays hidden until a real review exists.
 */
const isSeed = (r: Review) => r.id.startsWith("rseed");

function splitName(full: string) {
  const [person, role] = full.split(" — ");
  return { person: person.trim(), role: (role ?? "").trim() };
}

export function Reviews() {
  const [reviews, setReviews] = useState<Review[]>([]);
  const [isAdmin, setIsAdmin] = useState(false);

  useEffect(() => {
    let alive = true;
    const idle = (cb: () => void) =>
      "requestIdleCallback" in window ? (window as Window & { requestIdleCallback: (c: () => void) => void }).requestIdleCallback(cb) : setTimeout(cb, 1);
    idle(() => {
      fetch("/api/reviews")
        .then((res) => (res.ok ? res.json() : null))
        .then((d) => { if (alive && d && Array.isArray(d.reviews)) setReviews((d.reviews as Review[]).filter((r) => !isSeed(r))); })
        .catch(() => {});
      fetch("/api/admin/status", { credentials: "same-origin" })
        .then((res) => (res.ok ? res.json() : null))
        .then((d) => { if (alive) setIsAdmin(Boolean(d?.admin)); })
        .catch(() => {});
    });
    return () => { alive = false; };
  }, []);

  const remove = async (id: string) => {
    const res = await fetch("/api/reviews", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      credentials: "same-origin",
      body: JSON.stringify({ action: "delete", id }),
    });
    if (res.ok) setReviews((list) => list.filter((r) => r.id !== id));
  };

  if (!reviews.length && !isAdmin) return null;

  return (
    <section className="sec" aria-labelledby="reviews-title">
      <div className="sec-head">
        <TypedHeading id="reviews-title" className="sec-title" text="Kind words" />
        {isAdmin ? <a href="/admin#reviews" className="sec-link">Manage reviews →</a> : null}
      </div>
      {reviews.length ? (
        <div className="quotes">
          {reviews.map((r) => {
            const { person, role } = splitName(r.name);
            return (
              <blockquote key={r.id} className="quote" style={{ margin: 0 }}>
                <p>“{r.message}”</p>
                <footer>
                  <b>{person}</b>{role ? `, ${role}` : ""} · <span aria-label={`${r.rating} out of 5`}>{"★".repeat(r.rating)}</span>
                  {isAdmin ? <button type="button" className="quote-del" onClick={() => void remove(r.id)}>Delete</button> : null}
                </footer>
              </blockquote>
            );
          })}
        </div>
      ) : (
        <p className="muted">No public reviews yet. (Only you see this — post real ones from the admin console.)</p>
      )}
    </section>
  );
}
