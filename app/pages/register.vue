<script setup lang="ts">
useHead({
	title: "Register",
});

const { signUp } = useAuth();
const email = ref("");
const password = ref("");
const errorMessage = ref("");
const emailSent = ref(false);
const loading = ref(false);

const register = async () => {
	errorMessage.value = "";
	loading.value = true;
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
	} finally {
		loading.value = false;
	}
};
</script>

<template>
	<div class="space-y-4">
		<NavHeader />
		<UiPageTitle title="Register" />

		<UiAlert v-if="emailSent" type="success">
			Check your email and click the link to confirm your account.
		</UiAlert>

		<form v-else class="space-y-4" @submit.prevent="register">
			<UiFieldGroup>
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
			</UiFieldGroup>
			<AuthPasswordRules :password="password" />
			<UiActionBar>
				<UiAlert v-if="errorMessage" type="error">
					{{ errorMessage }}
				</UiAlert>
				<UiButton
					variant="success"
					class="w-full"
					:disabled="loading || !isStrongPassword(password)"
					type="submit"
				>
					{{ loading ? "Creating..." : "Create account" }}
				</UiButton>
			</UiActionBar>
		</form>

		<p class="text-base text-muted">
			Already have an account?
			<NuxtLink to="/login" class="font-bold text-ink underline">
				Sign in
			</NuxtLink>
		</p>
	</div>
</template>
