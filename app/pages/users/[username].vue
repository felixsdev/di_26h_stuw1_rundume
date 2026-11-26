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
		<!-- Settings sit in ProfileView. The chat button opens a direct chat -->
		<NavHeader back="/calendar" transparent>
			<!-- Message them (not on your own profile) -->
			<NuxtLink
				v-if="profile && !profile.isMe"
				:to="`/chats/direct/${profile.username}`"
				aria-label="Chat"
				class="group inline-flex size-11 items-center justify-center rounded-full border border-line bg-paper text-ink focus-visible:outline-2 focus-visible:outline-ink"
			>
				<Icon
					name="lucide:message-circle"
					class="size-6 transition-transform duration-300 ease-out group-hover:scale-110 motion-reduce:transition-none"
				/>
			</NuxtLink>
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
