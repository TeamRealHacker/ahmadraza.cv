"use client";

import { useState } from "react";

export function CopyEmail({ email }: { email: string }) {
  const [copied, setCopied] = useState(false);
  return (
    <button
      type="button"
      className="btn"
      onClick={async () => {
        try {
          await navigator.clipboard.writeText(email);
          setCopied(true);
          window.setTimeout(() => setCopied(false), 1800);
        } catch {
          window.location.href = `mailto:${email}`;
        }
      }}
      style={{ border: 0, cursor: "var(--cur-pointer, pointer)", font: "inherit" }}
      aria-live="polite"
    >
      {copied ? "Copied ✓" : "Copy email address"}
    </button>
  );
}
