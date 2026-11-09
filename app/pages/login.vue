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

		<input
			v-model="email"
			type="email"
			placeholder="Email"
			class="block w-full border border-gray-200 border-b-gray-950 bg-gray-100 p-4 text-base text-gray-950 placeholder:text-gray-500 transition-colors duration-300 focus:border-gray-950 focus:bg-gray-50 focus:outline-gray-950"
		/>
		<input
			v-model="password"
			type="password"
			placeholder="Password"
			class="block w-full border border-gray-200 border-b-gray-950 bg-gray-100 p-4 text-base text-gray-950 placeholder:text-gray-500 transition-colors duration-300 focus:border-gray-950 focus:bg-gray-50 focus:outline-gray-950"
		/>
		<div
			v-if="errorMessage"
			class="border border-red-700 bg-red-100 p-4 text-base text-red-700"
		>
			{{ errorMessage }}
		</div>
		<ButtonApp
			class="w-full"
			:disabled="loading"
			@click="signInWithPassword"
		>
			{{ loading ? "Signing in..." : "Sign In" }}
		</ButtonApp>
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
