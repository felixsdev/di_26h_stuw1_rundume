<script setup lang="ts">
// Only for logged-in users, see app/middleware/auth.ts
definePageMeta({ middleware: "auth" });

useHead({
	title: "Change email",
});

// Logged-in only. The email changes once the link sent to the new address
// is opened (useAuth.ts)
const { user, changeEmail } = useAuth();
const newEmail = ref("");
const errorMessage = ref("");
const sent = ref(false);
const loading = ref(false);

const sendLink = async () => {
	errorMessage.value = "";
	loading.value = true;
	try {
		await changeEmail(newEmail.value);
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
		<NavHeader close="/settings" title="Change email" />
		<template v-if="sent">
			<UiAlert type="success">
				Check your inbox: we sent a link to {{ newEmail }} to confirm your new
				email. After confirming, sign in with the new address.
			</UiAlert>
			<UiActionBar>
				<UiButton to="/settings" variant="primary" class="w-full">
					Back to settings
				</UiButton>
			</UiActionBar>
		</template>
		<form v-else class="space-y-4" @submit.prevent="sendLink">
			<p class="text-base text-muted">Current email: {{ user?.email }}</p>
			<UiInput
				v-model="newEmail"
				label="New email"
				type="email"
				autocomplete="email"
				required
			/>
			<UiActionBar>
				<UiAlert v-if="errorMessage" type="error">
					{{ errorMessage }}
				</UiAlert>
				<UiButton
					variant="success"
					class="w-full"
					type="submit"
					:disabled="loading"
				>
					{{ loading ? "Sending..." : "Send confirmation link" }}
				</UiButton>
			</UiActionBar>
		</form>
	</div>
</template>
