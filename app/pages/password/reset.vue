<script setup lang="ts">
useHead({
	title: "Reset password",
});

const { user, requestPasswordReset } = useAuth();
const email = ref("");
const errorMessage = ref("");
const sent = ref(false);
const loading = ref(false);

const sendLink = async () => {
	errorMessage.value = "";
	loading.value = true;
	try {
		await requestPasswordReset(email.value);
		sent.value = true;
	} catch (error) {
		errorMessage.value = apiErrorMessage(error);
	} finally {
		loading.value = false;
	}
};
</script>

<template>
	<div class="space-y-4">
		<NavHeader :close="user ? '/settings' : '/login'" />
		<UiPageTitle title="Reset password" />
		<UiAlert v-if="sent" type="success">
			Check your inbox: we sent a link to {{ email }} to set a new password.
		</UiAlert>
		<form v-else class="space-y-4" @submit.prevent="sendLink">
			<p class="text-base text-muted">
				Enter your email and we will send you a link to set a new password.
			</p>
			<UiInput
				v-model="email"
				label="Email"
				type="email"
				autocomplete="email"
				required
			/>
			<UiActionBar>
				<UiAlert v-if="errorMessage" type="error">
					{{ errorMessage }}
				</UiAlert>
				<UiButton
					variant="primary"
					class="w-full shadow-lg"
					type="submit"
					:disabled="loading"
				>
					{{ loading ? "Sending..." : "Send reset link" }}
				</UiButton>
			</UiActionBar>
		</form>
	</div>
</template>
