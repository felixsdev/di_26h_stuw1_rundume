<script setup lang="ts">
const supabase = useSupabaseClient();
const email = ref("");
const password = ref("");
const loading = ref(false);
const errorMessage = ref("");

useHead({
	title: "Sign in",
});

const signInWithPassword = async () => {
	loading.value = true;
	errorMessage.value = "";
	const { error } = await supabase.auth.signInWithPassword({
		email: email.value,
		password: password.value,
	});
	loading.value = false;
	if (error) {
		errorMessage.value = error.message;
		return;
	}
	return navigateTo("/confirm");
};
</script>
<template>
	<div class="space-y-4 px-4 py-6">
		<NavHeader title="Sign in" />

		<UiInput
			v-model="email"
			type="email"
			placeholder="Email"
		/>
		<UiInput
			v-model="password"
			type="password"
			placeholder="Password"
		/>
		<UiAlert v-if="errorMessage" type="error">
			{{ errorMessage }}
		</UiAlert>
		<UiButton
			class="w-full"
			:disabled="loading"
			@click="signInWithPassword"
		>
			{{ loading ? "Signing in..." : "Sign In" }}
		</UiButton>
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
