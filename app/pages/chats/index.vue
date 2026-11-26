<script setup lang="ts">
// The chats of the logged-in user, in tabs: Events (one per activity they
// created or joined, until it is deleted, 24 h after it ends), Groups (not
// built yet) and Direct (one per person, started from their profile). Latest
// message first. The search filters the chats by name and last message;
// + will start a group or find people. ?tab=direct opens the Direct tab
definePageMeta({ middleware: "auth" });

useHead({
	title: "Chats",
});

const { chats, error } = await useChats();
const { chats: directChats, error: directError } = await useDirectChats();

// Taken on the server and reused in the browser, so the times match
const now = useState("chats-now", () => new Date().toISOString());

const route = useRoute();
const tab = ref<"events" | "groups" | "direct">(
	route.query.tab === "direct" ? "direct" : "events",
);
const tabs = [
	{ value: "events" as const, label: "Events" },
	{ value: "groups" as const, label: "Groups" },
	{ value: "direct" as const, label: "Direct" },
];

const search = ref("");
const matches = (texts: (string | undefined)[]) => {
	const query = search.value.trim().toLowerCase();
	return !query || texts.some((text) => text?.toLowerCase().includes(query));
};
const found = computed(() =>
	chats.value?.filter((chat) =>
		matches([chat.name, chat.lastMessage?.body, chat.lastMessage?.username]),
	),
);
const foundDirect = computed(() =>
	directChats.value?.filter((chat) =>
		matches([chat.partner.username, chat.lastMessage.body]),
	),
);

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
							class="divide-y divide-line rounded-card border border-line bg-white p-2"
						>
							<li
								v-for="chat in found"
								:key="chat.slug"
								class="py-2 first:pt-0 last:pb-0"
							>
								<ChatCard :chat="chat" :now="now" />
							</li>
						</ul>
						<p class="text-center text-sm text-muted">
							Event chats close {{ CHAT_TTL_HOURS }} h after the event
						</p>
					</div>
				</template>
				<UiSkeleton v-else />
			</template>

			<template v-else-if="tab === 'direct'">
				<UiAlert v-if="directError" type="error">
					{{ apiErrorMessage(directError) }}
				</UiAlert>

				<template v-else-if="foundDirect">
					<p v-if="directChats?.length === 0" class="text-base text-muted">
						Open someone's profile and tap the chat button to message them.
					</p>
					<p v-else-if="foundDirect.length === 0" class="text-base text-muted">
						No chats match “{{ search.trim() }}”.
					</p>
					<ul
						v-else
						class="divide-y divide-line rounded-card border border-line bg-white p-2"
					>
						<li
							v-for="chat in foundDirect"
							:key="chat.partner.username"
							class="py-2 first:pt-0 last:pb-0"
						>
							<ChatDirectCard :chat="chat" :now="now" />
						</li>
					</ul>
				</template>
				<UiSkeleton v-else />
			</template>

			<p v-else class="text-base text-muted">Group chats are coming soon.</p>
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
