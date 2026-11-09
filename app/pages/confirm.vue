<script setup lang="ts">
const user = useSupabaseUser();
const redirectInfo = useSupabaseCookieRedirect();
const route = useRoute();

// Set by /auth/confirm after the email link was verified
const isConfirmed = computed(() => route.query.confirmed === "true");
// Set by /auth/confirm when the email link is invalid or expired
const hasError = computed(() => route.query.error === "invalid-link");

useHead({
	title: "Confirm",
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
		<template v-if="isConfirmed">
			<h1 class="text-2xl font-semibold">Successfully confirmed!</h1>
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
			<h1 class="text-2xl font-semibold">Link not valid</h1>
			<p
				class="border border-gray-200 bg-gray-100 p-4 text-base text-gray-950"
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
