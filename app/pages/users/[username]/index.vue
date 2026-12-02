<script setup lang="ts">
// Only for logged-in users, see app/middleware/auth.ts
// The layout follows ProfileView's action bar (other users only), see the
// <NuxtLayout> in the template
definePageMeta({ middleware: "auth", layout: false });

const route = useRoute();

// [username] matches a single route segment, so it is always a string
const username = () => route.params.username as string;

const { profile, error } = await useUserProfile(username);

throwIfNotFound(error, "User not found");

// Others' profiles have actions: no bottom nav (focus layout), close × instead of back
const hasAction = computed(() => !!profile.value && !profile.value.isMe);

useHead({
	title: () => profile.value?.username,
});
</script>

<template>
	<div>
		<NuxtLayout :name="hasAction ? 'focus' : 'default'">
			<!-- No space-y: its gap under the header row would add to the hero's
		     negative margin -->
			<!-- Back (to the map without in-app history, like /profile) and share.
		     The chat button sits in ProfileView's action bar -->
			<NavHeader
				:back="hasAction ? undefined : '/'"
				:close="hasAction ? '/' : undefined"
				transparent
			>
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
		</NuxtLayout>
	</div>
</template>
