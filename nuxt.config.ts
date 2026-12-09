// https://nuxt.com/docs/api/configuration/nuxt-config
import { readdirSync } from "node:fs";
import tailwindcss from "@tailwindcss/vite";

// The icons in app/assets/icons/activities/ (likes and activity covers),
// read once when the app builds: "nature-fir-trees.svg" → "nature-fir-trees"
const activityIcons = readdirSync(
	new URL("./app/assets/icons/activities", import.meta.url),
)
	.filter((file) => file.endsWith(".svg"))
	.map((file) => file.slice(0, -".svg".length))
	.sort();

export default defineNuxtConfig({
	compatibilityDate: "2025-07-15",
	devtools: { enabled: true },
	$production: {
		routeRules: {
			"/**": {
				headers: {
					"X-Frame-Options": "DENY",
					"X-Content-Type-Options": "nosniff",
					"Referrer-Policy": "strict-origin-when-cross-origin",
					// Until launch: keep the whole app out of search. At launch remove
					// this line, the per-path rules below stay.
					"X-Robots-Tag": "noindex, nofollow",
					"Content-Security-Policy": [
						"default-src 'self'",
						// wasm-unsafe-eval, blob: workers/images and the Mapbox hosts:
						// what Mapbox GL JS needs (docs.mapbox.com, browsers and testing)
						"script-src 'self' 'unsafe-inline' 'wasm-unsafe-eval'",
						"style-src 'self' 'unsafe-inline'",
						// + the photos' public R2 domain (server/utils/photo.ts) and Mapbox
						// static maps (ActivityMeetingPoint)
						`img-src 'self' data: blob: https://api.mapbox.com ${process.env.NUXT_PUBLIC_R2_PUBLIC_URL ?? ""}`.trim(),
						"worker-src blob:",
						// wss: Supabase Realtime (chats, app/composables/useChat.ts)
						"connect-src 'self' https://*.supabase.co wss://*.supabase.co https://api.mapbox.com https://*.tiles.mapbox.com https://events.mapbox.com",
						"object-src 'none'",
						"base-uri 'self'",
						"form-action 'self'",
						"frame-ancestors 'none'",
					].join("; "),
				},
			},
			// Pages about people, only for logged-in users or with nothing to rank
			// (login) never go into search results (docs/SEO.md). Merged with the headers above (Nitro merges matching rules).
			// A header, not robots.txt: a blocked URL can still be indexed from links
			...Object.fromEntries(
				[
					"/users/**",
					"/profile/**",
					"/chats/**",
					"/friends/**",
					"/notifications",
					"/calendar",
					"/settings",
					"/settings/**",
					"/safety",
					"/onboarding",
					"/confirm",
					"/email/**",
					"/password/**",
					"/login",
					"/register",
					"/activities/new",
					"/activities/*/edit",
				].map((path) => [
					path,
					{ headers: { "X-Robots-Tag": "noindex, nofollow" } },
				]),
			),
		},
	},
	modules: ["@nuxtjs/supabase", "@nuxt/icon", "@nuxt/fonts", "@nuxtjs/i18n"],
	// German (the main language, used in Switzerland) and English (the base:
	// keys and fallback text). Texts in i18n/locales/, Vue I18n options in
	// i18n/i18n.config.ts. Another language: one more entry here and its file.
	// Same URLs for every language; the choice lives in the "lang" cookie and,
	// for logged-in users, in profiles.language (useLanguage.ts).
	// First visit: the browser's language if it's one of these, else German
	// Docs: https://i18n.nuxtjs.org/docs/api/options
	i18n: {
		strategy: "no_prefix",
		defaultLocale: "de",
		locales: [
			{ code: "de", language: "de-CH", name: "Deutsch", file: "de.json" },
			{ code: "en", language: "en-GB", name: "English", file: "en.json" },
		],
		detectBrowserLanguage: {
			useCookie: true,
			cookieKey: "lang",
			fallbackLocale: "de",
		},
		vueI18n: "i18n.config.ts",
		// Server routes translate their error messages with serverT(event)
		// (server/utils/translate.ts)
		experimental: { localeDetector: "localeDetector.ts" },
	},
	fonts: {
		// Downloaded at build time and served from our own origin (CSP stays 'self').
		// Bricolage Grotesque only bold (titles), Satoshi (Fontshare) for the rest
		families: [
			{ name: "Bricolage Grotesque", provider: "google", weights: [700] },
			{ name: "Satoshi", provider: "fontshare", weights: [400, 500, 700] },
		],
	},
	runtimeConfig: {
		// Cloudflare R2 for photos (server/utils/photo.ts): NUXT_R2_ACCOUNT_ID,
		// NUXT_R2_ACCESS_KEY_ID, NUXT_R2_SECRET_ACCESS_KEY, NUXT_R2_BUCKET and
		// NUXT_R2_JURISDICTION ("eu" for a bucket in the EU, empty otherwise)
		r2: {
			accountId: "",
			jurisdiction: "",
			accessKeyId: "",
			secretAccessKey: "",
			bucket: "",
		},
		public: {
			// Public URL of the R2 bucket (custom domain, no trailing slash), set
			// with NUXT_PUBLIC_R2_PUBLIC_URL
			r2PublicUrl: "",
			// Public Mapbox token (pk...), set with NUXT_PUBLIC_MAPBOX_TOKEN
			mapboxToken: "",
			// The pickers offer these, the API only accepts these (activityIcons.ts)
			activityIcons,
		},
	},
	supabase: {
		types: "~~/shared/types/database.types.ts",
		redirect: false,
	},
	// Add to home screen: opens without browser bars (display "standalone" in
	// public/manifest.webmanifest). Icons in public/icons/: Chummli on cream,
	// opaque (iOS fills transparency black). Phones keep their own status bar
	// above the app (no viewport-fit=cover, see main.css), cream like the page.
	// No service worker: not needed to install
	// Docs: https://nuxt.com/docs/4.x/api/nuxt-config#head
	// https://developer.mozilla.org/en-US/docs/Web/Progressive_web_apps/Manifest
	app: {
		head: {
			link: [
				{ rel: "manifest", href: "/manifest.webmanifest" },
				{ rel: "apple-touch-icon", href: "/icons/apple-touch-icon.png" },
			],
			meta: [
				{ name: "theme-color", content: "#f4edde" },
				{ name: "mobile-web-app-capable", content: "yes" },
				{ name: "apple-mobile-web-app-title", content: "Rundume" },
				{ name: "apple-mobile-web-app-status-bar-style", content: "default" },
			],
		},
	},
	css: ["~/assets/css/main.css"],
	icon: {
		fallbackToApi: false,
		cssLayer: "base",
		// Icons found in these files ship with the page; any other is fetched
		// from the server on first use (shows empty for a moment). The default
		// list plus ts: the mood icons are named in shared/utils/limits.ts
		clientBundle: {
			scan: { globInclude: ["**/*.{vue,jsx,tsx,md,mdc,mdx,yml,yaml,ts}"] },
		},
		// Own icons: app/assets/icons/categories/outdoor.svg -> "category:outdoor",
		// app/assets/icons/dots/coral.svg -> "dot:coral" (blob shape, fill currentColor),
		// app/assets/icons/activities/yoga.svg -> "activity:yoga" (like icons),
		// app/assets/icons/moods/energy-2.svg -> "mood:energy-2" (mood levels),
		// app/assets/icons/nav/chats.svg -> "nav:chats" (bottom nav and header, hand-drawn)
		customCollections: [
			{ prefix: "category", dir: "./app/assets/icons/categories" },
			{ prefix: "activity", dir: "./app/assets/icons/activities" },
			{ prefix: "dot", dir: "./app/assets/icons/dots" },
			{ prefix: "mood", dir: "./app/assets/icons/moods" },
			{ prefix: "nav", dir: "./app/assets/icons/nav" },
		],
	},
	vite: {
		plugins: [tailwindcss()],
		// In kB. Two chunks are known to pass Vite's 500: mapbox-gl (about
		// 1.9 MB, loaded only when a map mounts, MapView) and the entry (about
		// 570 kB, mostly supabase-js auth and Realtime from @nuxtjs/supabase).
		// Anything bigger still warns
		build: { chunkSizeWarningLimit: 2000 },
	},
	// Cloudflare Workers (wrangler.jsonc, docs/DEPLOYMENT.md). No deployConfig:
	// that would discard the variables set in the dashboard
	// Docs: https://v2.nitro.build/deploy/providers/cloudflare
	nitro: {
		preset: "cloudflare_module",
		cloudflare: { nodeCompat: true },
	},
});
