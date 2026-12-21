# SEO

rundume.ch (landing page, not in this repo) is found by the brand name. The app at https://app.rundume.ch is found by its activities and categories.

- In search: `/`, `/activities/<slug>`, `/categories`, `/categories/<slug>`.
- Not in search: everything else, through `X-Robots-Tag: noindex` in `nuxt.config.ts`. A header, not robots.txt: a blocked URL can still be indexed from links.
- **Until launch the whole app is noindex** (one line in `nuxt.config.ts`). Remove it to go live.
- Logged out (as search engines are), an activity shows no people and is a 404 once it starts; members-only ones are a 404 (`server/api/activities/[slug].get.ts`).
- `/sitemap.xml` (`server/routes/sitemap.xml.get.ts`): Discover, the categories and upcoming public activities. Linked in `public/robots.txt`, submitted in Google Search Console.
- Tags: title template, description and site name in `app/app.vue`. Activities add preview tags (photo) and Event data (JSON-LD), categories a description. Texts under `seo.*` in `i18n/locales/`.
- No default preview image yet: put a 1200×630 `public/og.png` and set `ogImage` in `app/app.vue`.
- Search engines see German only: no `lang` cookie, same URLs for both languages.
