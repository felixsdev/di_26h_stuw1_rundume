<script setup lang="ts">
// A group as non-members see it (/chats/groups/:slug, public or invited to a
// private one), laid out like an activity: the hero (cover, name,
// Public/Private and category tags, who invited them, description), who is in it (like the
// info page: avatars, a tap lists them, each leads to the profile), and Join
// on the action bar.
// Joining accepts an open invite. After joining the page shows the chat (the
// group reloads)
// Category names in the app's language
const categoryName = useCategoryName();
const props = defineProps<{
	group: GroupView & { isMember: false };
}>();

const { joinGroup } = useGroupActions();
const { run, pending, error } = useAction();
const onJoin = () => run(() => joinGroup(props.group.slug));

// All members in a popup, like "Who's going" on an activity
const membersOpen = ref(false);
// Avatars on the members card, like the friends on a profile
const membersPreview = computed(() =>
	props.group.members.slice(0, PROFILE_FRIENDS_PREVIEW),
);
</script>

<template>
	<!-- Hero, like an activity or a profile. -mt-17 undoes the page padding
	     and the header row (transparent for non-members), so it starts at
	     the top of the screen -->
	<UiHero
		:title="group.name"
		:photo="group.photo"
		:icon="group.icon"
		class="-mt-17 motion-safe:animate-fade-in"
	>
		<template #aside>
			<p class="flex flex-wrap gap-2">
				<UiTag>
					<Icon
						:name="group.isPublic ? 'nav:globe' : 'nav:lock'"
						class="size-3.5"
						aria-hidden="true"
					/>
					{{ group.isPublic ? $t("common.public") : $t("common.private") }}
				</UiTag>
				<UiTag v-for="category in group.categories" :key="category.id">
					{{ categoryName(category) }}
				</UiTag>
			</p>
		</template>
		<i18n-t
			v-if="group.invitedBy"
			keypath="group.invitedYou"
			tag="p"
			scope="global"
			class="pt-2 text-base text-ink"
		>
			<template #name>
				<NuxtLink
					:to="userUrl(group.invitedBy.username)"
					class="font-bold hover:underline active:underline"
					>{{ group.invitedBy.username }}</NuxtLink
				>
			</template>
		</i18n-t>
		<p
			v-if="group.description"
			class="pt-2 text-intro font-medium whitespace-pre-line text-ink"
		>
			{{ group.description }}
		</p>
	</UiHero>

	<!-- 24 px under the title, like the info page. Like the friends card on
	     a profile -->
	<section class="mt-6 space-y-3 motion-safe:animate-fade-in">
		<h2 class="type-section">{{ $t("group.members") }}</h2>
		<button
			type="button"
			aria-haspopup="dialog"
			class="group flex w-full press-card cursor-pointer items-center gap-4 rounded-card bg-paper p-4 text-left focus-visible:outline-2 focus-visible:outline-ink"
			@click="membersOpen = true"
		>
			<span class="flex -space-x-2">
				<UiAvatar
					v-for="member in membersPreview"
					:key="member.username"
					:name="member.username"
					:photo="member.photo"
					class="size-10 border-2 border-paper text-base"
				/>
			</span>
			<span class="min-w-0 flex-1 text-base font-bold text-ink">
				{{ group.members.length }}
				{{ group.members.length === 1 ? "member" : "members" }}
			</span>
			<Icon
				name="nav:chevron-right"
				class="size-5 shrink-0 text-muted transition-transform duration-300 group-hover:translate-x-1 motion-reduce:transition-none"
				aria-hidden="true"
			/>
		</button>
	</section>

	<!-- Rows like "Who's going", each leads to the profile -->
	<UiDialog v-model:open="membersOpen" :title="$t('group.members')">
		<ul class="rounded-card bg-paper px-4 py-1">
			<li v-for="member in group.members" :key="member.username">
				<NuxtLink
					:to="userUrl(member.username)"
					class="group flex min-h-12 w-full press-card items-center gap-4 py-3 focus-visible:outline-2 focus-visible:outline-ink"
					@click="membersOpen = false"
				>
					<UiAvatar
						:name="member.username"
						:photo="member.photo"
						class="size-10 text-base"
					/>
					<span class="min-w-0 flex-1 truncate text-base font-bold">
						{{ member.username }}
					</span>
					<UiTag v-if="member.isOwner" type="info">{{
						$t("common.owner")
					}}</UiTag>
					<Icon
						name="nav:chevron-right"
						class="size-5 shrink-0 text-muted transition-transform duration-300 group-hover:translate-x-1 motion-reduce:transition-none"
						aria-hidden="true"
					/>
				</NuxtLink>
			</li>
		</ul>
	</UiDialog>

	<!-- Join on the bar at the bottom, like on an activity -->
	<UiActionBar fixed>
		<UiAlert v-if="error" type="error">{{ error }}</UiAlert>
		<UiButton
			variant="primary"
			class="w-full"
			:disabled="pending"
			@click="onJoin"
		>
			<Icon name="nav:users" class="size-5" aria-hidden="true" />
			{{ pending ? $t("activity.joining") : $t("group.joinGroup") }}
		</UiButton>
	</UiActionBar>
</template>
