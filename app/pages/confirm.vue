<script setup lang="ts">
const user = useSupabaseUser();
const redirectInfo = useSupabaseCookieRedirect();
const route = useRoute();

// Set by /auth/confirm after the email link was verified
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

// Get redirect path, and clear it from the cookie
const continueToApp = () => navigateTo(redirectInfo.pluck() || "/");

watch(
	user,
	() => {
		// After a normal login, go on right away.
		// After an email confirmation, wait so the user sees the message.
		if (user.value && !isConfirmed.value) {
			return continueToApp();
		}
	},
	{ immediate: true },
);
</script>

<template>
	<div class="space-y-4 px-4 py-6">
		<NavHeader :title="title" />

		<template v-if="isConfirmed">
			<p class="text-base text-gray-950">
				Your email address is confirmed and you are signed in.
			</p>
			<ButtonApp
				class="w-full"
				@click="continueToApp"
			>
				Continue
			</ButtonApp>
		</template>

		<template v-else-if="hasError">
			<p
				class="border border-red-700 bg-red-100 p-4 text-base text-red-700"
			>
				This confirmation link is invalid or has expired. Sign in, or register
				again to get a new link.
			</p>
			<ButtonApp
				to="/login"
				class="w-full"
			>
				Sign In
			</ButtonApp>
		</template>

		<p v-else class="text-base text-gray-500">Signing you in...</p>
	</div>
</template>
