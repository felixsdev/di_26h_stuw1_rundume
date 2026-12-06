<script setup lang="ts">
// A profile as everyone sees it, on /profile (own) and /users/:username:
// photo hero (the username's letter on its color without a photo) with name, age and location as tags, bio, social
// link chips (Instagram, Facebook), likes with their icons, friends (a few
// avatars and the count, links to the list), the next three activities they
// joined and a bar at the bottom (in place of the nav): own profile Edit
// profile and Share, other profiles Chat, the friend button and Share (icon
// only, so three fit). Settings sit in the header (/profile). Other profiles
// end with a Block row; once blocked, the bar only has Unblock and Share
const props = defineProps<{ profile: PublicProfile }>();

const friendsUrl = computed(() => `${userUrl(props.profile.username)}/friends`);

// Friend button: Add friend, Requested (asks to take it back), Accept or
// Friends (asks to remove). Taking back and removing ask in a popup first
const { addFriend, acceptFriend, removeFriend } = useFriendActions();
const { run, pending: friendBusy, error: friendError } = useAction();
const removeOpen = ref(false);

const friendButton = computed(
	() =>
		({
			none: { label: "profile.friend.add", icon: "nav:users" },
			outgoing: { label: "profile.friend.requested", icon: "nav:clock" },
			incoming: { label: "profile.friend.accept", icon: "nav:check" },
			friends: { label: "profile.friend.friends", icon: "nav:user-check" },
		})[props.profile.friendship ?? "none"],
);

const runFriend = (action: (username: string) => Promise<void>) =>
	run(async () => {
		await action(props.profile.username);
		removeOpen.value = false;
	});

const onFriend = () => {
	const status = props.profile.friendship;
	if (status === "none") return runFriend(addFriend);
	if (status === "incoming") return runFriend(acceptFriend);
	removeOpen.value = true;
};

// Block (other profiles): the row at the end asks first in a popup. While
// blocked, the action bar has Unblock instead of Chat and the friend button
const { block, unblock } = useBlockActions();
const { run: runBlock, pending: blockBusy, error: blockError } = useAction();
const blockOpen = ref(false);

const onBlock = () =>
	runBlock(async () => {
		await block(props.profile.username);
		blockOpen.value = false;
	});
