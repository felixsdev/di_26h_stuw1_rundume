<script setup lang="ts">
// The chats of the logged-in user, in tabs: Activities (one per activity they
// created or joined, until it is deleted, 24 h after it ends), Groups (the
// groups they're in; New group and Discover groups lead to their own pages)
// and Direct (one per person, started from their profile). Latest message
// first. The search filters the chats by name and last message.
// ?tab=groups / ?tab=direct opens that tab. Stays alive while another tab
// of the bottom nav is open (useTabPage)
definePageMeta({ middleware: "auth", keepalive: true, scrollToTop: false });
const { active } = useTabPage();

const { t } = useI18n();
useHead({
	title: () => t("nav.chats"),
});

// Kept in the URL, so coming back to Chats opens the same tab
const tab = useTab(["activities", "groups", "direct"]);

// All three load, but only the tab shown listens for new messages (each
// chat is its own Realtime channel), and none while the page is hidden; a
// tab shown again reloads its list
const { chats, error } = await useChats({
	live: () => active.value && tab.value === "activities",
});
const { chats: directChats, error: directError } = await useDirectChats({
	live: () => active.value && tab.value === "direct",
});
const { groups, error: groupsError } = await useGroupChats({
	live: () => active.value && tab.value === "groups",
});

// Taken on the server and reused in the browser, so the times match
const now = useNow("chats");
const tabs = computed(() => [
	{ value: "activities" as const, label: t("chat.tabs.activities") },
	{ value: "groups" as const, label: t("chat.tabs.groups") },
	{ value: "direct" as const, label: t("chat.tabs.direct") },
]);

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
		<NavHeader :title="$t('nav.chats')" />

		<label class="relative block">
			<span class="sr-only">{{ $t("chat.search") }}</span>
			<Icon
				name="nav:search"
				class="pointer-events-none absolute top-1/2 left-4 size-5 -translate-y-1/2 text-ink"
				aria-hidden="true"
			/>
			<input
				v-model="search"
				type="search"
				:placeholder="$t('chat.search')"
				class="field pl-12"
			/>
		</label>

		<UiTabs v-model="tab" :label="$t('nav.chats')" :tabs="tabs">
			<template v-if="tab === 'activities'">
				<UiAlert v-if="error" type="error">
					{{ apiErrorMessage(error) }}
				</UiAlert>

				<template v-else-if="found">
					<p v-if="chats?.length === 0" class="text-base text-muted">
						{{ $t("chat.emptyActivities") }}
					</p>
					<p v-else-if="found.length === 0" class="text-base text-muted">
						{{ $t("chat.noMatch", { term: search.trim() }) }}
					</p>
					<ul v-else class="space-y-2">
						<li v-for="chat in found" :key="chat.slug">
							<ChatCard :chat="chat" :now="now" />
						</li>
					</ul>
					<UiNudgeCard
						v-if="!search.trim()"
						to="/"
						:title="$t('chat.nudgeActivities')"
						:text="$t('chat.nudgeActivitiesText')"
					/>
					<p v-if="found.length > 0" class="text-center text-sm text-muted">
						{{ $t("chat.closeAfter", { hours: CHAT_TTL_HOURS }) }}
					</p>
				</template>
				<UiSkeleton v-else />
			</template>

			<template v-else-if="tab === 'direct'">
				<UiAlert v-if="directError" type="error">
					{{ apiErrorMessage(directError) }}
				</UiAlert>

				<template v-else-if="foundDirect">
					<p v-if="directChats?.length === 0" class="text-base text-muted">
						{{ $t("chat.emptyDirect") }}
					</p>
					<p v-else-if="foundDirect.length === 0" class="text-base text-muted">
						{{ $t("chat.noMatch", { term: search.trim() }) }}
					</p>
					<ul v-else class="space-y-2">
						<li v-for="chat in foundDirect" :key="chat.partner.username">
							<ChatDirectCard :chat="chat" :now="now" />
						</li>
					</ul>
					<UiNudgeCard
						v-if="!search.trim()"
						to="/chats/direct"
						:title="$t('chat.nudgeDirect')"
						:text="$t('chat.nudgeDirectText')"
					/>
				</template>
				<UiSkeleton v-else />
			</template>

			<template v-else>
				<UiAlert v-if="groupsError" type="error">
					{{ apiErrorMessage(groupsError) }}
				</UiAlert>
				<template v-else-if="foundGroups">
					<p v-if="groups?.length === 0" class="text-base text-muted">
						{{ $t("chat.emptyGroups") }}
					</p>
					<p v-else-if="foundGroups.length === 0" class="text-base text-muted">
						{{ $t("chat.noGroupsMatch", { term: search.trim() }) }}
					</p>
					<ul v-else class="space-y-2">
						<li v-for="group in foundGroups" :key="group.slug">
							<ChatGroupCard :group="group" :now="now" />
						</li>
					</ul>
					<!-- The tab's one action, after the list; Discover is the
					     nudge card below -->
					<UiButton variant="primary" class="w-full" to="/chats/groups/new">
						<Icon name="nav:create" class="size-5" aria-hidden="true" />
						{{ $t("chat.newGroup") }}
					</UiButton>
					<UiNudgeCard
						v-if="!search.trim()"
						to="/chats/groups/discover"
						:title="$t('chat.nudgeGroups')"
						:text="$t('chat.nudgeGroupsText')"
					/>
				</template>
				<UiSkeleton v-else />
			</template>
		</UiTabs>
	</div>
</template>
