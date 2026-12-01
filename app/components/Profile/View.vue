<script setup lang="ts">
// A profile as everyone sees it, on /profile (own) and /users/:username:
// photo hero (the username's letter on its color without a photo) with name, age and location as tags, bio, social
// link chips (Instagram, Facebook), likes with their icons, friends (a few
// avatars and the count, links to the list), the next three activities they
// joined and a bar above the bottom nav: edit and settings (own profile) or
// chat and the friend button, then share
const props = defineProps<{ profile: PublicProfile }>();

const { copied, share } = useShare();

const friendsUrl = computed(() => `${userUrl(props.profile.username)}/friends`);

// Friend button: Add friend, Requested (asks to take it back), Accept or
// Friends (asks to remove). Taking back and removing ask in a popup first
const { addFriend, acceptFriend, removeFriend } = useFriendActions();
const friendBusy = ref(false);
const friendError = ref("");
const removeOpen = ref(false);

const friendButton = computed(
	() =>
		({
			none: { label: "Add friend", icon: "nav:users" },
			outgoing: { label: "Requested", icon: "nav:clock" },
			incoming: { label: "Accept", icon: "nav:check" },
			friends: { label: "Friends", icon: "nav:user-check" },
		})[props.profile.friendship ?? "none"],
);

const runFriend = async (action: (username: string) => Promise<void>) => {
	friendBusy.value = true;
	friendError.value = "";
	try {
		await action(props.profile.username);
		removeOpen.value = false;
	} catch (error) {
		friendError.value = apiErrorMessage(error);
	} finally {
		friendBusy.value = false;
	}
};

const onFriend = () => {
	const status = props.profile.friendship;
	if (status === "none") return runFriend(addFriend);
	if (status === "incoming") return runFriend(acceptFriend);
	removeOpen.value = true;
};

const socials = computed(() =>
	(["instagram_url", "facebook_url"] as const)
		.filter((site) => props.profile[site])
		.map((site) => ({
			href: props.profile[site]!,
			label: SOCIAL_SITES[site].label,
			icon: site === "instagram_url" ? "nav:instagram" : "nav:facebook",
		})),
);
</script>

