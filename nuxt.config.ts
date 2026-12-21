import { readdirSync } from "node:fs";
import tailwindcss from "@tailwindcss/vite";

// Read at build time: "nature-fir-trees.svg" → "nature-fir-trees"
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
					// Until launch only: remove this line, the per-path rules below stay
					"X-Robots-Tag": "noindex, nofollow",
					"Content-Security-Policy": [
						"default-src 'self'",
						// wasm-unsafe-eval, blob: and the Mapbox hosts: required by Mapbox GL JS
						"script-src 'self' 'unsafe-inline' 'wasm-unsafe-eval'",
						"style-src 'self' 'unsafe-inline'",
						`img-src 'self' data: blob: https://api.mapbox.com ${process.env.NUXT_PUBLIC_R2_PUBLIC_URL ?? ""}`.trim(),
						"worker-src blob:",
						"connect-src 'self' https://*.supabase.co wss://*.supabase.co https://api.mapbox.com https://*.tiles.mapbox.com https://events.mapbox.com",
						"object-src 'none'",
						"base-uri 'self'",
						"form-action 'self'",
						"frame-ancestors 'none'",
					].join("; "),
				},
			},
			// Kept out of search (CLAUDE/SEO.md). A header, not robots.txt: a blocked
			// URL can still be indexed from links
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
		experimental: { localeDetector: "localeDetector.ts" },
	},
	fonts: {
		// Self-hosted at build time, so the CSP can stay 'self'
		families: [
			{ name: "Bricolage Grotesque", provider: "google", weights: [700] },
			{ name: "Satoshi", provider: "fontshare", weights: [400, 500, 700] },
		],
	},
	runtimeConfig: {
		r2: {
			accountId: "",
			jurisdiction: "", // "eu" for an EU bucket, else empty
			accessKeyId: "",
			secretAccessKey: "",
			bucket: "",
		},
		public: {
			r2PublicUrl: "", // no trailing slash
			mapboxToken: "",
			activityIcons,
		},
	},
	supabase: {
		types: "~~/shared/types/database.types.ts",
		redirect: false,
	},
	app: {
		head: {
			link: [
				{ rel: "manifest", href: "/manifest.webmanifest" },
				{ rel: "apple-touch-icon", href: "/icons/apple-touch-icon.png" },
			],
			meta: [
				{ name: "theme-color", content: "#f4edde" },
				{ name: "mobile-web-app-capable", content: "yes" },
				{ name: "apple-mobile-web-app-title", content: "rundume" },
				{ name: "apple-mobile-web-app-status-bar-style", content: "default" },
			],
		},
	},
	css: ["~/assets/css/main.css"],
	icon: {
		fallbackToApi: false,
		cssLayer: "base",
		// Default list plus ts: the mood icons are named in shared/utils/limits.ts
		clientBundle: {
			scan: { globInclude: ["**/*.{vue,jsx,tsx,md,mdc,mdx,yml,yaml,ts}"] },
		},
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
		// kB. mapbox-gl (~1.9 MB, lazy) and the entry (~570 kB) pass Vite's 500
		build: { chunkSizeWarningLimit: 2000 },
	},
	// No deployConfig: it would discard the variables set in the dashboard
	nitro: {
		preset: "cloudflare_module",
		cloudflare: { nodeCompat: true },
	},
});
