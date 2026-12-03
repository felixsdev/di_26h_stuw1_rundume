<script setup lang="ts">
// The chats of the logged-in user, in tabs: Activities (one per activity they
// created or joined, until it is deleted, 24 h after it ends), Groups (the
// groups they're in, then Discover: public groups to join, by category) and
// Direct (one per person, started from their profile). Latest message first.
// The search filters the chats by name and last message (and Discover by
// name). ?tab=groups / ?tab=direct opens that tab
definePageMeta({ middleware: "auth" });

useHead({
	title: "Chats",
});

const { chats, error } = await useChats();
const { chats: directChats, error: directError } = await useDirectChats();
const { groups, error: groupsError } = await useGroupChats();
const { groups: discover, error: discoverError } = await useDiscoverGroups();

// Taken on the server and reused in the browser, so the times match
const now = useState("chats-now", () => new Date().toISOString());

// Kept in the URL, so coming back to Chats opens the same tab
const tab = useTab(["activities", "groups", "direct"]);
const tabs = [
	{ value: "activities" as const, label: "Activities" },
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
const foundGroups = computed(() =>
	groups.value?.filter((group) =>
		matches([group.name, group.lastMessage?.body, group.lastMessage?.username]),
	),
);

// Discover: the categories its groups have (by name), one picked at a time
// (null = all). A group shows under each of its categories
const discoverCategory = ref<string | null>(null);
const discoverCategories = computed(() => {
	const byId = new Map(
		(discover.value ?? []).flatMap((group) =>
			group.categories.map((category) => [category.id, category] as const),
		),
	);
	return [...byId.values()].sort((a, b) => a.name.localeCompare(b.name));
});
const foundDiscover = computed(() =>
	discover.value?.filter(
		(group) =>
			(!discoverCategory.value ||
				group.categories.some((c) => c.id === discoverCategory.value)) &&
			matches([group.name]),
	),
);
const pickCategory = (id: string) => {
	discoverCategory.value = discoverCategory.value === id ? null : id;
};
</script>

<template>
	<div class="space-y-4">
		<NavHeader title="Chats" />

		<label class="relative block">
			<span class="sr-only">Search chats</span>
			<Icon
				name="nav:search"
				class="pointer-events-none absolute top-1/2 left-4 size-5 -translate-y-1/2 text-ink"
				aria-hidden="true"
			/>
			<input
				v-model="search"
				type="search"
				placeholder="Search chats"
				class="field rounded-pill! pl-12"
			/>
		</label>

		<UiTabs v-model="tab" label="Chats" :tabs="tabs">
			<template v-if="tab === 'activities'">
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
						<p class="text-center text-sm text-muted">
							Activity chats close {{ CHAT_TTL_HOURS }} h after the activity
						</p>
						<ul class="space-y-2">
							<li v-for="chat in found" :key="chat.slug">
								<ChatCard :chat="chat" :now="now" />
							</li>
						</ul>
					</div>
					<UiNudgeCard
						v-if="!search.trim()"
						to="/"
						title="More people, more chats"
						text="Join an activity near you"
					/>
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
					<ul v-else class="space-y-2">
						<li v-for="chat in foundDirect" :key="chat.partner.username">
							<ChatDirectCard :chat="chat" :now="now" />
						</li>
					</ul>
					<UiNudgeCard
						v-if="!search.trim()"
						to="/friends/add"
						title="Know someone here?"
						text="Find friends and say hi"
					/>
				</template>
				<UiSkeleton v-else />
			</template>

			<template v-else>
				<UiButton variant="primary" class="w-full" to="/chats/groups/new">
					<Icon name="nav:create" class="size-5" aria-hidden="true" />
					New group
				</UiButton>

				<UiAlert v-if="groupsError" type="error">
					{{ apiErrorMessage(groupsError) }}
				</UiAlert>
				<template v-else-if="foundGroups">
					<p v-if="groups?.length === 0" class="text-base text-muted">
						Create a group or join one below.
					</p>
					<p v-else-if="foundGroups.length === 0" class="text-base text-muted">
						No groups match “{{ search.trim() }}”.
					</p>
					<ul v-else class="space-y-2">
						<li v-for="group in foundGroups" :key="group.slug">
							<ChatGroupCard :group="group" :now="now" />
						</li>
					</ul>
				</template>
				<UiSkeleton v-else />

				<section class="space-y-3 pt-4">
					<h2 class="type-section">Discover</h2>
					<UiAlert v-if="discoverError" type="error">
						{{ apiErrorMessage(discoverError) }}
					</UiAlert>
					<template v-else-if="foundDiscover">
						<!-- Category chips, like the date chips on category pages -->
						<ul
							v-if="discoverCategories.length"
							class="-mx-4 -my-1 flex scrollbar-none gap-2 overflow-x-auto overflow-y-hidden px-4 py-1"
						>
							<li
								v-for="category in discoverCategories"
								:key="category.id"
								class="shrink-0"
							>
								<button
									type="button"
									:aria-pressed="discoverCategory === category.id"
									class="chip hover-grow"
									@click="pickCategory(category.id)"
								>
									{{ category.name }}
								</button>
							</li>
						</ul>
						<p
							v-if="foundDiscover.length === 0"
							class="text-base text-muted"
							aria-live="polite"
						>
							{{
								discover?.length
									? "No public groups match."
									: "No public groups to join yet."
							}}
						</p>
						<ul v-else class="space-y-2">
							<li v-for="group in foundDiscover" :key="group.slug">
								<GroupCard :group="group" />
							</li>
						</ul>
					</template>
					<UiSkeleton v-else />
				</section>
			</template>
		</UiTabs>
	</div>
</template>
