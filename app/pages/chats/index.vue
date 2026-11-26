<script setup lang="ts">
// The chats of the logged-in user, in tabs: Events (one per activity they
// created or joined, until it is deleted, 24 h after it ends), Groups and
// Direct (not built yet). Latest message first. The search filters the event
// chats by name and last message; + will start a group or find people
definePageMeta({ middleware: "auth" });

useHead({
	title: "Chats",
});

const { chats, error } = await useChats();

// Taken on the server and reused in the browser, so the times match
const now = useState("chats-now", () => new Date().toISOString());

const tab = ref<"events" | "groups" | "direct">("events");
const tabs = [
	{ value: "events" as const, label: "Events" },
	{ value: "groups" as const, label: "Groups" },
	{ value: "direct" as const, label: "Direct" },
];

const search = ref("");
const found = computed(() => {
	const query = search.value.trim().toLowerCase();
	if (!chats.value || !query) return chats.value;
	return chats.value.filter((chat) =>
		[chat.name, chat.lastMessage?.body, chat.lastMessage?.username].some(
			(text) => text?.toLowerCase().includes(query),
		),
	);
});

// + : new group or find people, both coming later
const newOpen = ref(false);
const soon = [
	{
		icon: "lucide:users",
		title: "New group",
		text: "Start a chat with friends",
	},
	{
		icon: "lucide:user-search",
		title: "Find people",
		text: "Meet people with the same likes",
	},
];
</script>

<template>
	<div class="space-y-4">
		<NavHeader title="Chats">
			<button
				type="button"
				class="group grid size-11 cursor-pointer place-items-center rounded-full border border-line bg-white text-ink focus-visible:outline-2 focus-visible:outline-ink"
				aria-label="New chat"
				@click="newOpen = true"
			>
				<Icon
					name="lucide:plus"
					class="size-6 transition-transform duration-300 ease-out group-hover:scale-110 motion-reduce:transition-none"
					aria-hidden="true"
				/>
			</button>
		</NavHeader>

		<label class="relative block">
			<span class="sr-only">Search chats and people</span>
			<Icon
				name="lucide:search"
				class="pointer-events-none absolute top-1/2 left-4 size-5 -translate-y-1/2 text-ink"
				aria-hidden="true"
			/>
			<input
				v-model="search"
				type="search"
				placeholder="Search chats and people"
				class="field rounded-full! pl-12"
			/>
		</label>

		<UiTabs v-model="tab" label="Chats" :tabs="tabs">
			<template v-if="tab === 'events'">
				<UiAlert v-if="error" type="error">
					{{ apiErrorMessage(error) }}
				</UiAlert>

				<template v-else-if="found">
					<p v-if="chats?.length === 0" class="text-base text-muted">
						Join an activity to chat with the others going.
					</p>
					<p v-else-if="found.length === 0" class="text-base text-muted">
						No chats match “{{ search.trim() }}”.
					</p>
					<div v-else class="space-y-4">
						<ul
							class="divide-y divide-line rounded-card border border-line bg-white px-4"
						>
							<li v-for="chat in found" :key="chat.slug">
								<NuxtLink
									:to="`/chats/${chat.slug}`"
									class="group flex items-center gap-4 py-4 focus-visible:outline-2 focus-visible:outline-ink"
								>
									<ActivityCover
										:photo="chat.photo"
										:icon="chat.icon"
										class="size-14 rounded-small transition-[scale] duration-300 ease-out group-hover:scale-105 motion-reduce:transition-none"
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
										<p class="truncate text-base text-ink">
											<template v-if="chat.lastMessage">
												{{ chat.lastMessage.username }}:
												{{ chat.lastMessage.body }}
											</template>
											<span v-else class="text-muted">No messages yet</span>
										</p>
										<p class="truncate text-sm text-muted">
											{{ formatDayKey(zurichDateKey(chat.startsAt)) }} ·
											{{ chat.participantCount }} going
										</p>
									</div>
								</NuxtLink>
							</li>
						</ul>
						<p class="text-center text-sm text-muted">
							Event chats close {{ CHAT_TTL_HOURS }} h after the event
						</p>
					</div>
				</template>
				<UiSkeleton v-else />
			</template>

			<p v-else class="text-base text-muted">
				{{ tab === "groups" ? "Group chats" : "Direct messages" }} are coming
				soon.
			</p>
		</UiTabs>

		<UiDialog v-model:open="newOpen" title="New chat">
			<ul
				class="divide-y divide-line rounded-card border border-line bg-white px-4"
			>
				<li
					v-for="item in soon"
					:key="item.title"
					class="flex items-center gap-4 py-4"
				>
					<span
						class="grid size-11 shrink-0 place-items-center rounded-full bg-sand text-ink"
						aria-hidden="true"
					>
						<Icon :name="item.icon" class="size-5" />
					</span>
					<div class="min-w-0 flex-1">
						<p class="text-base font-bold text-ink">{{ item.title }}</p>
						<p class="text-sm text-muted">{{ item.text }}</p>
					</div>
					<UiTag type="faded">Soon</UiTag>
				</li>
			</ul>
		</UiDialog>
	</div>
</template>
