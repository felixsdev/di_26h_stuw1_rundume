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

// The link signed the user in, maybe on a new device: the account's
// language wins, like after a login (useLanguage.ts, never throws)
const { user } = useAuth();
const { adoptAccountLanguage } = useLanguage();
onMounted(() => {
	if (isConfirmed.value && user.value) adoptAccountLanguage();
});

// Text and next step for the invalid link, per email type
const { t } = useI18n();
const linkError = computed(() => {
	if (route.query.type === "recovery") {
		return {
			text: t("confirm.recoveryInvalid"),
			button: t("confirm.requestNewLink"),
			to: "/password/reset",
		};
	}
	if (route.query.type === "email_change") {
		return {
			text: t("confirm.emailChangeInvalid"),
			button: t("confirm.changeEmail"),
			to: "/email/change",
		};
	}
	return {
		text: t("confirm.signupInvalid"),
		button: t("common.signIn"),
		to: "/login",
	};
});

const title = computed(() =>
	isConfirmed.value ? t("confirm.confirmed") : t("confirm.invalid"),
);

useHead({
	title,
});
</script>

<template>
	<div class="space-y-4">
		<NavHeader :title="title" />

		<template v-if="isConfirmed">
			<UiAlert type="success">{{ $t("confirm.emailChanged") }}</UiAlert>
			<UiActionBar>
				<UiButton to="/settings" variant="primary" class="w-full">
					{{ $t("common.continue") }}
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
