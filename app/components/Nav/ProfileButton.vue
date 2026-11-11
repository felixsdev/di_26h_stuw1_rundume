<script setup lang="ts">
// Profile when signed in, otherwise Sign in (not on /login itself)
const user = useSupabaseUser();
const route = useRoute();
</script>

<template>
	<UiButton v-if="user" to="/profile">
		<Icon name="lucide:circle-user-round" class="size-4" />
		<span>Profile</span>
	</UiButton>
	<UiButton v-else-if="route.path !== '/login'" to="/login">
		<Icon name="lucide:log-in" class="size-4" />
		<span>Sign in</span>
	</UiButton>
</template>
