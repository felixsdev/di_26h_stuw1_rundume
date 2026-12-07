<script setup lang="ts">
// A group as non-members see it (/chats/groups/:slug, public or invited to a
// private one), laid out like an activity: the hero (cover, name,
// Public/Private, who invited them, description), its categories
// (GroupCategories), who is in it (like the info page: avatars, a tap lists
// them, each leads to the profile), and Join on the action bar (asks first
// when someone they blocked is in it).
// Joining accepts an open invite. After joining the page shows the chat (the
// group reloads)
const props = defineProps<{
	group: GroupView & { isMember: false };
}>();

const { joinGroup } = useGroupActions();
const { run, pending, error } = useAction();
const onJoin = () => run(() => joinGroup(props.group.slug));
// When someone they blocked is in the group, a popup asks first
const blockedOpen = ref(false);
const startJoin = () => {
	if (props.group.blocked.length > 0) blockedOpen.value = true;
	else onJoin();
};
const onJoinAnyway = () => {
	blockedOpen.value = false;
	onJoin();
};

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

	<!-- 24 px under the title, sections 32 px apart, like the info page -->
	<div class="mt-6 space-y-8 motion-safe:animate-fade-in">
		<GroupCategories :categories="group.categories" />
		<!-- Like the friends card on a profile -->
		<section class="space-y-3">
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
					{{ $t("group.memberCount", group.members.length) }}
				</span>
				<Icon
					name="nav:chevron-right"
					class="size-5 shrink-0 text-muted transition-transform duration-300 group-hover:translate-x-1 motion-reduce:transition-none"
					aria-hidden="true"
				/>
			</button>
		</section>
	</div>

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

	<!-- Someone they blocked is in it: join anyway? -->
	<UiDialog v-model:open="blockedOpen" :title="$t('activity.blockedTitle')">
		<div class="space-y-4">
			<p class="text-base">
				{{ $t("group.blockedText", { names: group.blocked.join(", ") }) }}
			</p>
			<div class="grid grid-cols-2 gap-2">
				<UiButton :disabled="pending" @click="blockedOpen = false">
					{{ $t("common.cancel") }}
				</UiButton>
				<UiButton variant="primary" :disabled="pending" @click="onJoinAnyway">
					{{ $t("group.joinAnyway") }}
				</UiButton>
			</div>
		</div>
	</UiDialog>

	<!-- Join (and Share) on the bar at the bottom, like on an activity -->
	<UiActionBar fixed>
		<UiAlert v-if="error" type="error">{{ error }}</UiAlert>
		<div class="flex gap-2">
			<UiButton
				variant="primary"
				class="flex-1"
				:disabled="pending"
				@click="startJoin"
			>
				<Icon name="nav:users" class="size-5" aria-hidden="true" />
				{{ pending ? $t("activity.joining") : $t("group.joinGroup") }}
			</UiButton>
			<!-- Share last, icon only, public groups only (like the info page) -->
			<UiShareButton
				v-if="group.isPublic"
				icon
				kind="group"
				:title="group.name"
				:path="`/chats/groups/${group.slug}`"
			/>
		</div>
	</UiActionBar>
</template>
