<script setup lang="ts">
// The chats of the logged-in user: one per activity they created or joined,
// until it is deleted (24 h after it ends). Latest message first
definePageMeta({ middleware: "auth" });

useHead({
	title: "Community",
});

const { chats, error } = await useChats();

// Taken on the server and reused in the browser, so the times match
const now = useState("community-now", () => new Date().toISOString());
</script>

<template>
	<div class="space-y-4">
		<NavHeader title="Community" />

		<UiAlert v-if="error" type="error">
			{{ apiErrorMessage(error) }}
		</UiAlert>

		<template v-else-if="chats">
			<p v-if="chats.length === 0" class="text-base text-muted">
				Join an activity to chat with the others going.
			</p>
			<ul v-else class="space-y-2">
				<li v-for="chat in chats" :key="chat.slug">
					<NuxtLink
						:to="`/community/${chat.slug}`"
						class="flex items-center gap-4 rounded-card border border-line bg-white p-4 hover-grow-card focus-visible:outline-2 focus-visible:outline-ink"
					>
						<ActivityCover
							:photo="chat.photo"
							:icon="chat.icon"
							class="size-14 rounded-small"
						/>
						<div class="min-w-0 flex-1">
							<div class="flex items-baseline gap-2">
								<p class="truncate text-base font-bold text-ink">
									{{ chat.name }}
								</p>
								<span
									v-if="chat.lastMessage"
									class="ml-auto shrink-0 text-sm text-muted"
								>
									{{ formatChatTime(chat.lastMessage.createdAt, now) }}
								</span>
							</div>
							<p class="truncate text-sm text-muted">
								<template v-if="chat.lastMessage">
									<span class="font-bold">{{ chat.lastMessage.username }}:</span>
									{{ chat.lastMessage.body }}
								</template>
								<template v-else>No messages yet</template>
							</p>
						</div>
					</NuxtLink>
				</li>
			</ul>
		</template>
		<UiSkeleton v-else />
	</div>
</template>
