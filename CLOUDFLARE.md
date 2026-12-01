# Deploying to Cloudflare with D1

## Live setup (2026-11-25)

- Worker `ahmadraza-portfolio` (OpenNext), custom domains `ahmadraza.cv` + `www.ahmadraza.cv`.
- Bindings: `DB` → D1 `ahmadraza-portfolio` (862e4844-4b06-4416-9d1f-adfd1a7bd5dd), `NEXT_INC_CACHE_KV`
  → KV `ahmadraza-portfolio-next-cache` (ISR/fetch cache), `WORKER_SELF_REFERENCE`, `ASSETS`.
- `www` → apex: zone Single Redirect rule (301, path + query kept). Always Use HTTPS is on.
- Canonical origin is `https://ahmadraza.cv` (`src/data/site.ts`).
- Static asset cache headers: `public/_headers`. OG cards: `node scripts/make-og.cjs <projects.json>`
  (needs puppeteer-core + Chrome; writes `public/og/*.jpg`).
- IndexNow key: `public/bf546839b023447d43d9b6dc8072089d.txt`.
- Secret still to set by the owner: `npx wrangler secret put RESEND_API_KEY` (or Dashboard →
  Workers → ahmadraza-portfolio → Settings → Variables and Secrets). Until then /api/contact returns 503.

## /space, visitor counter and analytics (2026-12-02)

- **R2:** private bucket `ahmadraza-space` bound as `SPACE_BUCKET` (no public URL / r2.dev).
  Canvas images and link-preview images live there under random keys (`img/…`, `pv/…`)
  and are only served through `GET /api/space/file?key=…`, which checks the /space session.
- **New D1 tables** (created lazily, also in `db/schema.sql`): `visits`, `meta`, `space_auth`,
  `space_sessions`, `space_attempts`, `space_items`, `space_links`.
  `meta` holds server-generated random secrets (visit salt, attempt salt and the admin
  session signing key, so an /admin session now works across Worker isolates).
- **Visitor counter:** `POST /api/visitors` counts each real visitor once per UTC day with a
  salted SHA-256 of IP + user agent + day (`visits` table, pruned to today/yesterday).
  Bots (UA list, non-same-origin, prefetch) are not counted. No cookie, no consent needed.
  Baseline was set with `UPDATE counters SET value = 399 WHERE name = 'visitors'` so the
  next visitor is #400.
- **/space** (unlisted, `noindex`, not in nav/sitemap/footer). Easter eggs: type `space`
  anywhere outside a text field, or tap the dock face five times quickly.
  - Public: links wallet (D1 `space_links`, seeded once from `site.socials` + live projects).
  - Private canvas: PIN (4–8 digits) + password, PBKDF2-SHA256 (100k iterations, random
    salts) in `space_auth`. First run / reset only while signed in to `/admin`.
    Unlock is rate-limited in D1 (5 wrong tries per IP, 25 overall, per 15 min). Session =
    random 256-bit token in an `HttpOnly; Secure; SameSite=Strict` cookie `ar_space`
    (12 h), only its SHA-256 stored in `space_sessions`. Changing the PIN logs every device out.
  - APIs: `/api/space/{status,setup,unlock,lock,items,items/[id],upload,import,file,links,links/[id]}`.
    Everything except `status` and `GET links` returns 401 without the session.
- **Google Analytics 4** `G-XGSKZQ95WE` with Consent Mode v2: `src/lib/analytics.ts`
  (inline consent defaults, all denied, then `config`) + `src/components/analytics.tsx`
  (gtag.js via `next/script`). The cookie banner's Accept grants `analytics_storage` only.
  Client-side route changes are sent by GA4 enhanced measurement (*Page changes based on
  browser history events*, on for this stream — keep it on). Sending them manually too
  doubled every navigation, so the code doesn't.
- Rollback target before this release: Worker version `69d2b495-737d-4fd2-be9c-0eea5b729b46`
  (`npx wrangler rollback 69d2b495-737d-4fd2-be9c-0eea5b729b46`).

The site still runs completely standalone (`npm install && npm run build && npm start`)
with zero configuration. When you deploy to Cloudflare, the same code switches
automatically to a real **Cloudflare D1 (SQLite) database**.

## What is wired up

| File | Purpose |
| --- | --- |
| `db/schema.sql` | D1 tables: `projects`, `documents`, `counters` |
| `wrangler.jsonc` | Worker config, `ASSETS`, `vars.AR_D1_BINDING`, `d1_databases` → `DB` |
| `open-next.config.ts` | OpenNext Cloudflare adapter (Next 16 → Worker) |
| `src/lib/storage.ts` | Storage adapter: D1 binding → D1 REST API → local JSON fallback |
| `.env.example` | Optional REST credentials for non-Worker hosts |
| `scripts/verify-d1.mjs` | Offline test of the schema and every SQL query (Miniflare) |