const onUnblock = () => runBlock(() => unblock(props.profile.username));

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
						<UiTag v-if="profile.age !== null">{{
							$t("profile.age", { n: profile.age })
						}}</UiTag>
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
		</div>

		<!-- Chips with icon and name, so they read as links (not likes) -->
		<section v-if="socials.length" class="space-y-3">
			<h2 class="type-section">{{ $t("profile.socials") }}</h2>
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
			<h2 class="type-section">{{ $t("profile.likes.title") }}</h2>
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
			<h2 class="type-section">{{ $t("profile.friends") }}</h2>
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
						{{ $t("profile.friendCount", profile.friendCount) }}
					</template>
					<template v-else-if="profile.isMe">{{
						$t("profile.findFriends")
					}}</template>
					<template v-else>{{ $t("profile.noFriends") }}</template>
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
				{{
					$t("profile.nextActivities", { count: PROFILE_ACTIVITIES_PREVIEW })
				}}
			</h2>
			<p v-if="!profile.activities.length" class="text-base text-muted">
				{{ $t("profile.noActivities") }}
			</p>
			<ul v-else class="space-y-2">
				<li v-for="activity in profile.activities" :key="activity.id">
					<ActivityCard :activity="activity" />
				</li>
			</ul>
		</section>

		<!-- Quiet, at the end: a settings row, not an action in the bar -->
		<ul
			v-if="!profile.isMe && !profile.blocked"
			class="rounded-card bg-paper px-4"
		>
			<UiSettingsRow
				icon="nav:user-blocked"
				blob="dot:lilac"
				color="text-lilac"
				@click="blockOpen = true"
			>
				{{ $t("profile.block.block", { username: profile.username }) }}
			</UiSettingsRow>
		</ul>

		<UiActionBar fixed>
			<UiAlert v-if="friendError" type="error" class="mb-2">
				{{ friendError }}
			</UiAlert>
			<UiAlert v-if="blockError && !blockOpen" type="error" class="mb-2">
				{{ blockError }}
			</UiAlert>
			<p v-if="profile.blocked" class="mb-2 text-sm text-muted">
				{{ $t("profile.block.isBlocked", { username: profile.username }) }}
			</p>
			<div v-if="profile.isMe" class="flex gap-2">
				<UiButton to="/profile/edit" variant="primary" class="flex-1">
					<Icon name="nav:pencil" class="size-5" aria-hidden="true" />
					{{ $t("profile.edit") }}
				</UiButton>
				<UiShareButton
					icon
					kind="profile"
					:title="profile.username"
					:path="userUrl(profile.username)"
				/>
			</div>
			<div v-else-if="profile.blocked" class="flex gap-2">
				<UiButton
					variant="primary"
					class="flex-1"
					:disabled="blockBusy"
					@click="onUnblock"
				>
					<Icon name="nav:user-blocked" class="size-5" aria-hidden="true" />
					{{ $t("profile.block.unblock") }}
				</UiButton>
				<UiShareButton
					icon
					kind="profile"
					:title="profile.username"
					:path="userUrl(profile.username)"
				/>
			</div>
			<div v-else class="flex gap-2">
				<!-- Opens the direct chat -->
				<UiButton
					:to="directChatUrl(profile.username)"
					variant="primary"
					class="flex-1"
				>
					<Icon name="nav:chats" class="size-5" aria-hidden="true" />
					{{ $t("common.chat") }}
				</UiButton>
				<UiButton
					:variant="profile.friendship === 'incoming' ? 'success' : 'soft'"
					:disabled="friendBusy"
					class="flex-1"
					@click="onFriend"
				>
					<Icon :name="friendButton.icon" class="size-5" aria-hidden="true" />
					{{ $t(friendButton.label) }}
				</UiButton>
				<UiShareButton
					icon
					kind="profile"
					:title="profile.username"
					:path="userUrl(profile.username)"
				/>
			</div>
		</UiActionBar>

		<!-- Takes back the own request or ends the friendship -->
		<UiDialog
			v-model:open="removeOpen"
			:title="
				profile.friendship === 'friends'
					? $t('profile.friend.remove')
					: $t('profile.friend.takeBack')
			"
		>
			<div class="space-y-4">
				<p class="text-base font-medium">
					<template v-if="profile.friendship === 'friends'">
						{{
							$t("profile.friend.removeConfirm", { username: profile.username })
						}}
					</template>
					<template v-else>
						{{
							$t("profile.friend.takeBackConfirm", {
								username: profile.username,
							})
						}}
					</template>
				</p>
				<UiAlert v-if="friendError" type="error">{{ friendError }}</UiAlert>
				<div class="grid grid-cols-2 gap-2">
					<UiButton :disabled="friendBusy" @click="removeOpen = false">
						{{ $t("common.cancel") }}
					</UiButton>
					<UiButton
						variant="danger-solid"
						:disabled="friendBusy"
						@click="runFriend(removeFriend)"
					>
						{{
							profile.friendship === "friends"
								? $t("profile.friend.yesRemove")
								: $t("profile.friend.yesTakeBack")
						}}
					</UiButton>
				</div>
			</div>
		</UiDialog>

		<UiDialog
			v-model:open="blockOpen"
			:title="$t('profile.block.title', { username: profile.username })"
		>
			<div class="space-y-4">
				<p class="text-base font-medium">
					{{ $t("profile.block.confirm", { username: profile.username }) }}
				</p>
				<UiAlert v-if="blockError" type="error">{{ blockError }}</UiAlert>
				<div class="grid grid-cols-2 gap-2">
					<UiButton
						variant="secondary"
						:disabled="blockBusy"
						@click="blockOpen = false"
					>
						{{ $t("common.cancel") }}
					</UiButton>
					<UiButton
						variant="danger-solid"
						:disabled="blockBusy"
						@click="onBlock"
					>
						{{ $t("profile.block.yesBlock") }}
					</UiButton>
				</div>
			</div>
		</UiDialog>
	</div>
</template>
