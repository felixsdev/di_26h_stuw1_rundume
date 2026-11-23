// https://nuxt.com/docs/api/configuration/nuxt-config
import tailwindcss from "@tailwindcss/vite";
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
					"Content-Security-Policy": [
						"default-src 'self'",
						// wasm-unsafe-eval, blob: workers/images and the Mapbox hosts:
						// what Mapbox GL JS needs (docs.mapbox.com, browsers and testing)
						"script-src 'self' 'unsafe-inline' 'wasm-unsafe-eval'",
						"style-src 'self' 'unsafe-inline'",
						"img-src 'self' data: blob:",
						"worker-src blob:",
						"connect-src 'self' https://*.supabase.co https://api.mapbox.com https://events.mapbox.com",
						"object-src 'none'",
						"base-uri 'self'",
						"form-action 'self'",
						"frame-ancestors 'none'",
					].join("; "),
				},
			},
		},
	},
	modules: ["@nuxtjs/supabase", "@nuxt/icon", "@nuxt/fonts"],
	fonts: {
		// Downloaded at build time and served from our own origin (CSP stays 'self').
		// Bricolage Grotesque only bold (titles), Satoshi (Fontshare) for the rest
		families: [
			{ name: "Bricolage Grotesque", provider: "google", weights: [700] },
			{ name: "Satoshi", provider: "fontshare", weights: [400, 500, 700] },
		],
	},
	runtimeConfig: {
		public: {
			// Public Mapbox token (pk...), set with NUXT_PUBLIC_MAPBOX_TOKEN
			mapboxToken: "",
		},
	},
	supabase: {
		types: "~~/shared/types/database.types.ts",
		redirect: false,
	},
	css: ["~/assets/css/main.css"],
	experimental: {
		// Crossfade between pages (View Transitions API, styled in main.css).
		// true: skipped with prefers-reduced-motion, no-op in older browsers
		viewTransition: true,
	},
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
		// app/assets/icons/activities/yoga.svg -> "activity:yoga" (like icons)
		customCollections: [
			{ prefix: "category", dir: "./app/assets/icons/categories" },
			{ prefix: "activity", dir: "./app/assets/icons/activities" },
			{ prefix: "dot", dir: "./app/assets/icons/dots" },
		],
	},
	vite: {
		plugins: [tailwindcss()],
	},
});
