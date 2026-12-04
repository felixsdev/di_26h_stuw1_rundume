<script setup lang="ts">
// A public group in Discover (/chats, Groups tab), laid out like ChatGroupCard:
// cover (GroupCover), bold name, how many are in it and its categories.
// Leads to the group's page, which offers to join
// Category names in the app's language
const categoryName = useCategoryName();
defineProps<{ group: GroupDiscoverItem }>();
</script>

<template>
	<NuxtLink
		:to="`/chats/groups/${group.slug}`"
		class="flex hover-grow-card items-center gap-4 rounded-card bg-paper p-2 focus-visible:outline-2 focus-visible:outline-ink motion-safe:animate-fade-in"
	>
		<GroupCover :group="group" class="size-14" />
		<span class="min-w-0 flex-1 pr-2">
			<span class="block truncate text-base font-bold text-ink">
				{{ group.name }}
			</span>
			<span class="block truncate text-sm text-muted">
				{{ $t("group.memberCount", group.memberCount) }}
				<template v-for="category in group.categories" :key="category.id">
					· {{ categoryName(category) }}
				</template>
			</span>
		</span>
	</NuxtLink>
</template>
