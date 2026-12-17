/* Shared by the dock theme item and the desk toys (lamp). */
export const reduced = () => typeof window !== "undefined" && matchMedia("(prefers-reduced-motion: reduce)").matches;
export const isDark = () => document.documentElement.classList.contains("dark");

/* ---------------------------------------------------------------- theme */
/**
 * Instant theme switch: flip one class on <html>; every colour is a CSS
 * variable, so React re-renders nothing. Transitions are frozen for exactly
 * one frame so nothing on the page cross-fades (that was the lag).
 */
export const THEME_EVENT = "ar:theme";
export function switchTheme() {
  const root = document.documentElement;
  const next = isDark() ? "light" : "dark";
  root.classList.add("no-tx");
  root.classList.toggle("dark", next === "dark");
  root.style.colorScheme = next;
  try { localStorage.setItem("theme", next); } catch {}
  requestAnimationFrame(() => requestAnimationFrame(() => {
    root.classList.remove("no-tx");
    window.dispatchEvent(new CustomEvent(THEME_EVENT, { detail: next }));
  }));
}
