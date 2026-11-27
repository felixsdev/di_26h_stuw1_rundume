<script setup lang="ts">
// Only for logged-in users, see app/middleware/auth.ts
// No bottom nav (focus layout): ProfileView's action bar sits there instead
definePageMeta({ middleware: "auth", layout: "focus" });

useHead({
	title: "Profile",
});

// The own profile as others see it; settings are behind the button in ProfileView
const { profile, error } = await usePublicProfile();
</script>

<template>
	<div>
		<!-- No space-y: its gap under the header row would add to the hero's
		     negative margin -->
		<!-- Back (to the map without in-app history). Edit and settings sit in
		     ProfileView's action bar -->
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
