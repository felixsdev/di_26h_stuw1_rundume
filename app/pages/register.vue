<script setup lang="ts">
useHead({
	title: "Register",
});

const { signUp } = useAuth();
const email = ref("");
const password = ref("");
const errorMessage = ref("");
const emailSent = ref(false);

async function register() {
	errorMessage.value = "";
	try {
		// Without a session yet, Supabase sent a confirmation email first
		if (await signUp(email.value, password.value)) {
			emailSent.value = true;
			return;
		}
		// New users go on to /onboarding (onboarding.global.ts)
		await navigateTo("/");
	} catch (error) {
		errorMessage.value = apiErrorMessage(error);
	}
}
</script>

<template>
	<div class="space-y-4">
		<NavHeader title="Register" />

		<UiAlert v-if="emailSent" type="success">
			Check your email and click the link to confirm your account.
		</UiAlert>

		<form v-else class="space-y-4" @submit.prevent="register">
			<UiInput
				v-model="email"
				label="Email"
				type="email"
				autocomplete="email"
				required
			/>
			<UiInput
				v-model="password"
				label="Password"
				type="password"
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
				:disabled="!isStrongPassword(password)"
				type="submit"
			>
				Create account
			</UiButton>
		</form>

		<p class="text-sm text-gray-500">
			Already have an account?
			<NuxtLink to="/login" class="font-semibold text-gray-950">
				Sign in
			</NuxtLink>
		</p>
	</div>
</template>
