# CLAUDE.md

This file provides guidance to agents when working with code in this repository.

**Design system:** before generating any UI, read `apps/web/public/design-system.txt` (machine-readable token + component contract). Token SoT = `apps/web/src/app/globals.css`; philosophy = `.impeccable.md`.

## Project overview

Mythos Atlas is an interactive mythology encyclopedia. Live site: https://mythosatlas.com

It's a **pnpm + Turborepo monorepo** with one app:

- **`apps/web`** - Next.js 16 (App Router) + React 19 frontend. Pages read static JSON data files from `src/data/` directly; there is no database and no public data API.

The former optional Rust/PostgreSQL backend (`apps/api`) was retired; see ARCHITECTURE.md for where it lives in history.

## Stack

- Next.js 16.4.5, React 19.2.8, TypeScript 6.0.3 (web app)
- pnpm 10.34.9 (`packageManager` field enforced), Turborepo
- Node v22.22.2 (see `.nvmrc`)
- ESLint is the primary linter and Prettier the formatter (Husky + lint-staged). Biome (`biome.json`) runs as a complementary lint pass only: its formatter, import sorting and a11y group are off (Prettier and eslint-plugin-jsx-a11y own those). knip (`knip.json`) checks for unused files, dependencies and exports. CI runs all three.

## Commands

Run from the monorepo root unless noted.

```bash
pnpm install
cp apps/web/.env.example apps/web/.env.local  # add ANTHROPIC_API_KEY / Upstash for Oracle

pnpm dev                              # starts all apps via Turborepo (web on :3000)
pnpm --filter web dev                 # start only the web app

pnpm build                            # build all apps
pnpm --filter web build               # build only web (uses the configured --webpack plugin pipeline)

pnpm lint                             # ESLint for the web app
pnpm --filter web exec tsc --noEmit   # TypeScript type check (web)

pnpm --filter web test                # Vitest unit tests, run once
pnpm --filter web test:watch
pnpm --filter web test:coverage       # gate over src/lib/** (see below)
pnpm --filter web exec vitest run src/__tests__/lib/search.test.ts   # single file

pnpm --filter web e2e                 # Playwright, headless Chromium (builds and starts production server on :3000)
pnpm --filter web e2e:ui

pnpm --filter web analyze             # webpack bundle analyzer (sets ANALYZE=true)

pnpm biome:check                      # complementary lint pass (CI)
pnpm biome:fix
pnpm knip                             # unused files/deps/exports (CI)
```

## Layout

- `apps/web/src/app/` - Next.js App Router pages, including route handlers under `api/` (`oracle`, `analytics`, `count`, `csp-report`, `quiz`, `newsletter`, `cron`, and the prerendered `catalog/*` and `daily-myth` JSON)
- `apps/web/src/data/` - static JSON content: `pantheons.json`, `deities.json`, `stories.json`, `creatures.json`, `artifacts.json`, `locations.json`, `relationships.json`, plus game/progress data (`achievements.ts`, `daily-challenges.json`, `collections.json`, `journeys.json`, etc.)
- `apps/web/src/types/Entity.ts` - entity types (`Deity`, `Creature`, `Artifact`, `Story`, `Pantheon`, etc.) - the Zod catalog schemas in `src/lib/schemas.ts` (validated in tests) must stay consistent with these interfaces
- `apps/web/src/components/ui/` - shadcn/ui components (new-york style), configured via `apps/web/components.json`
- `apps/web/messages/` - next-intl translation messages (en, es, fr, de)
- `apps/web/e2e/` - Playwright specs
- `apps/web/src/__tests__/` - Vitest unit tests, mirroring `src/` structure
- `docs/` - project documentation

## Conventions

- **Path alias**: `@/*` maps to `apps/web/src/*` (tsconfig.json, vitest.config.mjs)
- **Provider stack** (`src/app/layout.tsx`): `NextIntlClientProvider > ThemeProvider > BookmarksProvider > ProgressProvider > ReviewProvider > AchievementNotificationProvider`, then `Footer` (renders `FooterTools`, which gates the Oracle chat button on `NEXT_PUBLIC_ORACLE_ENABLED === "true"`) and `GlobalClientAddons` (command palette search, PWA/analytics hooks, optional install prompt). Progress (including the "Your Stats" figures on `/progress`), bookmarks, and achievements persist to localStorage via their providers; there is no cross-user leaderboard.
- **Commits**: Conventional Commits (`feat:`, `fix:`, `docs:`, `refactor:`, `test:`, `chore:`)
- **Branches**: `feature/*`, `fix/*`, `docs/*`
- **Pre-commit**: Husky runs lint-staged (ESLint --fix + Prettier on staged `.ts`/`.tsx` files)
- **Unused vars**: ESLint allows unused vars prefixed with `_`
- **Build**: production builds use `next build --webpack` for the configured plugin pipeline; service-worker generation is disabled
- Key libraries: ReactFlow + D3 + React Three Fiber (visualizations), Leaflet (maps), scored local search in `src/lib/search.ts`, cmdk (⌘K command palette), Framer Motion (all animation; GSAP was removed), offline-status indicator and optional install UI (service-worker generation is disabled)

