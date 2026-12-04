<script setup lang="ts">
// Only for logged-in users, see app/middleware/auth.ts
definePageMeta({ middleware: "auth" });

const { t } = useI18n();
useHead({
	title: () => t("confirm.changeEmail"),
});

// Logged-in only. The email changes once the link sent to the new address
// is opened (useAuth.ts)
const { user, changeEmail } = useAuth();
const newEmail = ref("");
const sent = ref(false);
const { run, pending, error } = useAction();

const sendLink = () =>
	run(async () => {
		await changeEmail(newEmail.value);
		sent.value = true;
	});
</script>

<template>
	<div class="space-y-4">
		<NavHeader
			close="/settings"
			:title="$t('confirm.changeEmail')"
			:profile="false"
		/>
		<template v-if="sent">
			<UiAlert type="success">
				{{ $t("email.sent", { email: newEmail }) }}
			</UiAlert>
			<UiActionBar>
				<UiButton to="/settings" variant="primary" class="w-full">
					{{ $t("email.backToSettings") }}
				</UiButton>
			</UiActionBar>
		</template>
		<form v-else class="space-y-4" @submit.prevent="sendLink">
			<p class="text-base text-muted">
				{{ $t("email.current", { email: user?.email }) }}
			</p>
			<UiInput
				v-model="newEmail"
				:label="$t('email.new')"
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
					{{ pending ? $t("common.sending") : $t("email.sendLink") }}
				</UiButton>
			</UiActionBar>
		</form>
	</div>
</template>
