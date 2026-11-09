<script setup lang="ts">
const supabase = useSupabaseClient();
const user = useSupabaseUser();
const loading = ref(false);

const signOut = async () => {
	loading.value = true;
	try {
		const { error } = await supabase.auth.signOut({ scope: "local" });
		// With scope "local" the session is cleared even on error (only revoking the
		// refresh token on the server failed), so the user is logged out either way
		if (error) console.error(error);
	} finally {
		loading.value = false;
	}
	return navigateTo("/login");
};
</script>

<template>
	<UiButton
		v-if="user"
		color="red"
		class="w-full"
		:disabled="loading"
		@click="signOut"
	>
		{{ loading ? "Logging out..." : "Logout" }}
	</UiButton>
</template>
