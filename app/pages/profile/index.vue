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
	<!-- No space-y: its gap under the header row would add to the hero's
	     negative margin -->
	<div>
		<!-- Back (to the map without in-app history) and the profile button.
		     Share and settings sit in ProfileView -->
		<NavHeader back="/" transparent />
		<UiAlert v-if="error" type="error" class="mt-4">
			{{ apiErrorMessage(error) }}
		</UiAlert>
		<!-- -mt-17 undoes the page padding and the header row, so the
		     hero starts at the top, behind the fixed header (like /users/:username) -->
		<ProfileView v-else-if="profile" :profile="profile" class="-mt-17" />
		<UiSkeleton v-else variant="hero" class="-mt-17" />
	</div>
</template>
