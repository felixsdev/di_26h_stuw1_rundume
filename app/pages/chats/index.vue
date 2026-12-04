<script setup lang="ts">
// The chats of the logged-in user, in tabs: Activities (one per activity they
// created or joined, until it is deleted, 24 h after it ends), Groups (the
// groups they're in; New group and Discover groups lead to their own pages)
// and Direct (one per person, started from their profile). Latest message
// first. The search filters the chats by name and last message.
// ?tab=groups / ?tab=direct opens that tab
definePageMeta({ middleware: "auth" });

useHead({
	title: "Chats",
});

const { chats, error } = await useChats();
const { chats: directChats, error: directError } = await useDirectChats();
const { groups, error: groupsError } = await useGroupChats();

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
				<div class="flex gap-2">
					<UiButton variant="primary" class="flex-1" to="/chats/groups/new">
						<Icon name="nav:create" class="size-5" aria-hidden="true" />
						New group
					</UiButton>
					<UiButton
						variant="secondary"
						class="flex-1"
						to="/chats/groups/discover"
					>
						<Icon name="nav:discover" class="size-5" aria-hidden="true" />
						Discover groups
					</UiButton>
				</div>

				<UiAlert v-if="groupsError" type="error">
					{{ apiErrorMessage(groupsError) }}
				</UiAlert>
				<template v-else-if="foundGroups">
					<p v-if="groups?.length === 0" class="text-base text-muted">
						Create a group or discover one to join.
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
			</template>
		</UiTabs>
	</div>
</template>
