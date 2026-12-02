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
		<NavHeader close="/settings" title="Change email" :profile="false" />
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
				<UiAlert v-if="error" type="error">
					{{ error }}
				</UiAlert>
				<UiButton
					variant="success"
					class="w-full"
					type="submit"
					:disabled="pending"
				>
					{{ pending ? "Sending..." : "Send confirmation link" }}
				</UiButton>
			</UiActionBar>
		</form>
	</div>
</template>
