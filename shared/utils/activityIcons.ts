// The icons in app/assets/icons/activities/ ("activity:<name>"), used by likes
// and activity covers. Which ones exist is read from the folder when the app
// builds: useRuntimeConfig().public.activityIcons (nuxt.config.ts), so a new
// SVG there is all it takes. The API only accepts these names

// Readable name of an icon, for screen readers: "nature-fir-trees" → "nature fir trees"
export const activityIconLabel = (icon: string) => icon.replaceAll("-", " ");
