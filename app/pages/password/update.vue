<script setup lang="ts">
useHead({
	title: "Set new password",
});

// Landing page of the reset email (recovery session, no current password).
// Logged-in users change their password on /password/change instead.

const supabase = useSupabaseClient();
// Set by /auth/confirm after the reset link was verified
const user = useSupabaseUser();
const newPassword = ref("");
const loading = ref(false);
const errorMessage = ref("");
const updated = ref(false);

const updateUserPassword = async () => {
	loading.value = true;
	errorMessage.value = "";
	const { error } = await supabase.auth.updateUser({
		password: newPassword.value,
	});
	loading.value = false;
	if (error) {
		errorMessage.value = error.message;
		return;
	}
	newPassword.value = "";
	updated.value = true;
};
</script>

<template>
	<main class="space-y-4 px-4 py-6">
		<NavHeader title="Set new password" :back="user ? '/profile' : '/login'" />
		<div
			v-if="updated"
			class="border border-gray-200 bg-gray-100 p-4 text-base text-gray-950"
		>
			Your password has been updated.
		</div>
		<template v-else-if="!user">
			<p
				class="border border-red-700 bg-red-100 p-4 text-base text-red-700"
			>
				This link has expired, request a new one.
			</p>
			<ButtonApp to="/password/reset" class="w-full">
				Request new link
			</ButtonApp>
		</template>
		<template v-else>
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
				class="border border-red-700 bg-red-100 p-4 text-base text-red-700"
			>
				{{ errorMessage }}
			</div>
			<ButtonApp
				color="orange"
				class="w-full"
				:disabled="loading || !isStrongPassword(newPassword)"
				@click="updateUserPassword"
			>
				{{ loading ? "Saving..." : "Save new password" }}
			</ButtonApp>
		</template>
	</main>
</template>
