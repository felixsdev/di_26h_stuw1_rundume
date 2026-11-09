<script setup lang="ts">
const supabase = useSupabaseClient();
const requestURL = useRequestURL();
const email = ref("");
const password = ref("");
const loading = ref(false);
const errorMessage = ref("");
const emailSent = ref(false);

useHead({
	title: "Register",
});

const signUp = async () => {
	loading.value = true;
	errorMessage.value = "";
	try {
		const { data, error } = await supabase.auth.signUp({
			email: email.value,
			password: password.value,
			options: {
				// The link in the confirmation email leads back to /confirm
				emailRedirectTo: `${requestURL.origin}/confirm`,
			},
		});
		if (error) {
			errorMessage.value = error.message;
			return;
		}
		// No session yet means Supabase sent a confirmation email first
		if (!data.session) {
			emailSent.value = true;
			return;
		}
		return navigateTo("/confirm");
	} finally {
		loading.value = false;
	}
};
</script>

<template>
	<div class="space-y-4">
		<NavHeader title="Register" />

		<UiAlert v-if="emailSent" type="success">
			Check your email and click the link to confirm your account.
		</UiAlert>

		<form v-else class="space-y-4" @submit.prevent="signUp">
			<UiInput
				v-model="email"
				type="email"
				placeholder="Email"
				autocomplete="email"
				required
			/>
			<UiInput
				v-model="password"
				type="password"
				placeholder="Password"
				autocomplete="new-password"
				required
			/>
			<AuthPasswordRules :password="password" />
			<UiAlert v-if="errorMessage" type="error">
				{{ errorMessage }}
			</UiAlert>
			<UiButton
				color="green"
				class="w-full"
				:disabled="loading || !isStrongPassword(password)"
				type="submit"
			>
				{{ loading ? "Creating account..." : "Create Account" }}
			</UiButton>
		</form>

		<p class="text-sm text-gray-500">
			Already have an account?
			<NuxtLink to="/login" class="font-semibold text-gray-950"
				>Sign in</NuxtLink
			>
		</p>
	</div>
</template>
