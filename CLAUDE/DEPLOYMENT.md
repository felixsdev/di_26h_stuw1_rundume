# Deployment

Cloudflare Workers (Free plan) at https://app.rundume.ch. Every push to `main` builds and deploys through Workers Builds (`npm run build`, then `npx wrangler deploy`). Photos: R2 bucket `rundume` (EU jurisdiction), public at https://photos.rundume.ch.

## Limits that affect code

- **10 ms CPU per request**
- 50 subrequests per request (every Supabase or R2 call counts)
- 64 MiB Worker size, uncompressed (the build is about 3.2 MiB)

## Config

- `nuxt.config.ts`: `nitro.preset: "cloudflare_module"`, **no `deployConfig`** (Nitro would discard the dashboard variables).
- `wrangler.jsonc`: `keep_vars: true`, so variables live only in the dashboard and never in Git.
- Test the Workers build locally: `npm run preview:cf` (http://localhost:8787, reads `.env`). Full check before pushing: `npm run check`.

## Variables (Cloudflare dashboard, take effect after a redeploy)

A new variable has to be added there too, not only in `.env`.

- Runtime, Text: `NUXT_PUBLIC_SUPABASE_URL`, `NUXT_PUBLIC_SUPABASE_KEY`, `NUXT_PUBLIC_MAPBOX_TOKEN`, `NUXT_R2_ACCOUNT_ID`, `NUXT_R2_BUCKET`, `NUXT_R2_JURISDICTION`, `NUXT_PUBLIC_R2_PUBLIC_URL`
- Runtime, Secret: `NUXT_SUPABASE_SECRET_KEY`, `NUXT_R2_ACCESS_KEY_ID`, `NUXT_R2_SECRET_ACCESS_KEY`
- Build only: `NUXT_PUBLIC_R2_PUBLIC_URL` (goes into the CSP `img-src` at build time), `NODE_VERSION=22`

## Supabase

Reset password and change email templates link to `{{ .SiteURL }}/auth/confirm?…`, signup sends a code (`{{ .Token }}`); details in `server/routes/auth/confirm.get.ts`. Site URL `https://app.rundume.ch`; redirect URLs also allow `http://localhost:3000/**`.
