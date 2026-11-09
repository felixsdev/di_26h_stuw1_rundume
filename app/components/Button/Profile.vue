<script setup lang="ts">
const user = useSupabaseUser();
</script>

<template>
	<ButtonApp v-if="user" to="/profile">
		<Icon name="lucide:circle-user-round" class="size-4" />
		<span>Profile</span>
	</ButtonApp>
</template>
