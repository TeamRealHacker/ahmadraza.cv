/** Shared validation for canvas items (server + client safe: no imports). */
export const STICKY_COLORS = ["indigo", "violet", "periwinkle", "lavender", "mist", "ink"] as const;
export type StickyColor = (typeof STICKY_COLORS)[number];

export const NOTE_MAX = 4000;
export const STICKY_MAX = 1000;

export function cleanText(v: unknown, max: number): string {
  return String(v ?? "").replace(/\r\n?/g, "\n").replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f]/g, "").slice(0, max);
}

export function cleanColor(v: unknown): StickyColor {
  return (STICKY_COLORS as readonly string[]).includes(String(v)) ? (v as StickyColor) : "indigo";
}
