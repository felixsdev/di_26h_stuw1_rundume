<script setup lang="ts">
useHead({
	title: "Reset password",
});

const supabase = useSupabaseClient();
const user = useSupabaseUser();
const email = ref("");
const loading = ref(false);
const errorMessage = ref("");
const sent = ref(false);
// Own origin (works on server and client), e.g. http://localhost:3000
const { origin } = useRequestURL();

const requestResetPassword = async () => {
	loading.value = true;
	errorMessage.value = "";
	const { error } = await supabase.auth.resetPasswordForEmail(email.value, {
		redirectTo: `${origin}/password/update`,
	});
	loading.value = false;
	if (error) {
		errorMessage.value = error.message;
		return;
	}
	sent.value = true;
};
</script>

<template>
	<main class="space-y-4 px-4 py-6">
		<NavHeader title="Reset password" :back="user ? '/profile' : '/login'" />
		<div
			v-if="sent"
			class="border border-gray-200 bg-gray-100 p-4 text-base text-gray-950"
		>
			Check your inbox: we sent a link to {{ email }} to set a new password.
		</div>
		<template v-else>
			<p class="text-sm text-gray-500">
				Enter your email and we will send you a link to set a new password.
			</p>
			<input
				v-model="email"
				type="email"
				placeholder="Email"
				class="block w-full border border-gray-200 border-b-gray-950 bg-gray-100 p-4 text-base text-gray-950 placeholder:text-gray-500 transition-colors duration-300 focus:border-gray-950 focus:bg-gray-50 focus:outline-gray-950"
			/>
			<div
				v-if="errorMessage"
				class="border border-gray-200 bg-gray-100 p-4 text-base text-gray-950"
			>
				{{ errorMessage }}
			</div>
			<ButtonApp
				class="w-full"
				:disabled="loading || !email"
				@click="requestResetPassword"
			>
				{{ loading ? "Sending..." : "Send reset link" }}
			</ButtonApp>
		</template>
	</main>
</template>
