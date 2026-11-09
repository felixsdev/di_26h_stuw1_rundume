<script setup lang="ts">
useHead({
	title: "Change password",
});

// Logged-in only. Supabase ignores current_password unless the Auth server
// has GOTRUE_SECURITY_UPDATE_PASSWORD_REQUIRE_CURRENT_PASSWORD enabled, so we
// first verify it by signing in again with the user's email
const supabase = useSupabaseClient();
const user = useSupabaseUser();
const currentPassword = ref("");
const newPassword = ref("");
const loading = ref(false);
const errorMessage = ref("");
const updated = ref(false);

const changePassword = async () => {
	loading.value = true;
	errorMessage.value = "";

	const email = user.value?.email;
	if (!email) {
		loading.value = false;
		errorMessage.value = "No email found for this account.";
		return;
	}
	const { error: signInError } = await supabase.auth.signInWithPassword({
		email,
		password: currentPassword.value,
	});
	if (signInError) {
		loading.value = false;
		errorMessage.value = "Current password is incorrect.";
		return;
	}

	const { error } = await supabase.auth.updateUser({
		password: newPassword.value,
		current_password: currentPassword.value,
	});
	loading.value = false;
	if (error) {
		errorMessage.value = error.message;
		return;
	}
	currentPassword.value = "";
	newPassword.value = "";
	updated.value = true;
};
</script>

<template>
	<main class="space-y-4 px-4 py-6">
		<NavHeader title="Change password" back="/profile" />
		<div
			v-if="updated"
			class="border border-gray-200 bg-gray-100 p-4 text-base text-gray-950"
		>
			Your password has been updated.
		</div>
		<template v-else>
			<input
				v-model="currentPassword"
				type="password"
				placeholder="Current password"
				autocomplete="current-password"
				class="block w-full border border-gray-200 border-b-gray-950 bg-gray-100 p-4 text-base text-gray-950 placeholder:text-gray-500 transition-colors duration-300 focus:border-gray-950 focus:bg-gray-50 focus:outline-gray-950"
			/>
			<input
				v-model="newPassword"
				type="password"
				placeholder="New password"
				autocomplete="new-password"
				class="block w-full border border-gray-200 border-b-gray-950 bg-gray-100 p-4 text-base text-gray-950 placeholder:text-gray-500 transition-colors duration-300 focus:border-gray-950 focus:bg-gray-50 focus:outline-gray-950"
			/>
			<PasswordRules :password="newPassword" />
			<div
				v-if="errorMessage"
				class="border border-gray-200 bg-gray-100 p-4 text-base text-gray-950"
			>
				{{ errorMessage }}
			</div>
			<ButtonApp
				color="orange"
				class="w-full"
				:disabled="loading || !currentPassword || !isStrongPassword(newPassword)"
				@click="changePassword"
			>
				{{ loading ? "Saving..." : "Save new password" }}
			</ButtonApp>
		</template>
	</main>
</template>
