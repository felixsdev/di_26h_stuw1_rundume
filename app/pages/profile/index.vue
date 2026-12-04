<script setup lang="ts">
// Only for logged-in users, see app/middleware/auth.ts. Focus layout:
// ProfileView's action bar (Edit profile, Share) takes the bottom nav's place
definePageMeta({ middleware: "auth", layout: "focus" });

const { t } = useI18n();
useHead({
	title: () => t("nav.profile"),
});

// The own profile as others see it; settings are behind the header button
const { profile, error } = await usePublicProfile();
</script>

<template>
	<div>
		<!-- No space-y: its gap under the header row would add to the hero's
		     negative margin -->
		<!-- Back (to the map without in-app history), the bell, then settings at the very right.
		     Edit profile and Share sit in ProfileView's action bar -->
		<NavHeader back="/" transparent>
			<template #end>
				<NuxtLink
					to="/settings"
					:aria-label="$t('settings.title')"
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
