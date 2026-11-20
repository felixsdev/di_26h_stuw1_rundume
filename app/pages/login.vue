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
		<NavHeader title="Sign in" />

		<form class="space-y-4" @submit.prevent="login">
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
			<UiAlert v-if="errorMessage" type="error">
				{{ errorMessage }}
			</UiAlert>
			<UiButton class="w-full" type="submit" :disabled="loading">
				{{ loading ? "Signing in..." : "Sign in" }}
			</UiButton>
		</form>
		<p class="text-sm text-gray-500">
			No account yet?
			<NuxtLink to="/register" class="font-semibold text-gray-950">
				Create account
			</NuxtLink>
		</p>
		<p class="text-sm text-gray-500">
			<NuxtLink to="/password/reset" class="font-semibold text-gray-950">
				Forgot password?
			</NuxtLink>
		</p>
	</div>
</template>
