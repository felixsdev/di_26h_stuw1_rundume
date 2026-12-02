<script setup lang="ts">
useHead({
	title: "Reset password",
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
			title="Reset password"
			:profile="false"
		/>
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
				<UiAlert v-if="error" type="error">
					{{ error }}
				</UiAlert>
				<UiButton
					variant="success"
					class="w-full"
					type="submit"
					:disabled="pending"
				>
					{{ pending ? "Sending..." : "Send reset link" }}
				</UiButton>
			</UiActionBar>
		</form>
	</div>
</template>
