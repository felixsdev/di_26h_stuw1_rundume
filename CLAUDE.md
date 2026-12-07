# Rundume

Mobile-first meetup app (Nuxt 4, Supabase, Tailwind 4) in German (Switzerland) and English. Runs on Cloudflare Workers: [DEPLOYMENT.md](docs/DEPLOYMENT.md). Search engines: [SEO.md](docs/SEO.md).

## Gotchas

- Data: RLS is on with no policies, so only the server's secret-key client (`server/utils/supabase.ts`) can read tables. Every table read and write goes through `server/api/`, and each route checks auth itself: routes that need a login call `requireUser` (reads the login cookie) or a `require*` helper built on it; public read routes (activity page, map, categories) use `currentUser` and filter with `canSeeActivity`; a route may also forward to one that does (`event.$fetch`, as in `activities/[slug]/calendar.get.ts`). Indexes, triggers and functions live only in the Supabase project (no local Supabase, no migrations); `supabase/schema.sql` is a snapshot of it. After a schema change: `npx supabase gen types typescript --remote > shared/types/database.types.ts`, and refresh the snapshot with `npx supabase db dump --remote --schema public,private -f supabase/schema.sql` (needs Docker).
- Notifications: the rules live twice, in `server/utils/notifications.ts` (the list) and the SQL function `notification_count` (the bell's badge, Supabase project). Changing which notifications exist, their limits or what counts as unread means changing both, else the badge and the list disagree.
- Browser: `useSupabaseClient()` only for `.auth.*` (`app/composables/useAuth.ts`) and receive-only Realtime (`app/composables/useChat.ts`). Pages call composables, never the API or Supabase directly. The one other caller is `app/plugins/prefetch.client.ts`, which preloads with the useFetch keys and URLs in `app/utils/dataKeys.ts` (the composables use the same).
- Auth: the Supabase module's redirect is off. Protected pages need `definePageMeta({ middleware: "auth" })`.
- Photos: Cloudflare R2, only through `server/utils/photo.ts`. The browser uploads two sizes (`app/utils/resizePhoto.ts`): the photo and a 320 px thumbnail. Rows store the keys in `photo_path` and `thumb_path` (null for older photos), APIs send one URL as `photo`: the thumbnail in lists (`thumbUrl`), the full photo on detail pages (`photoUrl`).
- Text: no hard-coded UI text or API message. Every text is a key in `i18n/locales/` (`en.json` is the base). Both languages use the same URLs. Pages use `$t` / `useI18n()`, dates `useDates()`, category names `useCategoryName()`; server routes `serverT(event)` / `apiError()` (`server/utils/translate.ts`). One exception: `dbError()`'s generic 500 text stays English, the app shows its own translated text for any 5xx. The language choice lives in the `lang` cookie and `profiles.language` (`app/composables/useLanguage.ts`).
- UI: Tailwind's default colors, text sizes and radii are off, ours are in `app/assets/css/main.css`. Follow [STYLEGUIDE.md](docs/STYLEGUIDE.md).

## Workflow

- Check the official docs ([DOCS.md](docs/DOCS.md)) for any API, config option or convention you're not sure of: these versions are newer than your training data.
- Leave README.md as it is.
- Work on `main`. Commit freely, but push only when asked: a push to `main` goes live ([DEPLOYMENT.md](docs/DEPLOYMENT.md)). A branch only when asked, for trying risky changes on a preview URL.
- Commits: `type(scope): description`, imperative, lowercase, no period, ≤50 chars, title only, one change per commit. UI and CSS changes are `feat`, `style` is formatting only, `perf` is speed only (no change in behaviour), extra type `db` for RLS and types. Scopes: `auth` `db` `ui` `api` `config` `deps`; leave the scope out when none fits (`docs: …`, `chore: …`).
