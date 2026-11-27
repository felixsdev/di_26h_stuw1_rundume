<script setup lang="ts">
// A profile as everyone sees it, on /profile (own) and /users/:username:
// photo hero (the username's letter on its color without a photo) with name, age and location as tags, bio, social
// link chips (Instagram, Facebook), likes with their icons, the next
// three activities they joined and a bar above the bottom nav: edit
// and settings (own profile) or chat, then share
const props = defineProps<{ profile: PublicProfile }>();

const { copied, share } = useShare();

const nextActivities = computed(() => props.profile.activities.slice(0, 3));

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
		<section v-if="socials.length" class="space-y-4">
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

		<section v-if="profile.likes.length" class="space-y-4">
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

		<section class="space-y-4">
			<h2 class="type-section">Next 3 Events</h2>
			<p v-if="!nextActivities.length" class="text-base text-muted">
				No upcoming activities.
			</p>
			<ul v-else class="space-y-2">
				<li v-for="activity in nextActivities" :key="activity.id">
					<ActivityCard :activity="activity" />
				</li>
			</ul>
		</section>

		<UiActionBar fixed>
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
					:to="`/chats/direct/${profile.username}`"
					variant="primary"
					class="flex-1"
				>
					<Icon name="nav:chats" class="size-5" aria-hidden="true" />
					Chat
				</UiButton>
				<!-- Share sheet or copied link (useShare), a check while copied -->
				<UiButton
					variant="soft"
					icon
					:aria-label="copied ? 'Link copied' : 'Share profile'"
					@click="share(profile.username, `/users/${profile.username}`)"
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
	</div>
</template>
