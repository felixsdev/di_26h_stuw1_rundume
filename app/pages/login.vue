<script setup lang="ts">
useHead({
	title: "Sign in",
});

const { signIn } = useAuth();
const email = ref("");
const password = ref("");
const errorMessage = ref("");

async function login() {
	errorMessage.value = "";
	try {
		await signIn(email.value, password.value);
		// New users go on to /onboarding (onboarding.global.ts)
		await navigateTo("/");
	} catch (error) {
		errorMessage.value = apiErrorMessage(error);
	}
}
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
			<UiButton class="w-full" type="submit">Sign in</UiButton>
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
