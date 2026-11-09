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
// Own origin (works on server and client), e.g. http://localhost:3000
const { origin } = useRequestURL();

const changeEmail = async () => {
	loading.value = true;
	errorMessage.value = "";
	const { error } = await supabase.auth.updateUser(
		{ email: newEmail.value },
		{ emailRedirectTo: `${origin}/profile` },
	);
	loading.value = false;
	if (error) {
		errorMessage.value = error.message;
		return;
	}
	sent.value = true;
};
</script>

<template>
	<div class="space-y-4">
		<NavHeader title="Change email" back="/profile" />
		<UiAlert v-if="sent" type="success">
			Check your inbox: we sent a link to {{ newEmail }} to confirm your new
			email.
		</UiAlert>
		<form v-else class="space-y-4" @submit.prevent="changeEmail">
			<p class="text-sm text-gray-500">
				Current email: {{ user?.email }}
			</p>
			<UiInput
				v-model="newEmail"
				type="email"
				placeholder="New email"
				autocomplete="email"
			/>
			<UiAlert v-if="errorMessage" type="error">
				{{ errorMessage }}
			</UiAlert>
			<UiButton
				color="orange"
				class="w-full"
				:disabled="loading || !newEmail"
				type="submit"
			>
				{{ loading ? "Sending..." : "Send confirmation link" }}
			</UiButton>
		</form>
	</div>
</template>
