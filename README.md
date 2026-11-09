# Meetup App

Nuxt 4 app with Supabase for auth and data, styled with Tailwind CSS 4.

## Getting started

1. Install dependencies: `npm install`
2. Copy `.env.example` to `.env` and fill in the values (see [Environment variables](#environment-variables)).
3. Set up the Supabase project as described in [Supabase setup](#supabase-setup).
4. Start the dev server: `npm run dev` (http://localhost:3000)

| Script            | What it does                         |
| ----------------- | ------------------------------------ |
| `npm run dev`     | Dev server on http://localhost:3000  |
| `npm run build`   | Production build                     |
| `npm run preview` | Preview the production build locally |
| `npm run format`  | Format all files with Prettier       |

## Environment variables

All three values come from the Supabase dashboard (Project Settings → API Keys, and the Project URL).

| Variable                               | Value                                                                    |
| -------------------------------------- | ------------------------------------------------------------------------ |
| `NUXT_PUBLIC_SUPABASE_URL`             | Project URL, e.g. `https://xxxx.supabase.co`                             |
| `NUXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` | Publishable key, used in the browser for login only                      |
| `NUXT_SUPABASE_SECRET_KEY`             | Secret key, server only. It skips RLS, so never expose it to the browser |

## Supabase setup

There are no migrations. Policies, indexes, functions and Auth settings live only in the Supabase project, so a new project needs the steps below. The tables (`activities`, `categories`, `activities_has_categories`, `profiles`) are described in `shared/types/database.types.ts`.

RLS is on for every table, with no policies. The browser never reads or writes tables: everything goes through `server/api/`, which uses the secret key and checks the user itself.

### URL configuration

Dashboard: [Authentication → URL Configuration](https://supabase.com/dashboard/project/_/auth/url-configuration)

- **Site URL:** the app's origin, e.g. `http://localhost:3000` in development. The email templates build their links from it.
- **Redirect URLs:** add `http://localhost:3000/**` and `https://<your-domain>/**`. The app sends users back to `/confirm`, `/profile` and `/password/update`, and Supabase only allows URLs on this list.

### Email provider

Dashboard: [Authentication → Providers → Email](https://supabase.com/dashboard/project/_/auth/providers?provider=Email)

- **Confirm email:** on. New accounts confirm their address through the link in the email.
- **Minimum password length:** `8`
- **Password requirements:** lowercase, uppercase letters, digits and symbols
- **Secure email change:** off. Only the new address gets a link, and the email changes once that link is opened.
- **Require current password when changing password:** on. `/password/change` sends the current password, and Supabase checks it.

The password rules must match `PASSWORD_MIN` and `PASSWORD_RULES` in `shared/utils/limits.ts`. The forms show the same rules, and Supabase checks them again.

### Email templates

Dashboard: [Authentication → Email Templates](https://supabase.com/dashboard/project/_/auth/templates)

Every link points to the app's `/auth/confirm` route, which checks the token on the server. Replace `{{ .ConfirmationURL }}` in these templates:

| Template             | Link                                                                                               |
| -------------------- | -------------------------------------------------------------------------------------------------- |
| Confirm sign up      | `{{ .SiteURL }}/auth/confirm?token_hash={{ .TokenHash }}&type=email&next={{ .RedirectTo }}`        |
| Reset password       | `{{ .SiteURL }}/auth/confirm?token_hash={{ .TokenHash }}&type=recovery&next={{ .RedirectTo }}`     |
| Change email address | `{{ .SiteURL }}/auth/confirm?token_hash={{ .TokenHash }}&type=email_change&next={{ .RedirectTo }}` |

For example: `<a href="{{ .SiteURL }}/auth/confirm?token_hash={{ .TokenHash }}&type=email&next={{ .RedirectTo }}">Confirm your email</a>`

### Unique usernames

`profiles.username` needs a unique index. The API turns a duplicate (error `23505`) into "This username is already taken".

```sql
create unique index on public.profiles (username);
```

### Database functions

The server creates and updates activities through two functions. Each one writes the activity and its category links in one transaction, so a failure leaves nothing half-saved. Both return the `activities` row.

- `create_activity(p_user_id, p_slug, p_name, p_description, p_mood_energy, p_mood_social, p_mood_adventure, p_category_ids)` inserts the activity and one `activities_has_categories` row per category.
- `update_activity(p_id, p_name, p_description, p_mood_energy, p_mood_social, p_mood_adventure, p_category_ids)` updates the activity and replaces its category links. The slug stays the same.

The server checks login, ownership and input before it calls them. So only the secret key (`service_role`) may run them, never the browser keys:

```sql
revoke execute on function public.create_activity from public, anon, authenticated;
revoke execute on function public.update_activity from public, anon, authenticated;
```

`server/utils/activityDbError.ts` matches the foreign key name `activities_has_activity_categories_category_id_fkey` to report an unknown category as a 400. Keep that name if you recreate the join table.

## Database types

After a schema change, regenerate the types (needs the [Supabase CLI](https://supabase.com/docs/guides/local-development/cli/getting-started) and a linked project):

```sh
npx supabase login
npx supabase link --project-ref <project-ref>
npx supabase gen types typescript --remote > shared/types/database.types.ts
```

The types are auto-imported in the app and on the server, e.g. `Tables<"activities">`. Prettier skips this file.
