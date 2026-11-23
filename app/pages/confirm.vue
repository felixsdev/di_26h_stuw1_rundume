<script setup lang="ts">
// Landing page of the email links once /auth/confirm has checked them (signed
// out again, except for password resets): ?confirmed=true or
// ?error=invalid-link, plus the email `type`. Sign-in goes straight to the
// saved page (login.vue), so without either there is nothing to show here
const route = useRoute();

const isConfirmed = computed(() => route.query.confirmed === "true");
const hasError = computed(() => route.query.error === "invalid-link");

if (!isConfirmed.value && !hasError.value) {
	await navigateTo("/", { replace: true });
}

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
		button: "Sign in",
		to: "/login",
	};
});

const title = computed(() =>
	isConfirmed.value ? "Successfully confirmed!" : "Link not valid",
);

useHead({
	title,
});
</script>

<template>
	<div class="space-y-4">
		<NavHeader />
		<UiPageTitle :title="title" />

		<template v-if="isConfirmed">
			<UiAlert type="success">
				{{ confirmedText }}
			</UiAlert>
			<UiActionBar>
				<UiButton to="/login" variant="primary" class="w-full shadow-lg">
					Sign in
				</UiButton>
			</UiActionBar>
		</template>

		<template v-else-if="hasError">
			<UiAlert type="error">
				{{ linkError.text }}
			</UiAlert>
			<UiActionBar>
				<UiButton :to="linkError.to" variant="primary" class="w-full shadow-lg">
					{{ linkError.button }}
				</UiButton>
			</UiActionBar>
		</template>
	</div>
</template>
