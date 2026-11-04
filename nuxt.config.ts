// https://nuxt.com/docs/api/configuration/nuxt-config
import tailwindcss from '@tailwindcss/vite'

export default defineNuxtConfig({
	compatibilityDate: '2025-07-15',
	devtools: { enabled: true },
	css: ['~/assets/css/main.css'],
	// Private (server-only) config — filled from NUXT_SUPABASE_URL / NUXT_SUPABASE_KEY in .env
	runtimeConfig: {
		supabaseUrl: '',
		supabaseKey: '',
	},
	vite: {
		plugins: [tailwindcss()],
	},
})
