<script setup lang="ts">
// A profile as everyone sees it, on /profile (own) and /users/:username:
// photo hero (gray without a photo) with name, age and location, bio, likes
// with their icons, a row of round buttons (Instagram, Facebook), the next
// three activities they joined and a bar fixed at the bottom (in place of the
// nav, the pages use the focus layout): edit and settings (own profile) or chat
const props = defineProps<{ profile: PublicProfile }>();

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
			<UiHero :title="profile.username" :photo="profile.photo">
				<template #suffix>
					<span v-if="profile.age !== null" class="text-section">
						({{ profile.age }})
					</span>
				</template>
				<template #default="{ dark }">
					<p
						v-if="profile.location"
						class="flex items-center gap-1 text-base font-medium"
						:class="dark ? 'text-cream' : 'text-ink'"
					>
						<Icon name="nav:map-pin" class="size-4 shrink-0" />
						{{ profile.location }}
					</p>
				</template>
			</UiHero>

			<!-- The next thing after the name: bigger, py-2 gives it more room
			     (24 px) than the rows below -->
			<p
				v-if="profile.bio"
				class="py-2 text-intro font-medium wrap-break-word text-ink"
			>
				{{ profile.bio }}
			</p>
			<NuxtLink
				v-else-if="profile.isMe"
				to="/profile/edit"
				class="block py-2 text-intro text-muted underline"
			>
				Add a short bio
			</NuxtLink>

			<ul v-if="profile.likes.length" class="flex flex-wrap gap-2">
				<li
					v-for="(like, index) in profile.likes"
					:key="like"
					class="chip cursor-default"
					:class="profile.like_icons[index] && 'pl-1'"
				>
					<ProfileLikeIcon
						v-if="profile.like_icons[index]"
						:icon="profile.like_icons[index]"
						class="size-9"
					/>
					{{ like }}
				</li>
			</ul>

			<div v-if="socials.length" class="flex flex-wrap gap-2">
				<a
					v-for="social in socials"
					:key="social.label"
					:href="social.href"
					target="_blank"
					rel="noopener noreferrer"
					:aria-label="social.label"
					class="grid size-11 shrink-0 hover-grow place-items-center rounded-pill bg-paper text-ink focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink"
				>
					<Icon :name="social.icon" class="size-6" />
				</a>
			</div>
		</div>

		<section class="space-y-4">
			<h2 class="font-display text-section font-bold text-ink">
				Next 3 Events
			</h2>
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
					<UiButton
						on-paper
						to="/profile/edit"
						variant="primary"
						class="flex-1"
					>
						<Icon name="nav:pencil" class="size-5" aria-hidden="true" />
						Edit profile
					</UiButton>
					<UiButton on-paper to="/settings" class="flex-1">
						<Icon name="nav:settings" class="size-5" aria-hidden="true" />
						Settings
					</UiButton>
				</template>
				<!-- Opens the direct chat -->
				<UiButton
					v-else
					on-paper
					:to="`/chats/direct/${profile.username}`"
					variant="primary"
					class="flex-1"
				>
					<Icon name="nav:chats" class="size-5" aria-hidden="true" />
					Chat
				</UiButton>
			</div>
		</UiActionBar>
	</div>
</template>
