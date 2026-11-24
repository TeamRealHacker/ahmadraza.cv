"use client";

import { useEffect, useState } from "react";
import { REACTIONS } from "@/data/reaction-set";
import { play } from "@/lib/sound";

export type Counts = Record<string, Record<string, number>>;
export type Mine = Record<string, string[]>;

export async function fetchReactions(targets: string[]): Promise<{ counts: Counts; mine: Mine } | null> {
  if (!targets.length) return { counts: {}, mine: {} };
  try {
    const res = await fetch(`/api/react?t=${encodeURIComponent(targets.join(","))}`, { credentials: "same-origin", cache: "no-store" });
    return res.ok ? await res.json() : null;
  } catch {
    return null;
  }
}

/** Optimistic toggle; returns the server's view of this target afterwards. */
export async function sendReaction(target: string, key: string, on: boolean) {
  try {
    const res = await fetch("/api/react", {
      method: "POST",
      credentials: "same-origin",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ target, key, on }),
    });
    return res.ok ? ((await res.json()) as { counts: Counts; mine: Mine }) : null;
  } catch {
    return null;
  }
}

type BarProps = {
  target: string;
  label: string;
  counts?: Record<string, number>;
  mine?: string[];
  onChange?: (target: string, counts: Record<string, number>, mine: string[]) => void;
};

/** A row of emoji chips. Pass counts/mine from a parent, or let it fetch its own. */
export function ReactionBar({ target, label, counts: c0, mine: m0, onChange }: BarProps) {
  const controlled = c0 !== undefined;
  const [counts, setCounts] = useState<Record<string, number>>(c0 ?? {});
  const [mine, setMine] = useState<string[]>(m0 ?? []);
  const [pop, setPop] = useState<string | null>(null);

  useEffect(() => { if (controlled) { setCounts(c0 ?? {}); setMine(m0 ?? []); } }, [controlled, c0, m0]);
  useEffect(() => {
    if (controlled) return;
    let alive = true;
    void fetchReactions([target]).then((d) => {
      if (!alive || !d) return;
      setCounts(d.counts[target] ?? {});
      setMine(d.mine[target] ?? []);
    });
    return () => { alive = false; };
  }, [controlled, target]);

  const toggle = async (key: string) => {
    const on = !mine.includes(key);
    const nextMine = on ? [...mine, key] : mine.filter((k) => k !== key);
    const nextCounts = { ...counts, [key]: Math.max(0, (counts[key] ?? 0) + (on ? 1 : -1)) };
    setMine(nextMine);
    setCounts(nextCounts);
    if (on) { setPop(key); play("tick"); }
    const res = await sendReaction(target, key, on);
    if (res) {
      const rc = res.counts[target] ?? {};
      const rm = res.mine[target] ?? [];
      setCounts(rc);
      setMine(rm);
      onChange?.(target, rc, rm);
    } else {
      setMine(mine);
      setCounts(counts);
    }
  };

  return (
    <div className="reacts" role="group" aria-label={`Reactions for ${label}`}>
      {REACTIONS.map((r) => {
        const n = counts[r.key] ?? 0;
        const active = mine.includes(r.key);
        return (
          <button
            key={r.key}
            type="button"
            className="react"
            aria-pressed={active}
            aria-label={`${r.label}${n ? `, ${n}` : ""}`}
            onClick={() => void toggle(r.key)}
          >
            <span className={`react-e${pop === r.key && active ? " pop" : ""}`} aria-hidden="true" onAnimationEnd={() => setPop(null)}>{r.emoji}</span>
            {n ? <span className="react-n" aria-hidden="true">{n}</span> : null}
          </button>
        );
      })}
    </div>
  );
}
