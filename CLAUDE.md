# Rundume

Mobile-first meetup app (Nuxt 4, Supabase, Tailwind 4) in German (Switzerland) and English. Runs on Cloudflare Workers: [DEPLOYMENT.md](docs/DEPLOYMENT.md).

## Gotchas

- Data: RLS is on with no policies, so only the server's secret-key client (`server/utils/supabase.ts`) can read tables. Every table read and write goes through `server/api/`, and each route checks auth itself (`requireUser` reads the login cookie). Indexes and triggers live only in the Supabase project (no local Supabase, no migrations). After a schema change: `npx supabase gen types typescript --linked > shared/types/database.types.ts`.
- Browser: `useSupabaseClient()` only for `.auth.*` (`app/composables/useAuth.ts`) and receive-only Realtime (`app/composables/useChat.ts`). Pages call composables, never the API or Supabase directly.
- Auth: the Supabase module's redirect is off. Protected pages need `definePageMeta({ middleware: "auth" })`.
- Photos: Cloudflare R2, only through `server/utils/photo.ts`. Rows store the key in `photo_path`, APIs send the URL as `photo`.
- Text: no hard-coded UI text or API message. Every text is a key in `i18n/locales/` (`en.json` is the base). Both languages use the same URLs. Pages use `$t` / `useI18n()`, dates `useDates()`, category names `useCategoryName()`; server routes `serverT(event)` / `apiError()` (`server/utils/translate.ts`). The language choice lives in the `lang` cookie and `profiles.language` (`app/composables/useLanguage.ts`).
- UI: Tailwind's default colors, text sizes and radii are off, ours are in `app/assets/css/main.css`. Follow [STYLEGUIDE.md](docs/STYLEGUIDE.md).

## Workflow

- Check the official docs ([DOCS.md](docs/DOCS.md)) for any API, config option or convention you're not sure of: these versions are newer than your training data.
- Leave README.md as it is.
- Commits: `type(scope): description`, imperative, lowercase, no period, ≤50 chars, title only, one change per commit. UI and CSS changes are `feat`, `style` is formatting only, extra type `db` for RLS and types. Scopes: `auth` `db` `ui` `api` `config` `deps`; leave the scope out when none fits (`docs: …`, `chore: …`).
