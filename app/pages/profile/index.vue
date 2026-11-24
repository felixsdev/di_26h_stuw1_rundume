<script setup lang="ts">
// Only for logged-in users, see app/middleware/auth.ts
definePageMeta({ middleware: "auth" });

useHead({
	title: "Profile",
});

// The own profile as others see it; settings are behind the gear (/settings)
const { profile, error } = await usePublicProfile();
</script>

<template>
	<div class="space-y-4">
		<!-- No profile button: it would lead here, and the gear sits in its spot.
		     Without back or filters the header row takes no space -->
		<NavHeader :profile="false">
			<UiShareButton
				v-if="profile"
				:title="profile.username"
				:path="`/users/${encodeURIComponent(profile.username)}`"
			/>
			<NavSettingsButton />
		</NavHeader>
		<UiAlert v-if="error" type="error">
			{{ apiErrorMessage(error) }}
		</UiAlert>
		<!-- -mt-6 undoes the page padding, so the hero starts at the top -->
		<ProfileView v-else-if="profile" :profile="profile" class="-mt-6" />
		<UiSkeleton v-else variant="hero" class="-mt-6" />
	</div>
</template>
