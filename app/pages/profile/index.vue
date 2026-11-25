<script setup lang="ts">
// Only for logged-in users, see app/middleware/auth.ts
definePageMeta({ middleware: "auth" });

useHead({
	title: "Profile",
});

// The own profile as others see it; settings are behind the button in ProfileView
const { profile, error } = await usePublicProfile();
</script>

<template>
	<div class="space-y-4">
		<!-- Only the profile button: without back or filters the header row
		     takes no space. Share and settings sit in ProfileView -->
		<NavHeader />
		<UiAlert v-if="error" type="error">
			{{ apiErrorMessage(error) }}
		</UiAlert>
		<!-- -mt-6 undoes the page padding, so the hero starts at the top -->
		<ProfileView v-else-if="profile" :profile="profile" class="-mt-6" />
		<UiSkeleton v-else variant="hero" class="-mt-6" />
	</div>
</template>
