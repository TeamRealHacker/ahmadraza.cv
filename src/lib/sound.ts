/**
 * Tiny sound player. Files are fetched only on the first sound actually
 * played (never on page load), played quietly, and skipped when the visitor
 * muted sounds or prefers reduced motion. See SOUNDS.md for sources.
 */
export type SoundName = "bulb" | "projector" | "clack" | "folder" | "press" | "tick" | "rift";

const VOLUME: Record<SoundName, number> = {
  bulb: 0.45, projector: 0.22, clack: 0.3, folder: 0.4, press: 0.4, tick: 0.12, rift: 0.2,
};

export const SOUND_KEY = "ar_sound";
export const SOUND_EVENT = "ar:sound";

const cache = new Map<SoundName, HTMLAudioElement>();

export function soundOn(): boolean {
  if (typeof window === "undefined") return false;
  try {
    if (localStorage.getItem(SOUND_KEY) === "off") return false;
  } catch {}
  return !matchMedia("(prefers-reduced-motion: reduce)").matches;
}

export function setSound(on: boolean) {
  try { localStorage.setItem(SOUND_KEY, on ? "on" : "off"); } catch {}
  if (!on) cache.forEach((a) => a.pause());
  window.dispatchEvent(new CustomEvent(SOUND_EVENT, { detail: on }));
}

/** Fetch a sound ahead of its first use (e.g. on first hover), so it plays on time. */
export function warm(name: SoundName) {
  if (!soundOn() || cache.has(name)) return;
  try {
    const a = new Audio(`/sounds/${name}.mp3`);
    a.preload = "auto";
    cache.set(name, a);
  } catch {}
}

export function play(name: SoundName) {
  if (!soundOn()) return;
  try {
    let base = cache.get(name);
    if (!base) {
      base = new Audio(`/sounds/${name}.mp3`);
      base.preload = "auto";
      cache.set(name, base);
    }
    const a = name === "projector" ? base : (base.cloneNode(true) as HTMLAudioElement);
    a.volume = VOLUME[name];
    a.currentTime = 0;
    void a.play().catch(() => {});
  } catch {}
}