**What moves to D1:** published projects (admin → Projects), the `/life` wall
and its reactions, and the shared visitor counter. Everything else is static.

`/api/health` reports `"cloudflare-d1"` or `"local-json"`, and the admin
Overview shows which backend is live.

## 1 — Create the database

```bash
npm install
npm run db:create          # wrangler d1 create ahmadraza-portfolio
```

Copy the printed `database_id` into `wrangler.jsonc` → `d1_databases[0].database_id`.
Then apply the schema:

```bash
npm run db:migrate         # remote
npm run db:migrate:local   # local emulator
```

The app also runs `CREATE TABLE IF NOT EXISTS` lazily on its first D1 request,
so a fresh deployment self-initialises. The CLI migration is still recommended.

## 2 — Build & deploy

```bash
npm run cf:build           # opennextjs-cloudflare build
npm run cf:deploy          # opennextjs-cloudflare deploy
```

`cf:dev` runs the whole app locally against Cloudflare's runtime; `cf:preview`
serves the built Worker locally. `npm run db:verify` checks the SQL offline and
needs no account or network.

## 3 — Alternative: D1 from any host (REST API)

If you are not deploying the Worker (Vercel, a VPS, or plain `npm start`), set:

```bash
CF_ACCOUNT_ID=...          # Cloudflare account id
CF_D1_DATABASE_ID=...      # the id from step 1
CF_API_TOKEN=...           # token with the "D1:Edit" permission
```

With those three present, `src/lib/storage.ts` talks to D1 via
`POST /client/v4/accounts/:id/d1/database/:db/query`. Never expose the token to
the browser — it is only read by server-side API routes.

## 4 — Local / offline

If no binding and no REST credentials are configured, the original
`data/*.json` files are used. Nothing breaks, and the admin console still works.
Delete `data/projects.json` (or press **Reset to seed**) to return to the seven
built-in projects.

## Notes

- The `/api/admin` token is an **easter egg**, not authentication. On a public
  Cloudflare deployment, protect `/api/board`, `/api/reactions` and `/api/admin`
  with real credentials or Cloudflare Access before letting strangers post.
- The visitor counter uses a single atomic `INSERT … ON CONFLICT DO UPDATE …
  RETURNING value` statement, so concurrent visits cannot lose increments.
- `data/board.json`, `data/visitors.json` and `data/projects.json` are gitignored;
  only `data/README.md` ships with the source.

## Verified locally

The Worker was run against a **local D1 database** with `wrangler dev --local`
(using the `env.DB` binding from `wrangler.jsonc`). Results:

```
GET  /api/health          {"database":"cloudflare-d1","d1":true}
GET  /api/admin           storage: cloudflare-d1, 7 projects
POST /api/admin           project-add → /work shows it, sitemap includes it,
                          /work/d1-worker returns 200  (no rebuild)
POST /api/visitors  ×2    22 → 23 (atomic SQL increment)
POST /api/board           Life post persisted in D1
POST /api/admin           project-reset → 7 projects
```

`npm run cf:build` produces `.open-next/worker.js`, and
`wrangler deploy --dry-run` recognises `env.DB`, `env.ASSETS` and
`env.AR_D1_BINDING`. `npm run db:verify` checks the schema and all queries
offline through Miniflare's real SQLite D1 emulator.

> `compatibility_date` is set to `2025-04-01` so the pinned Wrangler 4.86 can
> run the Worker locally. You can bump it after upgrading Wrangler; a date in
> the future is rejected by the local runtime.

## Contact form → email

`/contact` has a form (name, email, message, hidden honeypot) that posts to
`POST /api/contact`. The route validates lengths and email format, drops
honeypot hits, rate-limits 3 messages / 10 min per IP (in memory, per
instance), and sends a branded HTML + text email through the Resend REST API
(plain `fetch`, no SDK) with `reply_to` set to the visitor.

| Env var | Required | Default |
| --- | --- | --- |
| `RESEND_API_KEY` | yes (else 503 "email isn't configured yet") | — |
| `CONTACT_TO` | no | `ahmadrazapoor00@gmail.com` |
| `CONTACT_FROM` | no | `Ahmad Raza <hello@ahmadraza.cv>` (domain verified in Resend) |

`ahmadraza.cv` is verified in Resend, so mail goes out from
`hello@ahmadraza.cv` and the visitor also gets a short branded auto-reply
(reply_to → `CONTACT_TO`). Pointing `CONTACT_FROM` at `onboarding@resend.dev`
turns the auto-reply off (that sender can only reach the account owner).

- **Vercel:** Project → Settings → Environment Variables (Production + Preview).
- **Cloudflare / OpenNext:** `npx wrangler secret put RESEND_API_KEY` (and
  optionally `CONTACT_TO`, `CONTACT_FROM`); OpenNext exposes them on `process.env`.
- **Local:** put them in `.env.local`.
