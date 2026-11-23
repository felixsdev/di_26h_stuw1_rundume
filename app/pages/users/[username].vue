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
	<div class="space-y-4">
		<NavHeader back="/calendar" />
		<UiPageTitle v-if="profile" :title="profile.username" />
		<UiAlert v-if="error" type="error">
			{{ apiErrorMessage(error) }}
		</UiAlert>
		<section v-else-if="profile" class="space-y-4">
			<h2 class="font-display text-section font-bold text-brown">Likes</h2>
			<ul v-if="profile.likes.length" class="flex flex-wrap gap-2">
				<li v-for="like in profile.likes" :key="like">
					<UiTag type="interest">{{ like }}</UiTag>
				</li>
			</ul>
			<p v-else class="text-base text-muted">No likes yet</p>
		</section>
	</div>
</template>
