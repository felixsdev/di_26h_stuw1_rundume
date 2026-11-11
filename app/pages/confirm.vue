<script setup lang="ts">
const user = useSupabaseUser();
// Set as soon as the login finishes (the user follows a moment later), so the
// empty state checks the session to know if someone is signing in
const session = useSupabaseSession();
const redirectInfo = useSupabaseCookieRedirect();
const route = useRoute();

// Set by /auth/confirm after the email link was verified (signed out again)
const isConfirmed = computed(() => route.query.confirmed === "true");
// Set by /auth/confirm when the email link is invalid or expired
const hasError = computed(() => route.query.error === "invalid-link");

// Success text per email type
const confirmedText = computed(() =>
	route.query.type === "email_change"
		? "Your email address has been changed. Sign in with your new email address."
		: "Your email address is confirmed. Sign in with your password to continue.",
);

// Text and next step for the invalid link, per email type
const linkError = computed(() => {
	if (route.query.type === "recovery") {
		return {
			text: "This password reset link is invalid or has expired. Request a new one.",
			button: "Request new link",
			to: "/password/reset",
		};
	}
	if (route.query.type === "email_change") {
		return {
			text: "This email change link is invalid or has expired. Change your email again to get a new link.",
			button: "Change email",
			to: "/email/change",
		};
	}
	return {
		text: "This confirmation link is invalid or has expired. Sign in, or register again to get a new link.",
		button: "Sign In",
		to: "/login",
	};
});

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

// After a login, go on right away. A link error stays, so it can be read
watch(
	user,
	() => {
		if (user.value && !hasError.value) {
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
			<UiAlert type="success">
				{{ confirmedText }}
			</UiAlert>
			<UiButton to="/login" class="w-full"> Sign In </UiButton>
		</template>

		<template v-else-if="hasError">
			<UiAlert type="error">
				{{ linkError.text }}
			</UiAlert>
			<UiButton :to="linkError.to" class="w-full">
				{{ linkError.button }}
			</UiButton>
		</template>

		<p v-else-if="session" class="text-base text-gray-500">Signing you in...</p>

		<template v-else>
			<p class="text-base text-gray-950">You are not signed in.</p>
			<UiButton to="/login" class="w-full"> Sign In </UiButton>
		</template>
	</div>
</template>
