<script setup lang="ts">
// Only for logged-in users, see app/middleware/auth.ts. Focus layout: no
// bottom nav, back leads out
// The friends of a user, by name, as rows linking to their profiles. On the
// own list a + in the header leads to the search (/friends/add)
definePageMeta({ middleware: "auth", layout: "focus" });

const route = useRoute();

// [username] matches a single route segment, so it is always a string
const username = () => route.params.username as string;

const { friends, error } = await useFriends(username);
// Shares the cached "profile" data, to know if this is the own list
const { profile: me } = await useProfile();
const isMe = computed(() => me.value?.username === username());

throwIfNotFound(error, "User not found");

useHead({
	title: () => `Friends of ${username()}`,
});
</script>

<template>
	<div class="space-y-4">
		<NavHeader
			:back="isMe ? '/profile' : userUrl(username())"
			title="Friends"
			:profile="false"
		>
			<NuxtLink
				v-if="isMe"
				to="/friends/add"
				aria-label="Find friends"
				class="grid size-11 hover-grow place-items-center rounded-pill bg-paper text-ink focus-visible:outline-2 focus-visible:outline-ink"
			>
				<Icon name="nav:create" class="size-6" aria-hidden="true" />
			</NuxtLink>
		</NavHeader>

		<UiAlert v-if="error" type="error">{{ apiErrorMessage(error) }}</UiAlert>
		<template v-else-if="friends">
			<p v-if="!isMe" class="text-base text-muted">{{ username() }}</p>
			<p v-if="!friends.length" class="text-base text-muted">
				<template v-if="isMe">No friends yet. Tap + to find people.</template>
				<template v-else>No friends yet.</template>
			</p>
			<ul v-else class="space-y-2">
				<li v-for="friend in friends" :key="friend.username">
					<NuxtLink
						:to="userUrl(friend.username)"
						class="flex hover-grow-card items-center gap-4 rounded-card bg-paper p-2 focus-visible:outline-2 focus-visible:outline-ink motion-safe:animate-fade-in"
					>
						<UiAvatar
							:name="friend.username"
							:photo="friend.photo"
							class="size-14 text-section"
						/>
						<span class="min-w-0 flex-1 truncate text-base font-bold text-ink">
							{{ friend.username }}
						</span>
					</NuxtLink>
				</li>
			</ul>
			<UiNudgeCard
				v-if="isMe && friends.length"
				to="/friends/add"
				title="Know more people here?"
				text="Search for friends by name"
			/>
		</template>
		<UiSkeleton v-else />
	</div>
</template>
