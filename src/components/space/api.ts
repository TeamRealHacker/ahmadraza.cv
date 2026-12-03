/** Tiny same-origin JSON client for /api/space/*. Browser only. */
export type ApiResult<T> = { ok: boolean; status: number; data: T & { error?: string } };

export async function api<T = Record<string, unknown>>(path: string, init: RequestInit & { json?: unknown } = {}): Promise<ApiResult<T>> {
  const { json, headers: given, ...rest } = init;
  const setup = typeof window !== "undefined" ? window.sessionStorage.getItem("ar_space_setup") : null;
  const headers: Record<string, string> = { ...((given as Record<string, string>) ?? {}), ...(setup ? { "x-space-setup": setup } : {}) };
  try {
    const res = await fetch(`/api/space${path}`, {
      credentials: "same-origin",
      cache: "no-store",
      ...rest,
      headers: json !== undefined ? { "Content-Type": "application/json", ...headers } : headers,
      body: json !== undefined ? JSON.stringify(json) : rest.body,
    });
    let data = {} as T & { error?: string };
    try { data = (await res.json()) as T & { error?: string }; } catch {}
    return { ok: res.ok, status: res.status, data };
  } catch {
    return { ok: false, status: 0, data: { error: "You're offline." } as T & { error?: string } };
  }
}

export type SpaceStatus = { ready: boolean; configured: boolean; unlocked: boolean; admin: boolean; images: boolean };
export type WalletLink = { id: string; label: string; sub: string; href: string; kind: string; position: number };