## Testing

- Unit: Vitest + `@testing-library/react`, jsdom environment. Tests in `apps/web/src/__tests__/`.
- Coverage gate (`apps/web/vitest.config.mjs`): measures every file under `src/lib/**` (oracle, analytics, search, http, etc.) plus `use-debounce` and `progress-provider`. Aggregate thresholds are lines 64 / statements 62 / functions 68 / branches 52 (a little under measured values); the core learning modules (spaced-repetition, mastery, search, relationship-quiz, utils, use-debounce, progress-provider) keep 80/80/80/70, and `src/lib/analytics/**` needs 90 lines. Components and routes are not in the gate; Playwright covers them.
- E2E: Playwright, specs in `apps/web/e2e/`. Config pre-sets `mythos-cookie-consent` in localStorage to bypass the consent banner.
- CI (`.github/workflows/test.yml`, push/PR to main): ESLint + typecheck + Biome + knip → unit tests with coverage (uploaded to Codecov) → production build, first-load JS bundle budget (`pnpm --filter web bundle:budget`, see `docs/ops/bundle-budget.md`), then E2E with Playwright (Chromium only).

## Env vars

From `apps/web/.env.example`:

- `ANTHROPIC_API_KEY` / `GROQ_API_KEY` - server-side credentials for the configured Oracle provider; the generated story practice quiz (`/api/quiz/generate-from-story`) resolves its provider and model the same way (via `src/lib/oracle/provider.ts`), so either key alone enables it
- `ORACLE_PROVIDER` - optional `anthropic` or `groq`; default precedence is Anthropic when keyed, then Groq. A pinned provider never falls back to the other (missing key or construction failure = Oracle unavailable, logged)
- `GROQ_ORACLE_MODEL` - optional Groq model override; see `src/lib/oracle/provider.ts` for defaults
- `ANTHROPIC_ORACLE_MODEL` - optional override for the Oracle model
- `OPENAI_EMBEDDINGS_API_KEY` / `OPENAI_API_KEY` - optional, semantic Oracle grounding; inert until `src/data/oracle-embeddings.json` is generated with `pnpm --filter web generate:embeddings`
- `UPSTASH_REDIS_REST_URL`, `UPSTASH_REDIS_REST_TOKEN` - required in production for both Anthropic and Groq: shared per-IP limits and the global daily request/token caps fail closed without them. Only development can fall back to in-memory limits. Oracle requests with no determinable client IP are not pooled into one shared key: they use a stricter separate bucket (3/hr) keyed by a User-Agent + Accept-Language hash (`src/lib/oracle/client-identity.ts`)
- `ORACLE_KILL_SWITCH` - optional, disables Oracle and generated story quizzes; apply environment changes through the deployment configuration
- `ORACLE_DAILY_REQUEST_CAP` - optional global daily request cap (default 500, requires Upstash)
- `ORACLE_DAILY_TOKEN_CAP` - optional global daily Oracle token budget (default 2,000,000 estimated input+output tokens, reserved per request and settled to actual usage; requires Upstash, fails closed in production like the request cap)
- `NEXT_PUBLIC_ORACLE_ENABLED` - shows the footer Oracle control, the header/mega-menu `/oracle` links and the story-page practice quiz (also hidden by `NEXT_PUBLIC_STORY_QUIZ_UI=false`); the server also requires a configured provider. When the flag is off or no provider is configured, `/oracle` is `noindex` and left out of the sitemap
- `NEXT_PUBLIC_PWA_INSTALL_PROMPT` - optional install prompt, off by default
- `NEXT_PUBLIC_POSTHOG_KEY` / `POSTHOG_KEY` - product analytics. Without a key the app runs normally, `trackEvent` has no sink, and `/api/analytics/*` answers 501 instead of acknowledging events it cannot store
- `NEXT_PUBLIC_POSTHOG_HOST`, `NEXT_PUBLIC_POSTHOG_ASSET_HOST`, `NEXT_PUBLIC_POSTHOG_UI_HOST`, `POSTHOG_HOST` - PostHog hosts; browser traffic is proxied through the `/ingest` rewrite in `next.config.ts`
- `NEXT_PUBLIC_GOOGLE_SITE_VERIFICATION` - Search Console ownership token from the "HTML tag" method; public by design, and without it no verification tag is emitted
- `NEXT_PUBLIC_SENTRY_DSN`, `SENTRY_ORG`, `SENTRY_PROJECT`, `SENTRY_AUTH_TOKEN` - error tracking
- `SENTRY_TRACES_SAMPLE_RATE` / `NEXT_PUBLIC_SENTRY_TRACES_SAMPLE_RATE` - trace sample rate (default 0.15); set both to keep server/client sampling in sync
- `NEXT_PUBLIC_SENTRY_REPLAY_ENABLED` - session replay, off by default
- `RESEND_API_KEY` - secret; lets `/api/newsletter` add weekly-digest sign-ups to Resend. Without it (or without `NEWSLETTER_FROM`) the route answers 501 and the footer/daily-myth forms show "sign-ups open soon". Sign-ups use the `newsletter` Upstash bucket (5/hr per client, fails closed in production like the Oracle)
- `NEWSLETTER_CONFIRM_SECRET` - optional secret that signs and verifies sign-up confirmation links (`getNewsletterConfirmSecret` in `src/lib/newsletter.ts`). Unset, links are signed with `RESEND_API_KEY` (so links already sent stay valid) and rotating that key voids pending links. Set it before rotating the Resend key. One secret is used, never both
- `RESEND_WEBHOOK_SECRET` - secret; signing secret of the Resend webhook for `contact.updated`, `email.bounced` and `email.complained` pointed at `/api/newsletter/webhook`. It is how unsubscribes, hard bounces and spam complaints are recorded, so while it is unset `/api/newsletter/confirm` answers 503 (and logs why) and the webhook answers 500. Set it before sign-up confirmation can work
- `NEWSLETTER_FROM` - sender address for the sign-up confirmation email (`src/lib/newsletter.ts`). Required with `RESEND_API_KEY`; without it sign-ups answer 501 and the forms show "sign-ups open soon"
- `CRON_SECRET` - secret; the `/api/cron/weekly-digest`, `/api/cron/newsletter-consent-repair` and `/api/cron/daily-counts` routes require `Authorization: Bearer $CRON_SECRET` and answer 501 while it is unset
- `NEWSLETTER_DIGEST_SEND` - optional; the weekly digest cron creates a Resend draft and sends it only when this is `"true"`
- `RESEND_SEGMENT_ID` - optional, non-secret Resend segment for the digest (defaults to `ef4d9db5-a6ff-4f30-adf3-be3576e3fe42`)
- `NEXT_PUBLIC_STRIPE_PATRON_LINK` - optional Stripe payment link for the recurring "patron" tier on `/support`; hidden when unset
- `NEXT_PUBLIC_BOOKSHOP_AFFILIATE_ID` - optional numeric Bookshop.org affiliate id; adds a "Read the book" list with a commission disclosure to the guides listed in `src/lib/bookshop.ts`. Hidden when unset or not a plain number

