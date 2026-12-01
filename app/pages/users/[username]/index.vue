<script setup lang="ts">
// Only for logged-in users, see app/middleware/auth.ts
// ProfileView's action bar sits above the bottom nav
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
	<div>
		<!-- No space-y: its gap under the header row would add to the hero's
		     negative margin -->
		<!-- Back (to the map without in-app history, like /profile) and share.
		     The chat button sits in ProfileView's action bar -->
		<NavHeader back="/" transparent>
			<UiShareButton
				v-if="profile"
				:title="profile.username"
				:path="userUrl(profile.username)"
			/>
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
