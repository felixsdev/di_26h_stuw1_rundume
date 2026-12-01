<script setup lang="ts">
useHead({
	title: "Sign in",
});

const { signIn } = useAuth();
const email = ref("");
const password = ref("");
const errorMessage = ref("");
const loading = ref(false);

const login = async () => {
	errorMessage.value = "";
	loading.value = true;
	try {
		await signIn(email.value, password.value);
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
		<NavHeader close="/" title="Sign in" />

		<form class="space-y-4" @submit.prevent="login">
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
					autocomplete="current-password"
					required
				/>
			</UiFieldGroup>
			<UiActionBar>
				<UiAlert v-if="errorMessage" type="error">
					{{ errorMessage }}
				</UiAlert>
				<UiButton
					variant="primary"
					class="w-full"
					type="submit"
					:disabled="loading"
				>
					{{ loading ? "Signing in..." : "Sign in" }}
				</UiButton>
			</UiActionBar>
		</form>
		<p class="text-base text-muted">
			No account yet?
			<NuxtLink
				to="/onboarding?step=register"
				class="font-bold text-ink underline"
			>
				Create account
			</NuxtLink>
		</p>
		<p class="text-base text-muted">
			<NuxtLink to="/password/reset" class="font-bold text-ink underline">
				Forgot password?
			</NuxtLink>
		</p>
	</div>
</template>
