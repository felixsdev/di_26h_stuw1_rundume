<script setup lang="ts">
// Landing page of the email links once /auth/confirm has checked them:
// ?confirmed=true after an email change (signed in by the link), or
// ?error=invalid-link, plus the email `type`. Signup and password reset links
// go straight on, so without either there is nothing to show here
const route = useRoute();

const isConfirmed = computed(() => route.query.confirmed === "true");
const hasError = computed(() => route.query.error === "invalid-link");

if (!isConfirmed.value && !hasError.value) {
	await navigateTo("/", { replace: true });
}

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
			<UiAlert type="success"> Your email address has been changed. </UiAlert>
			<UiActionBar>
				<UiButton to="/settings" variant="primary" class="w-full">
					Continue
				</UiButton>
			</UiActionBar>
		</template>

		<template v-else-if="hasError">
			<UiAlert type="error">
				{{ linkError.text }}
			</UiAlert>
			<UiActionBar>
				<UiButton :to="linkError.to" variant="primary" class="w-full">
					{{ linkError.button }}
				</UiButton>
			</UiActionBar>
		</template>
	</div>
</template>
