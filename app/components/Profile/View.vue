<script setup lang="ts">
// A profile as everyone sees it, on /profile (own) and /users/:username:
// photo hero (gray without a photo) with name, age and location, a row of round
// buttons (Instagram, Facebook, share), bio, likes with their icons, edit and
// settings buttons (own profile) and the upcoming activities they joined
const props = defineProps<{ profile: PublicProfile }>();

// The first three activities, then a button for the rest ("Show 4 more")
const PREVIEW = 3;
const showAll = ref(false);
const shownActivities = computed(() =>
	showAll.value
		? props.profile.activities
		: props.profile.activities.slice(0, PREVIEW),
);
const hiddenCount = computed(() => props.profile.activities.length - PREVIEW);

const socials = computed(() =>
	(["instagram_url", "facebook_url"] as const)
		.filter((site) => props.profile[site])
		.map((site) => ({
			href: props.profile[site]!,
			label: SOCIAL_SITES[site].label,
			icon: site === "instagram_url" ? "lucide:instagram" : "lucide:facebook",
		})),
);
</script>

<template>
	<div class="space-y-8">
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
						<Icon name="lucide:map-pin" class="size-4 shrink-0" />
						{{ profile.location }}
					</p>
				</template>
			</UiHero>

			<div class="flex flex-wrap gap-2">
				<a
					v-for="social in socials"
					:key="social.label"
					:href="social.href"
					target="_blank"
					rel="noopener noreferrer"
					:aria-label="social.label"
					class="grid size-11 shrink-0 hover-grow place-items-center rounded-full border border-line bg-white text-ink focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink"
				>
					<Icon :name="social.icon" class="size-6" />
				</a>
				<UiShareButton
					:title="profile.username"
					:path="`/users/${encodeURIComponent(profile.username)}`"
				/>
			</div>

			<p v-if="profile.bio" class="text-base wrap-break-word text-ink">
				{{ profile.bio }}
			</p>
			<NuxtLink
				v-else-if="profile.isMe"
				to="/profile/edit"
				class="block text-base text-muted underline"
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

			<div v-if="profile.isMe" class="flex gap-2">
				<UiButton to="/profile/edit" class="flex-1">
					<Icon name="lucide:pencil" class="size-5" />
					Edit profile
				</UiButton>
				<UiButton to="/settings" class="flex-1">
					<Icon name="lucide:settings" class="size-5" />
					Settings
				</UiButton>
			</div>
		</div>

		<section class="space-y-4">
			<h2 class="font-display text-section font-bold text-ink">
				Going to {{ profile.activities.length }}
				{{ profile.activities.length === 1 ? "Event" : "Events" }}
			</h2>
			<p v-if="!profile.activities.length" class="text-base text-muted">
				No upcoming activities.
			</p>
			<ul v-else class="space-y-2">
				<li v-for="activity in shownActivities" :key="activity.id">
					<ActivityCard :activity="activity" />
				</li>
			</ul>
			<UiButton
				v-if="hiddenCount > 0"
				class="w-full"
				:aria-expanded="showAll"
				@click="showAll = !showAll"
			>
				{{ showAll ? "Show less" : `Show ${hiddenCount} more` }}
				<Icon
					:name="showAll ? 'lucide:chevron-up' : 'lucide:chevron-down'"
					class="size-5"
					aria-hidden="true"
				/>
			</UiButton>
		</section>
	</div>
</template>
