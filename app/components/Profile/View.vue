<script setup lang="ts">
// A profile as everyone sees it, on /profile (own) and /users/:username:
// gray photo hero with name, age and location (settings gear on the own
// one), edit and share buttons with Instagram and Facebook links next to
// them, bio, likes with their icons and the upcoming activities they joined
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

// Native share sheet where there is one (phones), otherwise the link is
// copied. Cancelling the share sheet (AbortError) is no error.
// Docs: https://developer.mozilla.org/en-US/docs/Web/API/Navigator/share
const origin = useRequestURL().origin;
const copied = ref(false);
const share = async () => {
	const url = `${origin}/users/${encodeURIComponent(props.profile.username)}`;
	try {
		if (navigator.share) {
			await navigator.share({ title: props.profile.username, url });
		} else {
			await navigator.clipboard.writeText(url);
			copied.value = true;
			setTimeout(() => (copied.value = false), 2000);
		}
	} catch (error) {
		if ((error as Error).name !== "AbortError") console.error(error);
	}
};
</script>

<template>
	<div class="space-y-8">
		<div class="space-y-4">
			<!-- The page pulls the hero up with a negative margin on this
			     component (see the pages) -->
			<UiHero :title="profile.username">
				<template #above>
					<!-- In the header row's spot (pages hide the profile button) -->
					<NuxtLink
						v-if="profile.isMe"
						to="/settings"
						aria-label="Settings"
						class="absolute top-6 right-4 grid size-11 place-items-center rounded-full glass text-ink focus-visible:outline-2 focus-visible:outline-ink"
					>
						<Icon name="lucide:settings" class="size-6" />
					</NuxtLink>
				</template>
				<template #suffix>
					<span v-if="profile.age !== null" class="text-section">
						({{ profile.age }})
					</span>
				</template>
				<p
					v-if="profile.location"
					class="flex items-center gap-1 text-base font-medium text-ink"
				>
					<Icon name="lucide:map-pin" class="size-4 shrink-0" />
					{{ profile.location }}
				</p>
			</UiHero>

			<div class="flex gap-2">
				<UiButton v-if="profile.isMe" to="/profile/edit" class="flex-1">
					<Icon name="lucide:pencil" class="size-5" />
					Edit profile
				</UiButton>
				<UiButton class="flex-1" @click="share">
					<Icon
						:name="copied ? 'lucide:check' : 'lucide:share-2'"
						class="size-5"
					/>
					{{ copied ? "Link copied" : "Share" }}
				</UiButton>
				<a
					v-for="social in socials"
					:key="social.label"
					:href="social.href"
					target="_blank"
					rel="noopener noreferrer"
					:aria-label="social.label"
					class="grid size-12 shrink-0 hover-grow place-items-center rounded-full border border-line bg-white text-ink focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink"
				>
					<Icon :name="social.icon" class="size-5" />
				</a>
			</div>

			<p
				v-if="profile.bio"
				class="text-base wrap-break-word text-ink"
			>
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
