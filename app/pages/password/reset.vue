<script setup lang="ts">
const { t } = useI18n();
useHead({
	title: () => t("password.resetTitle"),
});

const { user, requestPasswordReset } = useAuth();
const email = ref("");
const sent = ref(false);
const { run, pending, error } = useAction();

const sendLink = () =>
	run(async () => {
		await requestPasswordReset(email.value);
		sent.value = true;
	});
</script>

<template>
	<div class="space-y-4">
		<NavHeader
			:close="user ? '/settings' : '/login'"
			:title="$t('password.resetTitle')"
			:profile="false"
		/>
		<UiAlert v-if="sent" type="success">
			{{ $t("password.resetSent", { email }) }}
		</UiAlert>
		<form v-else class="space-y-4" @submit.prevent="sendLink">
			<p class="text-base text-muted">
				{{ $t("password.resetIntro") }}
			</p>
			<UiInput
				v-model="email"
				:label="$t('common.email')"
				type="email"
				autocomplete="email"
				required
			/>
			<UiActionBar>
				<UiAlert v-if="error" type="error">
					{{ error }}
				</UiAlert>
				<UiButton
					variant="success"
					class="w-full"
					type="submit"
					:disabled="pending"
				>
					{{ pending ? $t("common.sending") : $t("password.sendResetLink") }}
				</UiButton>
			</UiActionBar>
		</form>
	</div>
</template>
