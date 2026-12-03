"use client";

import { useRef, useState, type DragEvent, type FormEvent, type ReactNode } from "react";
import { GithubIcon, LinkedinIcon, YoutubeIcon } from "@/components/icons";
import { ArrowUpRight, AtIcon, GridIcon, LinkIcon, MailIcon, PenIcon, TrashIcon } from "@/components/ui-icons";
import { api, type WalletLink } from "./api";

const KINDS: { value: string; label: string }[] = [
  { value: "link", label: "Link" },
  { value: "project", label: "Project" },
  { value: "profile", label: "Profile" },
  { value: "github", label: "GitHub" },
  { value: "linkedin", label: "LinkedIn" },
  { value: "youtube", label: "YouTube" },
  { value: "mail", label: "Email" },
];

function KindIcon({ kind }: { kind: string }): ReactNode {
  switch (kind) {
    case "github": return <GithubIcon />;
    case "linkedin": return <LinkedinIcon />;
    case "youtube": return <YoutubeIcon />;
    case "mail": return <MailIcon />;
    case "project": return <GridIcon />;
    case "profile": return <AtIcon />;
    default: return <LinkIcon />;
  }
}

type Draft = { id?: string; label: string; href: string; sub: string; kind: string };
const EMPTY: Draft = { label: "", href: "", sub: "", kind: "link" };

/**
 * The public links wallet: one pass per profile / project. When the owner has
 * unlocked /space, "Edit" turns the passes into editable cards (add, edit,
 * remove, drag or arrow-key reorder), saved straight to D1.
 */
