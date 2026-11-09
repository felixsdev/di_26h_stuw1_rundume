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
			// Only these pages need a login, every other page is public.
			// Add new protected pages here.
			include: [
				"/activities/new",
				"/activities/*/edit",
				"/calendar",
				"/profile",
				"/email/change",
				"/password/change",
				"/username/change",
			],
		},
	},
	vite: {
		plugins: [tailwindcss()],
	},
});
