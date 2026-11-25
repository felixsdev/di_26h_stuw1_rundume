<script setup lang="ts">
// Only for logged-in users, see app/middleware/auth.ts
definePageMeta({ middleware: "auth" });

const route = useRoute();

// [username] matches a single route segment, so it is always a string
const username = () => route.params.username as string;

const { profile, error } = await useUserProfile(username);

throwIfNotFound(error, "User not found");

useHead({
	title: () => profile.value?.username,
});
</script>

<template>
	<!-- No space-y: its gap under the header row would add to the hero's
	     negative margin -->
	<div>
		<!-- Share and settings sit in ProfileView -->
		<NavHeader back="/calendar" transparent />
		<UiAlert v-if="error" type="error" class="mt-4">
			{{ apiErrorMessage(error) }}
		</UiAlert>
		<!-- -mt-17 undoes the page padding and the header row, so the
		     hero starts at the top, behind the fixed header (like activities) -->
		<ProfileView v-else-if="profile" :profile="profile" class="-mt-17" />
		<UiSkeleton v-else variant="hero" class="-mt-17" />
	</div>
</template>
