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
						"script-src 'self' 'unsafe-inline'",
						"style-src 'self' 'unsafe-inline'",
						"img-src 'self' data:",
						"connect-src 'self' https://*.supabase.co",
						"object-src 'none'",
						"base-uri 'self'",
						"form-action 'self'",
						"frame-ancestors 'none'",
					].join("; "),
				},
			},
		},
	},
	modules: ["@nuxtjs/supabase", "@nuxt/icon"],
	supabase: {
		types: "~~/shared/types/database.types.ts",
		redirect: false,
	},
	css: ["~/assets/css/main.css"],
	icon: {
		fallbackToApi: false,
		cssLayer: "base",
		clientBundle: { scan: true },
		// Own category icons: app/assets/icons/ski-gondel.svg -> "category:ski-gondel"
		customCollections: [{ prefix: "category", dir: "./app/assets/icons" }],
	},
	vite: {
		plugins: [tailwindcss()],
	},
});