<template>
	<div class="space-y-8 motion-safe:animate-fade-in">
		<div class="space-y-4">
			<!-- The page pulls the hero up with a negative margin on this
			     component (see the pages) -->
			<UiHero
				:title="profile.username"
				:photo="profile.photo"
				:avatar="profile.username"
			>
				<template #aside>
					<p
						v-if="profile.age !== null || profile.location"
						class="flex flex-wrap gap-2"
					>
						<UiTag v-if="profile.age !== null">{{ profile.age }} years</UiTag>
						<UiTag v-if="profile.location">
							<Icon name="nav:map-pin" class="size-3.5" aria-hidden="true" />
							{{ profile.location }}
						</UiTag>
					</p>
				</template>
			</UiHero>

			<p
				v-if="profile.bio"
				class="text-intro font-medium wrap-break-word text-ink"
			>
				{{ profile.bio }}
			</p>
			<NuxtLink
				v-else-if="profile.isMe"
				to="/profile/edit"
				class="block text-intro text-muted underline"
			>
				Add a short bio
			</NuxtLink>
		</div>

		<!-- Chips with icon and name, so they read as links (not likes) -->
		<section v-if="socials.length" class="space-y-3">
			<h2 class="type-section">Socials</h2>
			<div class="flex flex-wrap gap-2">
				<a
					v-for="social in socials"
					:key="social.label"
					:href="social.href"
					target="_blank"
					rel="noopener noreferrer"
					class="chip hover-grow pl-3"
				>
					<Icon :name="social.icon" class="size-5" aria-hidden="true" />
					{{ social.label }}
				</a>
			</div>
		</section>

		<section v-if="profile.likes.length" class="space-y-3">
			<h2 class="type-section">Likes</h2>
			<ul class="flex flex-wrap gap-2">
				<!-- The blob sits 6 px from the edge, like above and below -->
				<li
					v-for="(like, index) in profile.likes"
					:key="like"
					class="chip cursor-default"
					:class="profile.like_icons[index] && 'pl-1.5'"
				>
					<ProfileLikeIcon
						v-if="profile.like_icons[index]"
						:icon="profile.like_icons[index]"
						class="size-8"
					/>
					{{ like }}
				</li>
			</ul>
		</section>

		<section class="space-y-3">
			<h2 class="type-section">Friends</h2>
			<!-- Own profile without friends: straight to the search -->
			<NuxtLink
				:to="profile.isMe && !profile.friendCount ? '/friends/add' : friendsUrl"
				class="group flex press-card items-center gap-4 rounded-card bg-paper p-4 focus-visible:outline-2 focus-visible:outline-ink"
			>
				<span v-if="profile.friends.length" class="flex -space-x-2">
					<UiAvatar
						v-for="friend in profile.friends"
						:key="friend.username"
						:name="friend.username"
						:photo="friend.photo"
						class="size-10 border-2 border-paper text-base"
					/>
				</span>
				<span class="min-w-0 flex-1 text-base font-bold text-ink">
					<template v-if="profile.friendCount">
						{{ profile.friendCount }}
						{{ profile.friendCount === 1 ? "friend" : "friends" }}
					</template>
					<template v-else-if="profile.isMe">Find friends</template>
					<template v-else>No friends yet</template>
				</span>
				<Icon
					name="nav:chevron-right"
					class="size-5 shrink-0 text-muted transition-transform duration-300 group-hover:translate-x-1 motion-reduce:transition-none"
					aria-hidden="true"
				/>
			</NuxtLink>
		</section>

		<section class="space-y-3">
			<h2 class="type-section">
				Next {{ PROFILE_ACTIVITIES_PREVIEW }} Activities
			</h2>
			<p v-if="!profile.activities.length" class="text-base text-muted">
				No upcoming activities.
			</p>
			<ul v-else class="space-y-2">
				<li v-for="activity in profile.activities" :key="activity.id">
					<ActivityCard :activity="activity" />
				</li>
			</ul>
		</section>

		<UiActionBar fixed>
			<UiAlert v-if="friendError" type="error" class="mb-2">
				{{ friendError }}
			</UiAlert>
			<div class="flex gap-2">
				<template v-if="profile.isMe">
					<UiButton to="/profile/edit" variant="soft" class="flex-1">
						<Icon name="nav:pencil" class="size-5" aria-hidden="true" />
						Edit profile
					</UiButton>
					<UiButton to="/settings" variant="soft" class="flex-1">
						<Icon name="nav:settings" class="size-5" aria-hidden="true" />
						Settings
					</UiButton>
				</template>
				<!-- Opens the direct chat -->
				<UiButton
					v-else
					:to="directChatUrl(profile.username)"
					variant="primary"
					class="flex-1"
				>
					<Icon name="nav:chats" class="size-5" aria-hidden="true" />
					Chat
				</UiButton>
				<UiButton
					v-if="!profile.isMe"
					:variant="profile.friendship === 'incoming' ? 'success' : 'soft'"
					:disabled="friendBusy"
					class="flex-1"
					@click="onFriend"
				>
					<Icon :name="friendButton.icon" class="size-5" aria-hidden="true" />
					{{ friendButton.label }}
				</UiButton>
				<!-- Share sheet or copied link (useShare), a check while copied -->
				<UiButton
					variant="soft"
					icon
					:aria-label="copied ? 'Link copied' : 'Share profile'"
					@click="share(profile.username, userUrl(profile.username))"
				>
					<Icon
						:name="copied ? 'nav:check' : 'nav:share'"
						class="size-6"
						:class="!copied && '-translate-x-px'"
						aria-hidden="true"
					/>
				</UiButton>
			</div>
		</UiActionBar>

		<!-- Takes back the own request or ends the friendship -->
		<UiDialog
			v-model:open="removeOpen"
			:title="
				profile.friendship === 'friends' ? 'Remove friend' : 'Take back request'
			"
		>
			<div class="space-y-4">
				<p class="text-base font-medium">
					<template v-if="profile.friendship === 'friends'">
						Remove {{ profile.username }} from your friends?
					</template>
					<template v-else>
						Take back your friend request to {{ profile.username }}?
					</template>
				</p>
				<UiAlert v-if="friendError" type="error">{{ friendError }}</UiAlert>
				<div class="grid grid-cols-2 gap-2">
					<UiButton :disabled="friendBusy" @click="removeOpen = false">
						Cancel
					</UiButton>
					<UiButton
						variant="danger-solid"
						:disabled="friendBusy"
						@click="runFriend(removeFriend)"
					>
						{{
							profile.friendship === "friends"
								? "Yes, remove"
								: "Yes, take back"
						}}
					</UiButton>
				</div>
			</div>
		</UiDialog>
	</div>
</template>
