<script setup lang="ts">
useHead({
	title: "Change email",
});

// Logged-in only. Supabase sends a link to the new address only
// ("Secure email change" is off in the dashboard). The email changes once
// that link is opened, see /auth/confirm (type=email_change).
const supabase = useSupabaseClient();
const user = useSupabaseUser();
const newEmail = ref("");
const loading = ref(false);
const errorMessage = ref("");
const sent = ref(false);

const changeEmail = async () => {
	loading.value = true;
	errorMessage.value = "";
	try {
		const { error } = await supabase.auth.updateUser({ email: newEmail.value });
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
		<NavHeader title="Change email" back="/profile" />
		<UiAlert v-if="sent" type="success">
			Check your inbox: we sent a link to {{ newEmail }} to confirm your new
			email. After confirming, sign in with the new address.
		</UiAlert>
		<form v-else class="space-y-4" @submit.prevent="changeEmail">
			<p class="text-sm text-gray-500">Current email: {{ user?.email }}</p>
			<UiInput
				v-model="newEmail"
				type="email"
				placeholder="New email"
				autocomplete="email"
				required
			/>
			<UiAlert v-if="errorMessage" type="error">
				{{ errorMessage }}
			</UiAlert>
			<UiButton color="orange" class="w-full" :disabled="loading" type="submit">
				{{ loading ? "Sending..." : "Send confirmation link" }}
			</UiButton>
		</form>
	</div>
</template>
