"use client";

import type { ReactNode } from "react";
import { CookieConsent } from "./cookie-consent";
import { VaultSignal } from "./vault-signal";

/** Only what every page needs: the admin page-view journal and the consent banner. */
export function Providers({ children }: { children: ReactNode }) {
  return (
    <>
      <VaultSignal />
      {children}
      <CookieConsent />
    </>
  );
}
