<script setup lang="ts">
const supabase = useSupabaseClient();
const user = useSupabaseUser();
const loading = ref(false);

const signOut = async () => {
	loading.value = true;
	const { error } = await supabase.auth.signOut({ scope: "local" });
	loading.value = false;
	if (error) {
		console.log(error);
		return;
	}
	return navigateTo("/login");
};
</script>

<template>
	<ButtonApp
		v-if="user"
		color="red"
		class="w-full"
		:disabled="loading"
		@click="signOut"
	>
		{{ loading ? "Logging out..." : "Logout" }}
	</ButtonApp>
</template>
