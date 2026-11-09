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
	const { data, error } = await supabase.auth.signUp({
		email: email.value,
		password: password.value,
		options: {
			// The link in the confirmation email leads back to /confirm
			emailRedirectTo: `${requestURL.origin}/confirm`,
		},
	});
	loading.value = false;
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
};
</script>

<template>
	<div class="space-y-4 px-4 py-6">
		<NavHeader title="Register" />

		<p
			v-if="emailSent"
			class="border border-gray-200 bg-gray-100 p-4 text-base text-gray-950"
		>
			Check your email and click the link to confirm your account.
		</p>

		<template v-else>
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
				autocomplete="new-password"
				class="block w-full border border-gray-200 border-b-gray-950 bg-gray-100 p-4 text-base text-gray-950 placeholder:text-gray-500 transition-colors duration-300 focus:border-gray-950 focus:bg-gray-50 focus:outline-gray-950"
			/>
			<PasswordRules :password="password" />
			<div
				v-if="errorMessage"
				class="border border-gray-200 bg-gray-100 p-4 text-base text-gray-950"
			>
				{{ errorMessage }}
			</div>
			<ButtonApp
				color="green"
				class="w-full"
				:disabled="loading || !email || !isStrongPassword(password)"
				@click="signUp"
			>
				{{ loading ? "Creating account..." : "Create Account" }}
			</ButtonApp>
		</template>

		<p class="text-sm text-gray-500">
			Already have an account?
			<NuxtLink to="/login" class="font-semibold text-gray-950">Sign in</NuxtLink>
		</p>
	</div>
</template>
