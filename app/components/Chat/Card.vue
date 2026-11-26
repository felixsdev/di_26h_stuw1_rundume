<script setup lang="ts">
// Chat row (/chats, in one white card with lines between the rows), laid
// out like ActivityCard: the activity's cover, bold
// name with the time of the last message, that message, date and how many
// are going. now: taken on the server (useState), so the times match
defineProps<{ chat: ChatSummary; now: string }>();
</script>

<template>
	<NuxtLink
		:to="`/chats/${chat.slug}`"
		class="group flex items-center gap-4 rounded-small focus-visible:outline-2 focus-visible:outline-ink"
	>
		<!-- A bit taller than the text block, like on ActivityCard -->
		<ActivityCover
			:photo="chat.photo"
			:icon="chat.icon"
			class="size-24 rounded-small transition-[scale] duration-300 ease-out group-hover:scale-105 motion-reduce:transition-none"
		/>
		<span class="min-w-0 flex-1 space-y-1 pr-2">
			<span class="flex items-baseline gap-2">
				<span class="truncate text-base font-bold text-ink" :title="chat.name">
					{{ chat.name }}
				</span>
				<span
					v-if="chat.lastMessage"
					class="ml-auto shrink-0 text-sm text-muted"
				>
					{{ formatChatTime(chat.lastMessage.createdAt, now) }}
				</span>
			</span>
			<span class="block truncate text-base text-ink">
				<template v-if="chat.lastMessage">
					{{ chat.lastMessage.username }}: {{ chat.lastMessage.body }}
				</template>
				<span v-else class="text-muted">No messages yet</span>
			</span>
			<span class="block truncate text-sm text-muted">
				{{ formatDayKey(zurichDateKey(chat.startsAt)) }} ·
				{{ chat.participantCount }} going
			</span>
		</span>
	</NuxtLink>
</template>
