"use client";

import dynamic from "next/dynamic";
import { useCallback, useEffect, useState } from "react";
import { api, type SpaceStatus, type WalletLink } from "./api";
import { Starfield } from "./starfield";
import { Wallet } from "./wallet";
import { LockScreen, SetupScreen } from "./lock";

/* the board is only downloaded once he has unlocked */
const SpaceCanvas = dynamic(() => import("./canvas").then((m) => m.SpaceCanvas), {
  ssr: false,
  loading: () => <div className="sp-canvas-loading"><span className="sp-spin" /></div>,
});

export function SpaceView({ links }: { links: WalletLink[] }) {
  const [status, setStatus] = useState<SpaceStatus | null>(null);
  const [resetting, setResetting] = useState(false);

  const refresh = useCallback(async () => {
    /* one-time setup link: /space?setup=… → keep it for this tab only, strip it from the URL */
    const q = new URLSearchParams(window.location.search).get("setup");
    if (q) {
      window.sessionStorage.setItem("ar_space_setup", q);
      window.history.replaceState(null, "", window.location.pathname);
    }
    const res = await api<SpaceStatus>("/status");
    setStatus(res.ok ? res.data : { ready: false, configured: false, unlocked: false, admin: false, images: false });
  }, []);
  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- fetch the lock state once on mount
    void refresh();
  }, [refresh]);

  const locked = useCallback(() => {
    setStatus((s) => (s ? { ...s, unlocked: false } : s));
    setResetting(false);
  }, []);

  const unlocked = Boolean(status?.unlocked);

  let canvas: React.ReactNode;
  if (!status) canvas = <div className="sp-canvas-loading" aria-busy="true"><span className="sp-spin" /><span className="visually-hidden">Loading</span></div>;
  else if (!status.ready) canvas = <p className="sp-quiet">The canvas needs its database, which isn&apos;t connected here.</p>;
  else if (!status.configured) {
    canvas = status.admin
      ? <SetupScreen onDone={() => void refresh()} />
      : <div className="sp-lock"><h3 className="sp-lock-t">Private</h3><p className="sp-lock-sub">Nothing to see here yet.</p></div>;
  } else if (resetting && status.admin) canvas = <SetupScreen reset onDone={() => { setResetting(false); void refresh(); }} onCancel={() => setResetting(false)} />;
  else if (unlocked) canvas = <SpaceCanvas onLocked={locked} imagesEnabled={status.images} />;
  else canvas = <LockScreen onUnlocked={() => void refresh()} />;

  return (
    <main id="main" className="space">
      <Starfield />
      <header className="sp-head">
        <p className="sp-eyebrow"><span aria-hidden="true">✦</span> /space</p>
        <h1 className="sp-title">Space</h1>
        <p className="sp-intro">You found the quiet corner. Every link of mine lives here — and a little canvas that only I can open.</p>
      </header>

      <Wallet initial={links} canEdit={unlocked} onLocked={locked} />

      <section className="sp-sec sp-sec-canvas" aria-labelledby="sp-canvas-t">
        <div className="sp-sec-head">
          <h2 id="sp-canvas-t">Canvas</h2>
          <p className="sp-sec-sub">{unlocked ? "Everything saves on its own and syncs to every device." : "Images, notes and links. Private."}</p>
          {unlocked && status?.admin && !resetting ? (
            <div className="sp-sec-actions"><button type="button" className="sp-btn sp-btn-quiet" onClick={() => setResetting(true)}>Change PIN</button></div>
          ) : null}
        </div>
        {canvas}
      </section>
    </main>
  );
}
