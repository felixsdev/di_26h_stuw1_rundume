<script setup lang="ts">
const user = useSupabaseUser();
const redirectInfo = useSupabaseCookieRedirect();
const route = useRoute();

// Set by /auth/confirm after the email link was verified (signed out again)
const isConfirmed = computed(() => route.query.confirmed === "true");
// Set by /auth/confirm when the email link is invalid or expired
const hasError = computed(() => route.query.error === "invalid-link");

const title = computed(() => {
	if (isConfirmed.value) return "Successfully confirmed!";
	if (hasError.value) return "Link not valid";
	return "Confirm";
});

useHead({
	title,
});

// Get redirect path, and clear it from the cookie. Only once: `user` is set
// again (page:start) while the next page loads, and a second pluck() would
// return null and send the user to "/" instead
let continued = false;
const continueToApp = () => {
	if (continued) return;
	continued = true;
	return navigateTo(redirectInfo.pluck() || "/");
};

// After a login, go on right away
watch(
	user,
	() => {
		if (user.value) {
			return continueToApp();
		}
	},
	{ immediate: true },
);
</script>

<template>
	<div class="space-y-4">
		<NavHeader :title="title" />

		<template v-if="isConfirmed">
			<p class="text-base text-gray-950">
				Your email address is confirmed. Sign in with your password to
				continue.
			</p>
			<UiButton
				to="/login"
				class="w-full"
			>
				Sign In
			</UiButton>
		</template>

		<template v-else-if="hasError">
			<UiAlert type="error">
				This confirmation link is invalid or has expired. Sign in, or register
				again to get a new link.
			</UiAlert>
			<UiButton
				to="/login"
				class="w-full"
			>
				Sign In
			</UiButton>
		</template>

		<p v-else class="text-base text-gray-500">Signing you in...</p>
	</div>
</template>
