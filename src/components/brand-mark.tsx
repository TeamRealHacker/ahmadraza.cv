/** The crown mark — same shape as the favicon Google already shows. */
export function BrandMark({ className = "brand-mark" }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 64 64" aria-hidden="true" focusable="false">
      <rect width="64" height="64" rx="14" fill="currentColor" />
      <path d="M14 45 12 22l10.4 9.2L32 16l9.6 15.2L52 22l-2 23H14Z" fill="var(--bg)" />
      <rect x="14" y="47.5" width="36" height="4" rx="2" fill="var(--accent)" />
    </svg>
  );
}

export const NAV = [
  { label: "Work", href: "/work" },
  { label: "About", href: "/about" },
  { label: "Experience", href: "/experience" },
  { label: "Life", href: "/life" },
  { label: "Contact", href: "/contact" },
] as const;
