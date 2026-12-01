<script setup lang="ts">
// Only for logged-in users, see app/middleware/auth.ts
definePageMeta({ middleware: "auth" });

useHead({
	title: "Profile",
});

// The own profile as others see it; settings are behind the header button
const { profile, error } = await usePublicProfile();
</script>

<template>
	<div>
		<!-- No space-y: its gap under the header row would add to the hero's
		     negative margin -->
		<!-- Back (to the map without in-app history), share (like activities),
		     the bell, then settings at the very right (edit profile is in
		     there). No action bar -->
		<NavHeader back="/" transparent>
			<UiShareButton
				v-if="profile"
				:title="profile.username"
				:path="userUrl(profile.username)"
			/>
			<template #end>
				<NuxtLink
					to="/settings"
					aria-label="Settings"
					class="grid size-11 hover-grow place-items-center rounded-pill bg-paper text-ink focus-visible:outline-2 focus-visible:outline-ink"
				>
					<Icon name="nav:settings" class="size-6" aria-hidden="true" />
				</NuxtLink>
			</template>
		</NavHeader>
		<UiAlert v-if="error" type="error" class="mt-4">
			{{ apiErrorMessage(error) }}
		</UiAlert>
		<!-- -mt-17 undoes the page padding and the header row, so the
		     hero starts at the top, behind the fixed header (like /users/:username) -->
		<ProfileView v-else-if="profile" :profile="profile" class="-mt-17" />
		<UiSkeleton v-else variant="hero" class="-mt-17" />
	</div>
</template>
