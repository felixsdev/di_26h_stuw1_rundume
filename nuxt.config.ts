// https://nuxt.com/docs/api/configuration/nuxt-config
import tailwindcss from "@tailwindcss/vite";
export default defineNuxtConfig({
	compatibilityDate: "2025-07-15",
	devtools: {
		enabled: true,
	},
	modules: ["@nuxtjs/supabase", "@nuxt/icon"],
	css: ["~/assets/css/main.css"],
	icon: {
		fallbackToApi: false,
		cssLayer: "base",
		clientBundle: { scan: true },
	},
	supabase: {
		types: "~/types/database.types.ts",
		redirectOptions: {
			login: "/login",
			callback: "/confirm",
			exclude: [
				"/",
				"/register",
				"/categories",
				"/categories/*",
				// Also matches /activities/new and /activities/*/edit, which the
				// logged-in middleware protects
				"/activities/*",
				"/community",
				"/password/reset",
				"/password/update",
			],
		},
	},
	vite: {
		plugins: [tailwindcss()],
	},
});
