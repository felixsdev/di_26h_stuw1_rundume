<script setup lang="ts">
// A public group in Discover (/chats, Groups tab), laid out like ChatGroupCard:
// cover (GroupCover), bold name and how many are in it. Leads to the
// group's page, which offers to join (and shows its categories)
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
			</span>
		</span>
	</NuxtLink>
</template>
