<script setup lang="ts">
// A profile as everyone sees it, on /profile (own) and /users/:username:
// gray photo hero with name, age and location (settings gear on the own
// one), share and edit buttons, bio, likes with their icons, the upcoming
// activities they joined and links to Instagram and Facebook
const props = defineProps<{ profile: PublicProfile }>();

// The first activity only, until "Show all"
const showAll = ref(false);
const shownActivities = computed(() =>
	showAll.value
		? props.profile.activities
		: props.profile.activities.slice(0, 1),
);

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
			<!-- Hero: gray photo placeholder (profiles have no photos yet), edge
			     to edge up to the top of the screen. The page pulls it up with a
			     negative margin on this component (see the pages) -->
			<section
				class="relative -mx-4 flex min-h-80 flex-col justify-end rounded-b-card bg-gray px-4 pt-20 pb-6"
			>
				<!-- In the header row's spot (pages hide the profile button) -->
				<NuxtLink
					v-if="profile.isMe"
					to="/settings"
					aria-label="Settings"
					class="absolute top-6 right-4 grid size-11 place-items-center rounded-full glass text-ink focus-visible:outline-2 focus-visible:outline-ink"
				>
					<Icon name="lucide:settings" class="size-6" />
				</NuxtLink>
				<div class="space-y-1">
					<h1
						class="font-display text-title font-bold wrap-break-word text-ink"
					>
						{{ profile.username }}
						<span v-if="profile.age !== null" class="text-section">
							({{ profile.age }})
						</span>
					</h1>
					<p
						v-if="profile.location"
						class="flex items-center gap-1 text-base font-medium text-ink"
					>
						<Icon name="lucide:map-pin" class="size-4 shrink-0" />
						{{ profile.location }}
					</p>
				</div>
			</section>

			<div class="grid gap-2" :class="profile.isMe && 'grid-cols-2'">
				<UiButton v-if="profile.isMe" to="/profile/edit">
					<Icon name="lucide:pencil" class="size-5" />
					Edit profile
				</UiButton>
				<UiButton @click="share">
					<Icon
						:name="copied ? 'lucide:check' : 'lucide:share-2'"
						class="size-5"
					/>
					{{ copied ? "Link copied" : "Share" }}
				</UiButton>
			</div>

			<p
				v-if="profile.bio"
				class="font-display text-section font-bold wrap-break-word text-ink"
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
			<div class="flex items-center justify-between gap-4">
				<h2
					class="flex items-center gap-2 font-display text-section font-bold text-ink"
				>
					Going to
					<UiTag type="dark">{{ profile.activities.length }}</UiTag>
				</h2>
				<button
					v-if="profile.activities.length > 1"
					type="button"
					class="min-h-11 cursor-pointer text-sm font-bold text-ink"
					:aria-expanded="showAll"
					@click="showAll = !showAll"
				>
					{{ showAll ? "Show less" : "Show all" }}
				</button>
			</div>
			<p v-if="!profile.activities.length" class="text-base text-muted">
				No upcoming activities.
			</p>
			<ul v-else class="space-y-2">
				<li v-for="activity in shownActivities" :key="activity.id">
					<ActivityCard :activity="activity" />
				</li>
			</ul>
		</section>

		<ul v-if="socials.length" class="flex gap-2">
			<li v-for="social in socials" :key="social.label">
				<a
					:href="social.href"
					target="_blank"
					rel="noopener noreferrer"
					:aria-label="social.label"
					class="grid size-12 place-items-center rounded-small bg-sand text-ink hover-lift focus-visible:outline-2 focus-visible:outline-ink"
				>
					<Icon :name="social.icon" class="size-6" />
				</a>
			</li>
		</ul>
	</div>
</template>
