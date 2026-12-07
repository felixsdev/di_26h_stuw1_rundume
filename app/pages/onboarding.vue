<script setup lang="ts">
// The whole signup in one place, one screen per step, the step in the URL
// (?step=), so the browser's back button goes back a step. Each step is a
// component in components/Onboarding/; this page picks the one to show.
// Logged out: the welcome screen, or step 1 (?step=register: email,
// password, code). Pages that need a login (middleware/auth.ts) lead here,
// /register forwards here.
// Logged in: steps 2–5, the first page after signing in until the username
// is saved (needsOnboarding in useProfile.ts): profile and bio → likes →
// permissions (optional) → done ("Thanks").
// Each step saves when continuing, so an error shows where it belongs.
// Saving the username ends the onboarding (the middleware lets go), so
// everything after it is optional ("Skip onboarding" on the profile step)
// rail: false, no nav rail on desktop either (focus.vue)
definePageMeta({ layout: "focus", rail: false });

const { t } = useI18n();
useHead({
	title: () => t("onboarding.title"),
});

const STEPS = ["profile", "likes", "permissions", "done"] as const;
type Step = (typeof STEPS)[number];

const route = useRoute();
const { user } = useAuth();
// Only fetched when logged in (the API answers 401 otherwise). Signing in
// on step 1 loads it then, without leaving the page
const {
	profile,
	error: loadError,
	refresh,
} = await useProfile({ lazy: false, immediate: !!user.value });

const goTo = (next: Step) =>
	navigateTo({ path: "/onboarding", query: { step: next } });

// Signed in on step 1 (the code, or no confirmation needed): on to step 2
watch(
	() => user.value?.sub,
	async (id, before) => {
		if (!id || before) return;
		await refresh();
		await navigateTo(
			{ path: "/onboarding", query: { step: "profile" } },
			{ replace: true },
		);
	},
);

// The step from the URL. Logged out only the welcome or register. Logged in,
// a later step only opens once the ones it needs are saved (a typed URL, a
// reload after logging in again): all of them need a username
const step = computed<Step | "welcome" | "register">(() => {
	if (!user.value)
		return route.query.step === "register" ? "register" : "welcome";
	if (!profile.value?.username) return "profile";
	return STEPS.find((name) => name === route.query.step) ?? "profile";
});

// A step changed: the next one starts at the top
watch(step, () => window.scrollTo({ top: 0 }));
</script>

<template>
	<div class="flex min-h-[calc(100dvh-3rem)] flex-col gap-4">
		<!-- Full screen height (minus the layout's py-6), so the button sits at the
		     bottom of every step (each step is a flex-1 column). The comment stays
		     inside the div: a root-level comment makes a second root node, and
		     Nuxt pages need a single one -->
		<OnboardingWelcome v-if="step === 'welcome'" />
		<OnboardingRegister v-else-if="step === 'register'" />
		<UiAlert v-else-if="loadError" type="error">
			{{ apiErrorMessage(loadError) }}
		</UiAlert>
		<!-- Logged in, once the profile is there (right after the code it
		     loads for a moment) -->
		<template v-else-if="profile">
			<OnboardingProfile
				v-if="step === 'profile'"
				:profile="profile"
				@next="goTo('likes')"
			/>
			<OnboardingLikes
				v-else-if="step === 'likes'"
				:profile="profile"
				@next="goTo('permissions')"
			/>
			<OnboardingPermissions
				v-else-if="step === 'permissions'"
				@next="goTo('done')"
			/>
			<OnboardingDone v-else :profile="profile" />
		</template>
	</div>
</template>
