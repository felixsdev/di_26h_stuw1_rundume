# Cheatsheet

## Commands

**Updating types:** npx supabase gen types typescript --linked > shared/types/database.types.ts

## Commits

`type(scope): description`: imperative, lowercase, no period, ≤50 chars

| Type       | When                                     |
| ---------- | ---------------------------------------- |
| `feat`     | New functionality (incl. UI/CSS changes) |
| `fix`      | Bug fix (incl. UI text typos)            |
| `refactor` | Restructure, same behavior               |
| `perf`     | Faster, same behavior                    |
| `style`    | Formatting only, **not CSS**             |
| `test`     | Tests only                               |
| `docs`     | Docs, README, code comments              |
| `build`    | Deps, `package.json`, `nuxt.config`      |
| `ci`       | GitHub Actions, deploy config            |
| `chore`    | Misc maintenance, `.gitignore`           |
| `revert`   | Undo a commit                            |
| `db`       | Migrations, RLS, types (custom)          |

**Scopes:** `auth` `db` `ui` `api` `config` `deps`

**Breaking:** `feat!: ...`

**Rules:** one change per commit, only commit titles, no body messages
