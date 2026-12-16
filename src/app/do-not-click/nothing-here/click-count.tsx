"use client";

import { useEffect, useState } from "react";

const KEY = "ar_dnc";
const say = (n: number) =>
  n <= 1 ? "first time? we've all been there."
  : n === 2 ? "twice. curiosity is a strong drug."
  : n < 5 ? `that's ${n} times now. still nothing.`
  : n < 10 ? `${n} times. the button is starting to like you.`
  : `${n} times. at this point, it's a relationship.`;

/** Counts how many times this browser has reached the bottom of the rabbit hole. */
export function ClickCount() {
  const [n, setN] = useState(0);
  useEffect(() => {
    let v = 1;
    try { v = (Number(localStorage.getItem(KEY)) || 0) + 1; localStorage.setItem(KEY, String(v)); } catch {}
    // eslint-disable-next-line react-hooks/set-state-in-effect -- read once after mount (localStorage is client-only)
    setN(v);
  }, []);
  return <p className="nh-count" aria-live="polite">{n ? say(n) : "\u00a0"}</p>;
}
