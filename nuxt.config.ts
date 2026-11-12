// https://nuxt.com/docs/api/configuration/nuxt-config
import tailwindcss from "@tailwindcss/vite";
export default defineNuxtConfig({
	compatibilityDate: "2025-07-15",
	devtools: {
		enabled: true,
	},
	app: {
		head: {
			link: [
				{ rel: "icon", href: "/favicon.ico", sizes: "32x32" },
				{ rel: "icon", type: "image/svg+xml", href: "/favicon.svg" },
			],
		},
	},
	routeRules: {
		"/**": {
			headers: {
				// No framing by other sites (clickjacking on Logout, Save, Delete)
				"X-Frame-Options": "DENY",
				"X-Content-Type-Options": "nosniff",
				"Referrer-Policy": "strict-origin-when-cross-origin",
			},
		},
		// Rarely changes: cached for an hour, then refreshed in the background
		"/api/categories": { swr: 3600 },
	},
	modules: ["@nuxtjs/supabase", "@nuxt/icon"],
	css: ["~/assets/css/main.css"],
	icon: {
		fallbackToApi: false,
		cssLayer: "base",
		clientBundle: { scan: true },
	},
	supabase: {
		types: "~~/shared/types/database.types.ts",
		redirect: false,
	},
	vite: {
		plugins: [tailwindcss()],
	},
});
