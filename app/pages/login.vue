<script setup lang="ts">
const { t } = useI18n();
useHead({
	title: () => t("common.signIn"),
});

const { signIn, takeReturn } = useAuth();
const { adoptAccountLanguage } = useLanguage();
const email = ref("");
const password = ref("");
const { run, pending, error } = useAction();

const login = () =>
	run(async () => {
		await signIn(email.value, password.value);
		// The account's language wins over this device's (useLanguage.ts)
		await adoptAccountLanguage();
		// Back to the page that needed the login (e.g. a shared link), else
		// home. New users go on to /onboarding (onboarding.global.ts)
		await navigateTo(takeReturn());
	});
</script>
<template>
	<div class="space-y-4">
		<NavHeader close="/" :title="$t('common.signIn')" :profile="false" />

		<form class="space-y-4" @submit.prevent="login">
			<UiFieldGroup>
				<UiInput
					v-model="email"
					:label="$t('common.email')"
					type="email"
					autocomplete="email"
					required
				/>
				<UiInput
					v-model="password"
					:label="$t('common.password')"
					type="password"
					autocomplete="current-password"
					required
				/>
			</UiFieldGroup>
			<UiActionBar>
				<UiAlert v-if="error" type="error">
					{{ error }}
				</UiAlert>
				<UiButton
					variant="primary"
					class="w-full"
					type="submit"
					:disabled="pending"
				>
					{{ pending ? $t("login.signingIn") : $t("common.signIn") }}
				</UiButton>
			</UiActionBar>
		</form>
		<p class="text-base text-muted">
			{{ $t("login.noAccount") }}
			<NuxtLink
				to="/onboarding?step=register"
				class="inline-flex min-h-11 items-center font-bold text-ink underline"
			>
				{{ $t("login.createAccount") }}
			</NuxtLink>
		</p>
		<p class="text-base text-muted">
			<NuxtLink
				to="/password/reset"
				class="inline-flex min-h-11 items-center font-bold text-ink underline"
			>
				{{ $t("login.forgotPassword") }}
			</NuxtLink>
		</p>
	</div>
</template>