## Gotchas

- The `src/lib/schemas.ts` Zod contracts and `src/types/Entity.ts` interfaces must be kept in sync. They already differ in a few keys; `src/__tests__/types/entity-schema-sync.test.ts` lists them and fails `tsc` on any new one-sided key.
- `react-hooks/set-state-in-effect` is an ESLint error. Do not read `localStorage` or browser APIs in an effect to seed state; use `useLocalStorageState` (`src/hooks/use-local-storage-state.ts`) or `useSyncExternalStore`.
- For a tradition count in copy, use `getTraditionCount()`, not `pantheons.length`: the African overview record is a collection, not a tradition.
- Analytics events are a closed set in `src/lib/analytics/events.ts`, validated at runtime on both client and server. Add the name there first or the event is dropped. See `docs/analytics.md`.
- Use the configured `pnpm --filter web build` webpack pipeline; next-pwa is not active.
- The anonymous daily count (`/api/count`, `src/lib/server/daily-count-store.ts`) runs without cookie consent because it stores only per-day totals. It must stay that way: no address, User-Agent, path or identifier may be read or stored there, and its counter list is closed. `/privacy` promises this. See `docs/analytics.md`.
- Vercel Analytics/Speed Insights load only after cookie consent (and never when Global Privacy Control is on); `NEXT_PUBLIC_VERCEL_ANALYTICS_ID` is unused by current code.
