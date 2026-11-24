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
		<!-- On the own profile the gear takes the profile button's spot -->
		<NavHeader back="/calendar" :profile="!profile?.isMe">
			<UiShareButton
				v-if="profile"
				:title="profile.username"
				:path="`/users/${encodeURIComponent(profile.username)}`"
			/>
			<NavSettingsButton v-if="profile?.isMe" />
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
