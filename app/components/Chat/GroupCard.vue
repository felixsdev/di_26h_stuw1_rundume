<script setup lang="ts">
// Group chat card (/chats, Groups tab), laid out like ChatCard: the group's
// cover (GroupCover: photo or icon), bold name with the time of the last
// message, that message. Opens the group's overview (info page), which leads
// on to the chat. now: taken on the server (useState), so the times match
// Dates in the app's language
const { formatChatTime } = useDates();
defineProps<{ group: GroupSummary; now: string }>();
</script>

<template>
	<NuxtLink
		:to="`/chats/groups/${group.slug}/info`"
		class="flex hover-grow-card items-center gap-4 rounded-card bg-paper p-2 focus-visible:outline-2 focus-visible:outline-ink motion-safe:animate-fade-in"
	>
		<GroupCover :group="group" class="size-14" />
		<span class="min-w-0 flex-1 pr-2">
			<span class="flex items-baseline gap-2">
				<span class="truncate text-base font-bold text-ink" :title="group.name">
					{{ group.name }}
				</span>
				<span
					v-if="group.lastMessage"
					class="ml-auto shrink-0 text-sm text-muted"
				>
					{{ formatChatTime(group.lastMessage.createdAt, now) }}
				</span>
			</span>
			<span class="block truncate text-base text-ink">
				<template v-if="group.lastMessage">
					{{ group.lastMessage.username }}: {{ group.lastMessage.body }}
				</template>
				<span v-else class="text-muted">{{ $t("chat.noMessages") }}</span>
			</span>
		</span>
	</NuxtLink>
</template>
