# meetup-v3

## Stack

- Nuxt 4.7
- Tailwind: `@tailwindcss/vite`, theme in `app/assets/css/main.css`, design rules: [STYLEGUIDE.md](docs/STYLEGUIDE.md)
- Supabase via `@nuxtjs/supabase` (session in a cookie, so SSR knows the user). Its redirect is off: auth works like week 8 on top of it.
- Photos: Cloudflare R2, only through `server/utils/photo.ts` (rows store the key in `photo_path`, APIs send the URL as `photo`).
- Database schema: `shared/types/database.types.ts` (auto-imported in app and server, e.g. `Tables<"activities">`).
- Languages: `@nuxtjs/i18n`, German (default, Switzerland) and English, same URLs. Texts in `i18n/locales/`, choice in the `lang` cookie and `profiles.language` (`app/composables/useLanguage.ts`).

## Info

- RLS is on with no policies.
- Login protected pages need `definePageMeta({ middleware: "auth" })`.

## Rules

- ALWAYS read the relevant official docs before every change. Links are in [DOCS.md](docs/DOCS.md). Do not rely on memory for APIs, config options or conventions.
- Policies, indexes and triggers live only in the Supabase project (no local Supabase, no migrations)
- Table read and write through `server/api/` with `supabase` (`server/utils/supabase.ts`). Each route does its own auth checks (`requireUser` reads the login cookie).
- Browser uses `useSupabaseClient()` only for `.auth.*` in `app/composables/useAuth.ts` and for Realtime (chats, receive only) in `app/composables/useChat.ts`. Pages call composables, never the API or Supabase directly.
- No hard-coded UI text or API message: every text is a key in `i18n/locales/` (`en.json` is the base, `de.json` needs every key). Pages use `$t` / `useI18n()`, dates `useDates()`, category names `useCategoryName()`, server routes `serverT(event)` / `apiError()` (`server/utils/translate.ts`).
- Keep the README.md as it is.
- Follow the rules in [CHEATSHEET.md](docs/CHEATSHEET.md) for commits.
- Update the styleguide only for rules that apply across pages or that pick a component, never for how a single screen looks. Keep it short.

## Test Logins

- felix@felixsteiner.ch | Password1!
- felixsteiner51@gmail.com | Password1!
