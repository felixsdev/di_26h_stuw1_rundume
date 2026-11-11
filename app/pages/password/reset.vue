<script setup lang="ts">
useHead({
	title: "Reset password",
});

const supabase = useSupabaseClient();
const user = useSupabaseUser();
const email = ref("");
const loading = ref(false);
const errorMessage = ref("");
const sent = ref(false);

const requestResetPassword = async () => {
	loading.value = true;
	errorMessage.value = "";
	try {
		// The email links to /auth/confirm (email template), which always
		// continues to /password/update
		const { error } = await supabase.auth.resetPasswordForEmail(email.value);
		if (error) throw error;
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
		<NavHeader title="Reset password" :back="user ? '/profile' : '/login'" />
		<UiAlert v-if="sent" type="success">
			Check your inbox: we sent a link to {{ email }} to set a new password.
		</UiAlert>
		<form v-else class="space-y-4" @submit.prevent="requestResetPassword">
			<p class="text-sm text-gray-500">
				Enter your email and we will send you a link to set a new password.
			</p>
			<UiInput
				v-model="email"
				type="email"
				placeholder="Email"
				autocomplete="email"
				required
			/>
			<UiAlert v-if="errorMessage" type="error">
				{{ errorMessage }}
			</UiAlert>
			<UiButton class="w-full" :disabled="loading" type="submit">
				{{ loading ? "Sending..." : "Send reset link" }}
			</UiButton>
		</form>
	</div>
</template>
