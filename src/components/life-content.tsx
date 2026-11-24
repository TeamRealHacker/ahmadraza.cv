"use client";

import { useEffect, useRef, useState } from "react";
import type { LifePost } from "@/data/life";
import { prepareImage } from "@/lib/prepare-image";
import { fetchReactions, ReactionBar, type Counts, type Mine } from "./reactions";

const fmt = (d: string) => {
  const t = new Date(`${d}T12:00:00`);
  return Number.isNaN(t.getTime()) ? d : t.toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" });
};

/** Owner-only composer: pick a photo, write a caption, post. */
function Composer({ onPosted }: { onPosted: (posts: LifePost[]) => void }) {
  const [img, setImg] = useState<{ src: string; width: number; height: number } | null>(null);
  const [caption, setCaption] = useState("");
  const [alt, setAlt] = useState("");
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");
  const file = useRef<HTMLInputElement>(null);

  const pick = async (f?: File | null) => {
    if (!f) return;
    setErr("");
    try { setImg(await prepareImage(f)); } catch { setErr("That image could not be read."); }
  };

  const post = async () => {
    if (!caption.trim()) return setErr("Write a caption first.");
    setBusy(true);
    setErr("");
    try {
      const res = await fetch("/api/board", {
        method: "POST",
        credentials: "same-origin",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "post", caption, alt: alt || caption, ...(img ?? {}) }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data?.error || "Could not post");
      onPosted(data.posts);
      setImg(null); setCaption(""); setAlt("");
    } catch (e) {
      setErr(e instanceof Error ? e.message : "Could not post");
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="composer" id="life-composer">
      <label className="composer-drop" onDragOver={(e) => e.preventDefault()} onDrop={(e) => { e.preventDefault(); void pick(e.dataTransfer.files?.[0]); }}>
        {img ? <img src={img.src} alt="Preview of the photo to post" /> : <span>Drop a photo, or tap to choose</span>}
        <input ref={file} type="file" accept="image/*" className="visually-hidden" onChange={(e) => void pick(e.target.files?.[0])} />
      </label>
      <textarea placeholder="Caption" value={caption} maxLength={240} onChange={(e) => setCaption(e.target.value)} aria-label="Caption" />
      <input type="text" placeholder="Describe the photo (alt text, for screen readers & Google)" value={alt} maxLength={140} onChange={(e) => setAlt(e.target.value)} aria-label="Alt text" />
      <div className="composer-row">
        {err ? <span className="composer-err" role="alert">{err}</span> : null}
        {img ? <button type="button" className="btn btn-ghost" onClick={() => { setImg(null); if (file.current) file.current.value = ""; }}>Remove photo</button> : null}
        <button type="button" className="btn btn-solid" onClick={() => void post()} disabled={busy}>{busy ? "Posting…" : "Post moment"}</button>
      </div>
    </div>
  );
}

export function LifeContent({ initialPosts }: { initialPosts: LifePost[]; initialCounts?: Record<string, Record<string, number>> }) {
  const [posts, setPosts] = useState(initialPosts);
  const [counts, setCounts] = useState<Counts>({});
  const [mine, setMine] = useState<Mine>({});
  const [isAdmin, setIsAdmin] = useState(false);
  const [composing, setComposing] = useState(false);

  useEffect(() => {
    let alive = true;
    fetch("/api/admin/status", { credentials: "same-origin" })
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => { if (alive && d?.admin) setIsAdmin(true); })
      .catch(() => {});
    return () => { alive = false; };
  }, []);

  const ids = posts.map((p) => p.id).join(",");
  useEffect(() => {
    let alive = true;
    void fetchReactions(ids ? ids.split(",") : []).then((d) => {
      if (alive && d) { setCounts(d.counts); setMine(d.mine); }
    });
    return () => { alive = false; };
  }, [ids]);

  const remove = async (id: string) => {
    if (!confirm("Delete this moment?")) return;
    const res = await fetch("/api/board", {
      method: "POST",
      credentials: "same-origin",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action: "delete", id }),
    });
    if (res.ok) setPosts((await res.json()).posts);
  };

  return (
    <>
      {isAdmin ? (
        <div style={{ marginTop: 20 }}>
          <button type="button" className="btn" onClick={() => setComposing((c) => !c)}>{composing ? "Close" : "New moment"}</button>
          {composing ? <Composer onPosted={(p) => { setPosts(p); setComposing(false); }} /> : null}
        </div>
      ) : null}

      {posts.length ? (
        <div className="wall">
          {posts.map((p, n) => (
            <article key={p.id} className="post" data-reveal>
              {p.src ? (
                // eslint-disable-next-line @next/next/no-img-element -- uploaded data-URIs can't go through next/image
                <img
                  className="post-img"
                  src={p.src}
                  alt={p.alt || p.caption}
                  width={p.width}
                  height={p.height}
                  loading={n < 2 ? "eager" : "lazy"}
                  decoding="async"
                />
              ) : null}
              <div className="post-body">
                <p className="post-cap">{p.caption}</p>
                <div style={{ display: "flex", alignItems: "center" }}>
                  <time className="post-date" dateTime={p.date}>{fmt(p.date)}</time>
                  {isAdmin ? <button type="button" className="post-del" onClick={() => void remove(p.id)}>Delete</button> : null}
                </div>
                <ReactionBar
                  target={p.id}
                  label={p.caption}
                  counts={counts[p.id] ?? {}}
                  mine={mine[p.id] ?? []}
                  onChange={(t, c, m) => { setCounts((x) => ({ ...x, [t]: c })); setMine((x) => ({ ...x, [t]: m })); }}
                />
              </div>
            </article>
          ))}
        </div>
      ) : (
        <p className="empty">No moments yet — Ahmad posts photos here himself. Check back soon.</p>
      )}
    </>
  );
}
