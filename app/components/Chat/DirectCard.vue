<script setup lang="ts">
// Direct chat card (/chats, Direct tab), laid out like ChatCard: the other
// person's avatar, bold name with the time of the last message, that message
// ("You: " when it is your own). now: taken on the server (useState), so the
// times match
// Dates in the app's language
const { formatChatTime } = useDates();
defineProps<{ chat: DirectChatSummary; now: string }>();
</script>

<template>
	<NuxtLink
		:to="directChatUrl(chat.partner.username)"
		class="flex hover-grow-card items-center gap-4 rounded-card bg-paper p-2 focus-visible:outline-2 focus-visible:outline-ink motion-safe:animate-fade-in"
	>
		<UiAvatar
			:name="chat.partner.username"
			:photo="chat.partner.photo"
			class="size-14 text-section"
		/>
		<span class="min-w-0 flex-1 pr-2">
			<span class="flex items-baseline gap-2">
				<span class="truncate text-base font-bold text-ink">
					{{ chat.partner.username }}
				</span>
				<span class="ml-auto shrink-0 text-sm text-muted">
					{{ formatChatTime(chat.lastMessage.createdAt, now) }}
				</span>
			</span>
			<span class="block truncate text-base text-ink">
				<template v-if="chat.lastMessage.username !== chat.partner.username">
					{{ $t("chat.you") }}
				</template>
				{{ chat.lastMessage.body }}
			</span>
		</span>
	</NuxtLink>
</template>
