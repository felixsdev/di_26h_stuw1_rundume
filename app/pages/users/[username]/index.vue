<script setup lang="ts">
// Only for logged-in users, see app/middleware/auth.ts. Focus layout:
// ProfileView's action bar (Chat, friend button, Share) takes the bottom
// nav's place
definePageMeta({ middleware: "auth", layout: "focus" });

const route = useRoute();

// [username] matches a single route segment, so it is always a string
const username = () => route.params.username as string;

const { profile, error } = await useUserProfile(username);

throwIfNotFound(error);

useHead({
	title: () => profile.value?.username,
});
</script>

<template>
	<div>
		<!-- No space-y: its gap under the header row would add to the hero's
		     negative margin -->
		<!-- Back (to the map without in-app history, like /profile), the ⋯ menu
		     (Report, Block) on the right. Chat, friend button and Share sit in
		     ProfileView's action bar. No bell or profile button: they belong to
		     the main pages -->
		<NavHeader back="/" transparent :profile="false">
			<ProfileMenu v-if="profile && !profile.isMe" :profile="profile" />
		</NavHeader>
		<UiAlert v-if="error" type="error" class="mt-4">
			{{ apiErrorMessage(error) }}
		</UiAlert>
		<!-- -mt-17 undoes the page padding and the header row, so the
		     hero starts at the top, behind the fixed header (like activities) -->
		<ProfileView v-else-if="profile" :profile="profile" class="-mt-17" />
		<UiSkeleton v-else variant="hero" class="-mt-17" />
	</div>
</template>
