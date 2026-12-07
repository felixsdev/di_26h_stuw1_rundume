<script setup lang="ts">
// A group: members see its chat (GroupChat), the header (photo, name, how
// many are in it) leads to the group's info page, the info button opens a
// popup (public or private, members and owner, categories), like the activity
// chat's. Others see the name,
// description and Join (GroupJoin): public groups for anyone, private ones
// only with an open invite, else a 404.
// No bottom nav (focus layout): the composer sits at the bottom instead
// Category names in the app's language
const categoryName = useCategoryName();
const sortCategories = useSortCategories();
definePageMeta({ middleware: "auth", layout: "focus" });

const route = useRoute();

// [slug] matches a single route segment, so it is always a string
const slug = () => route.params.slug as string;

const { group, error } = await useGroup(slug);

throwIfNotFound(error);

const { t } = useI18n();
useHead({
	title: () => group.value?.name ?? t("group.fallbackTitle"),
});

const infoOpen = ref(false);

// "5 members" (the owner included)
const memberCount = (count: number) => t("group.memberCount", count);
const owner = computed(() =>
	group.value?.isMember
		? group.value.members.find((member) => member.isOwner)
		: undefined,
);
</script>

<template>
	<div :class="group?.isMember === false ? '' : 'space-y-4'">
		<!-- No gap for non-members: the join hero pulls itself up by exactly
		     the page padding and the header row (-mt-17), like the activity
		     page -->
		<!-- Transparent over the join hero (GroupJoin) for non-members -->
		<NavHeader
			back="/chats?tab=groups"
			:transparent="group?.isMember === false"
			:profile="false"
		>
			<template #title>
				<NuxtLink
					v-if="group?.isMember"
					:to="`/chats/groups/${group.slug}/info`"
					class="flex min-w-0 items-center gap-2 rounded-small focus-visible:outline-2 focus-visible:outline-ink"
				>
					<GroupCover :group="group" class="size-11" />
					<span class="min-w-0">
						<h1 class="truncate text-base font-bold text-ink">
							{{ group.name }}
						</h1>
						<span class="block truncate text-sm text-muted">
							{{ memberCount(group.members.length) }}
						</span>
					</span>
				</NuxtLink>
			</template>
			<button
				v-if="group?.isMember"
				type="button"
				:aria-label="$t('chat.info')"
				aria-haspopup="dialog"
				class="inline-flex size-11 hover-grow cursor-pointer items-center justify-center rounded-pill bg-paper text-ink focus-visible:outline-2 focus-visible:outline-ink"
				@click="infoOpen = true"
			>
				<Icon name="nav:info" class="size-6" aria-hidden="true" />
			</button>
		</NavHeader>

		<!-- Who can be in the chat, who is, the categories: one paper card like
		     the activity chat's popup. Above the chat, so GroupChat stays last and
		     no space-y gap adds to the 24 px above its composer -->
		<UiDialog
			v-if="group?.isMember"
			v-model:open="infoOpen"
			:title="$t('common.chat')"
		>
			<div class="rounded-card bg-paper px-4 py-2">
				<ActivityInfoRow
					v-if="group.isPublic"
					icon="nav:globe"
					:title="$t('group.publicGroup')"
					:detail="$t('group.publicGroupText')"
				/>
				<ActivityInfoRow
					v-else
					icon="nav:lock"
					:title="$t('group.privateGroup')"
					:detail="$t('group.privateGroupText')"
				/>
				<ActivityInfoRow
					icon="nav:users"
					:title="memberCount(group.members.length)"
					:detail="
						owner
							? $t('group.isOwner', { username: owner.username })
							: undefined
					"
				/>
				<ActivityInfoRow
					v-if="group.categories.length"
					icon="nav:categories"
					:title="
						sortCategories(group.categories)
							.map((c) => categoryName(c))
							.join(', ')
					"
					:detail="$t('group.category', group.categories.length)"
				/>
			</div>
		</UiDialog>

		<!-- 404 shows the error page -->
		<UiAlert v-if="error" type="error">{{ apiErrorMessage(error) }}</UiAlert>
		<GroupChat v-else-if="group?.isMember" :slug="group.slug" />
		<GroupJoin v-else-if="group" :group="group" />
		<UiSkeleton v-else />
	</div>
</template>