export function Wallet({ initial, canEdit, onLocked }: { initial: WalletLink[]; canEdit: boolean; onLocked: () => void }) {
  const [links, setLinks] = useState(initial);
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState<Draft | null>(null);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [note, setNote] = useState("");
  const dragId = useRef<string | null>(null);
  const firstField = useRef<HTMLInputElement>(null);

  const edit = canEdit && editing;

  const apply = (res: Awaited<ReturnType<typeof api<{ links: WalletLink[] }>>>, done: string) => {
    if (res.status === 401) { onLocked(); return false; }
    if (!res.ok) { setError(res.data.error ?? "Couldn't save that."); return false; }
    setLinks(res.data.links);
    setError("");
    setNote(done);
    window.setTimeout(() => setNote(""), 1600);
    return true;
  };

  const save = async (e: FormEvent) => {
    e.preventDefault();
    if (!draft) return;
    setBusy(true);
    const body = { label: draft.label, href: draft.href, sub: draft.sub, kind: draft.kind };
    const res = draft.id
      ? await api<{ links: WalletLink[] }>(`/links/${draft.id}`, { method: "PATCH", json: body })
      : await api<{ links: WalletLink[] }>("/links", { method: "POST", json: body });
    setBusy(false);
    if (apply(res, draft.id ? "Saved" : "Added")) setDraft(null);
  };

  const remove = async (l: WalletLink) => {
    if (!window.confirm(`Remove “${l.label}” from the wallet?`)) return;
    apply(await api<{ links: WalletLink[] }>(`/links/${l.id}`, { method: "DELETE" }), "Removed");
  };

  const persistOrder = async (list: WalletLink[]) => {
    apply(await api<{ links: WalletLink[] }>("/links", { method: "PUT", json: { ids: list.map((l) => l.id) } }), "Order saved");
  };

  const move = (id: string, by: number) => {
    const i = links.findIndex((l) => l.id === id);
    const j = i + by;
    if (i < 0 || j < 0 || j >= links.length) return;
    const next = links.slice();
    [next[i], next[j]] = [next[j], next[i]];
    setLinks(next);
    void persistOrder(next);
    requestAnimationFrame(() => document.querySelector<HTMLElement>(`[data-wl="${id}"] [data-move="${by < 0 ? "up" : "down"}"]`)?.focus());
  };

  const onDragOver = (e: DragEvent, overId: string) => {
    const from = dragId.current;
    if (!from || from === overId) return;
    e.preventDefault();
    const list = links.slice();
    const i = list.findIndex((l) => l.id === from);
    const j = list.findIndex((l) => l.id === overId);
    if (i < 0 || j < 0) return;
    const [m] = list.splice(i, 1);
    list.splice(j, 0, m);
    setLinks(list);
  };

  const open = (d: Draft) => {
    setDraft(d);
    setError("");
    requestAnimationFrame(() => firstField.current?.focus());
  };

  return (
    <section className="sp-sec" aria-labelledby="sp-wallet-t">
      <div className="sp-sec-head">
        <h2 id="sp-wallet-t">Wallet</h2>
        <p className="sp-sec-sub">Every profile and project of mine, one tap away.</p>
        {canEdit ? (
          <div className="sp-sec-actions">
            <span className="sp-saved" aria-live="polite">{note}</span>
            {edit ? <button type="button" className="sp-btn" onClick={() => open(EMPTY)}>Add link</button> : null}
            <button type="button" className="sp-btn sp-btn-quiet" aria-pressed={edit} onClick={() => { setEditing(!edit); setDraft(null); }}>
              {edit ? "Done" : "Edit"}
            </button>
          </div>
        ) : null}
      </div>

      {edit && draft ? (
        <form className="sp-form" onSubmit={save} aria-label={draft.id ? "Edit link" : "Add link"}>
          <label><span>Name</span><input ref={firstField} required maxLength={60} value={draft.label} onChange={(e) => setDraft({ ...draft, label: e.target.value })} placeholder="GitHub" /></label>
          <label><span>Address</span><input required maxLength={500} value={draft.href} onChange={(e) => setDraft({ ...draft, href: e.target.value })} placeholder="https://… or name@email.com" inputMode="url" /></label>
          <label><span>Line under it <em>(optional)</em></span><input maxLength={90} value={draft.sub} onChange={(e) => setDraft({ ...draft, sub: e.target.value })} placeholder="github.com/MrRealORG" /></label>
          <label><span>Type</span>
            <select value={draft.kind} onChange={(e) => setDraft({ ...draft, kind: e.target.value })}>
              {KINDS.map((k) => <option key={k.value} value={k.value}>{k.label}</option>)}
            </select>
          </label>
          {error ? <p className="sp-err" role="alert">{error}</p> : null}
          <div className="sp-form-actions">
            <button type="button" className="sp-btn sp-btn-quiet" onClick={() => setDraft(null)}>Cancel</button>
            <button type="submit" className="sp-btn sp-btn-solid" disabled={busy}>{busy ? "Saving…" : draft.id ? "Save" : "Add"}</button>
          </div>
        </form>
      ) : error && edit ? <p className="sp-err" role="alert">{error}</p> : null}

      <ul className={`sp-wallet${edit ? " is-editing" : ""}`}>
        {links.map((l, i) => (
          <li
            key={l.id}
            data-wl={l.id}
            className="sp-pass-li"
            style={{ ["--i" as string]: i }}
            draggable={edit}
            onDragStart={(e) => { dragId.current = l.id; e.dataTransfer.effectAllowed = "move"; }}
            onDragOver={(e) => onDragOver(e, l.id)}
            onDragEnd={() => { if (dragId.current) void persistOrder(links); dragId.current = null; }}
          >
            {edit ? (
              <div className="sp-pass" data-kind={l.kind}>
                <span className="sp-pass-ico" aria-hidden="true"><KindIcon kind={l.kind} /></span>
                <span className="sp-pass-txt"><span className="sp-pass-t">{l.label}</span><span className="sp-pass-s">{l.sub}</span></span>
                <span className="sp-pass-tools">
                  <button type="button" data-move="up" aria-label={`Move ${l.label} up`} disabled={i === 0} onClick={() => move(l.id, -1)}>↑</button>
                  <button type="button" data-move="down" aria-label={`Move ${l.label} down`} disabled={i === links.length - 1} onClick={() => move(l.id, 1)}>↓</button>
                  <button type="button" aria-label={`Edit ${l.label}`} onClick={() => open({ id: l.id, label: l.label, href: l.href, sub: l.sub, kind: l.kind })}><PenIcon /></button>
                  <button type="button" aria-label={`Remove ${l.label}`} onClick={() => void remove(l)}><TrashIcon /></button>
                </span>
              </div>
            ) : (
              <a className="sp-pass" data-kind={l.kind} href={l.href} target={l.href.startsWith("mailto:") ? undefined : "_blank"} rel="me noopener noreferrer">
                <span className="sp-pass-ico" aria-hidden="true"><KindIcon kind={l.kind} /></span>
                <span className="sp-pass-txt"><span className="sp-pass-t">{l.label}</span><span className="sp-pass-s">{l.sub}</span></span>
                <ArrowUpRight className="sp-pass-go" aria-hidden="true" />
              </a>
            )}
          </li>
        ))}
        {!links.length ? <li className="sp-empty">The wallet is empty.</li> : null}
      </ul>
    </section>
  );
}
