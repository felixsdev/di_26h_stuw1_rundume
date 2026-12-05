# Deployment

The app runs on **Cloudflare Workers** (Free plan) at **https://app.rundume.ch**. Every push to `main` on GitHub (`felixsdev/di_26h_stuw1_rundume`) builds and deploys it through Workers Builds.

- Domain `rundume.ch`: registered at Infomaniak, nameservers at Cloudflare (DNS is managed there)
- Photos: R2 bucket `rundume` (EU), public at `https://photos.rundume.ch`
- Root `rundume.ch`: reserved for a landing page (later), `www` redirects there

## In the code

- `nuxt.config.ts` → `nitro.preset: "cloudflare_module"`. **No `deployConfig`**: Nitro would then discard the variables set in the dashboard.
- `wrangler.jsonc` → Worker name `rundume`, Nuxt's output (`.output/server/index.mjs`, `.output/public`), `nodejs_compat`, `keep_vars: true` (variables live only in the dashboard), logs on.
- Test the Workers build locally: `npm run preview:cf` (http://localhost:8787). Wrangler reads `.env`.

## Free plan limits

- 100,000 requests per day
- **10 ms CPU per request**. If Metrics shows CPU time close to that, or "Exceeded CPU" errors appear: Workers Paid ($5/month, 30 s)
- 50 subrequests (e.g. Supabase or R2 calls) per request
- 64 MiB Worker size (uncompressed); the build is around 2.5 MB

## Dashboard setup

### 1. Domain and DNS (Cloudflare → rundume.ch)

1. **Overview**: the zone shows **Active** once the Infomaniak nameserver change has gone through.
2. **Infomaniak**: DNSSEC off until step 6.
3. **DNS → Records**: no leftover A/AAAA/CNAME records from Infomaniak for `@`, `www`, `app`.
4. **SSL/TLS → Overview**: **Full (strict)**.
5. **SSL/TLS → Edge Certificates**: **Always Use HTTPS** and **Automatic HTTPS Rewrites** on, **Minimum TLS** 1.2. Turn HSTS on only once everything runs stably.
6. **DNS → Settings → DNSSEC → Enable**, then enter the DS record in Infomaniak's DNSSEC settings.
7. Quick start toggles (Bot Fight Mode, Leaked credentials, Speed optimizations, Client-side security): **off**. Logins go straight to Supabase, so Cloudflare doesn't see them, and Bot Fight Mode blocks link previews.

### 2. R2 bucket

1. **R2 → Create bucket**: name `rundume`, **Location → Specify jurisdiction → European Union** (can't be changed later, `NUXT_R2_JURISDICTION=eu`).
2. **R2 → Manage API tokens → Create**: **Object Read & Write**, only for the `rundume` bucket.
3. **Bucket → Settings → Custom Domains → Add**: `photos.rundume.ch`.
4. **Public Development URL (r2.dev)**: off. CORS isn't needed (only `<img>`, uploads go through the server).

### 3. Worker with Workers Builds

1. **Workers & Pages → Create → Import a repository**. GitHub access: **Only select repositories** → `di_26h_stuw1_rundume`.
2. Build settings:

   | Field             | Value                                          |
   | ----------------- | ---------------------------------------------- |
   | Project name      | `rundume` (same as `name` in `wrangler.jsonc`) |
   | Production branch | `main`                                         |
   | Build command     | `npm run build`                                |
   | Deploy command    | `npx wrangler deploy`                          |
   | Root directory    | empty                                          |

3. **Build variables** (Advanced settings, later at **Settings → Build → Build variables and secrets**). They're plain variables, only exist while building, and the Worker doesn't see them:

   | Name                        | Value                       | Why                                                          |
   | --------------------------- | --------------------------- | ------------------------------------------------------------ |
   | `NUXT_PUBLIC_R2_PUBLIC_URL` | `https://photos.rundume.ch` | `nuxt.config.ts` puts it in the CSP `img-src` while building |
   | `NODE_VERSION`              | `22`                        | Node version for the build                                   |

### 4. Runtime variables (Worker → Settings → Variables and Secrets)

| Name                                   | Type                               |
| -------------------------------------- | ---------------------------------- |
| `NUXT_PUBLIC_SUPABASE_URL`             | Text                               |
| `NUXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` | Text                               |
| `NUXT_SUPABASE_SECRET_KEY`             | **Secret**                         |
| `NUXT_PUBLIC_MAPBOX_TOKEN`             | Text                               |
| `NUXT_R2_ACCOUNT_ID`                   | Text                               |
| `NUXT_R2_ACCESS_KEY_ID`                | **Secret**                         |
| `NUXT_R2_SECRET_ACCESS_KEY`            | **Secret**                         |
| `NUXT_R2_BUCKET`                       | Text (`rundume`)                   |
| `NUXT_R2_JURISDICTION`                 | Text (`eu`)                        |
| `NUXT_PUBLIC_R2_PUBLIC_URL`            | Text (`https://photos.rundume.ch`) |

Changes take effect after a redeploy (**Deployments → Retry**, or a push). Ignore the dashboard's suggestion to copy the `vars` into the Wrangler config: `keep_vars` keeps them, and the values stay out of Git.

### 5. Domain on the Worker

1. **Worker → Settings → Domains & Routes → Add → Custom Domain**: `app.rundume.ch` (creates the DNS record and certificate).
2. Set `workers.dev` and **Preview URLs** to **Disabled**.

**Later, with the landing page on `rundume.ch`: www → root**

1. DNS record: `AAAA`, name `www`, `100::`, **Proxied**.
2. **Rules → Overview → Create rule → Redirect Rule**, rule name `www to root`.
3. **Wildcard pattern**, Request URL `http*://www.rundume.ch/*`.
4. Target URL `https://rundume.ch/${2}`, status `301`, **Preserve query string** on → **Deploy**.

Never use a pattern like `*rundume.ch`: it would also redirect `app.rundume.ch`.

### 6. Supabase

1. **Authentication → URL Configuration**: Site URL `https://app.rundume.ch`. Redirect URLs `https://app.rundume.ch/**` and `http://localhost:3000/**`.
2. **Email Templates**: links use `{{ .SiteURL }}/auth/confirm?…` (see `server/routes/auth/confirm.get.ts`).
3. **Custom SMTP** (Supabase's own sender only reaches team members): Resend with the domain `rundume.ch` (its DNS records in Cloudflare as **DNS only**). In Supabase: **Authentication → Emails → SMTP Settings** with host `smtp.resend.com`, port 465, user `resend`, password = API key, sender `notifications@rundume.ch`. Raise the email limit under **Authentication → Rate Limits**.

### 7. Mapbox

**account.mapbox.com → Tokens** → the public token → **URL restrictions**: `https://app.rundume.ch` and `http://localhost:3000`.

### 8. Monitoring

- **Worker → Observability**: logs (on through `observability` in `wrangler.jsonc`)
- **Worker → Metrics**: watch CPU time (10 ms limit)
- **Account → Notifications**: email on failed builds

## Check after a deploy

On https://app.rundume.ch:

- Signup: the code email arrives (from `notifications@rundume.ch`)
- Log in and reload a protected page: still logged in
- Upload a photo: it loads from `photos.rundume.ch`, no CSP error in the console
- The map loads, a chat updates live
- Switch the language and reload: it sticks
- Password reset link leads to `https://app.rundume.ch/auth/confirm`
