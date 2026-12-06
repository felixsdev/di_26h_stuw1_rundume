<script setup lang="ts">
// Invite people to a group (Invite people on its info page), members only:
// any member may. Find people by username like Find friends; each result
// shows Invite, Invited (open invite) or Member. The invite shows up in their
// notifications to accept or decline.
// Focus layout: no bottom nav, back leads to the info page
definePageMeta({ middleware: "auth", layout: "focus" });

const route = useRoute();

// [slug] matches a single route segment, so it is always a string
const slug = () => route.params.slug as string;

const { group, error: groupError } = await useGroup(slug);

throwIfNotFound(groupError);

const { t } = useI18n();
useHead({
	title: () =>
		group.value
			? t("group.inviteTo", { name: group.value.name })
			: t("group.invite"),
});

const search = ref("");
const { people, pending, error, ready, term } = useGroupInviteSearch(
	slug,
	search,
);
const { invite } = useGroupActions();

// The one being invited, its button waits
const busy = ref("");
const { run, error: actionError } = useAction();
const onInvite = async (username: string) => {
	busy.value = username;
	await run(() => invite(slug(), username));
	busy.value = "";
};
</script>

<template>
	<div class="space-y-4">
		<NavHeader
			:back="`/chats/groups/${slug()}/info`"
			:title="$t('group.invitePeople')"
			:profile="false"
		/>

		<UiAlert v-if="groupError" type="error">
			{{ apiErrorMessage(groupError) }}
		</UiAlert>
		<UiAlert v-else-if="group && !group.isMember" type="error">
			{{ $t("group.onlyMembersInvite") }}
		</UiAlert>
		<template v-else>
			<label class="relative block">
				<span class="sr-only">{{ $t("friends.searchLabel") }}</span>
				<Icon
					name="nav:search"
					class="pointer-events-none absolute top-1/2 left-4 size-5 -translate-y-1/2 text-ink"
					aria-hidden="true"
				/>
				<input
					v-model="search"
					type="search"
					:placeholder="$t('friends.searchLabel')"
					autocomplete="off"
					autocapitalize="off"
					class="field pl-12"
				/>
			</label>

			<UiAlert v-if="actionError" type="error">{{ actionError }}</UiAlert>

			<p v-if="!ready" class="text-sm text-muted">
				{{ $t("friends.typeMore", { min: USER_SEARCH_MIN }) }}
			</p>
			<UiAlert v-else-if="error" type="error">
				{{ apiErrorMessage(error) }}
			</UiAlert>
			<p
				v-else-if="people && !people.length && !pending"
				class="text-base text-muted"
			>
				{{ $t("friends.noneFound", { term }) }}
			</p>
			<ul v-else-if="people" class="space-y-2">
				<!-- Like Find friends: the whole card opens the profile (the link's
				     ::after covers it), Invite is raised above that cover -->
				<li
					v-for="person in people"
					:key="person.username"
					class="relative flex hover-grow-card items-center gap-4 rounded-card bg-paper p-2 motion-safe:animate-fade-in"
				>
					<NuxtLink
						:to="userUrl(person.username)"
						class="flex min-w-0 flex-1 items-center gap-4 after:absolute after:inset-0 after:rounded-card focus-visible:outline-none focus-visible:after:outline-2 focus-visible:after:outline-ink"
					>
						<UiAvatar
							:name="person.username"
							:photo="person.photo"
							class="size-14 text-section"
						/>
						<span class="truncate text-base font-bold text-ink">
							{{ person.username }}
						</span>
					</NuxtLink>
					<UiButton
						v-if="person.state === 'none'"
						variant="primary"
						class="relative"
						:disabled="busy === person.username"
						@click="onInvite(person.username)"
					>
						{{
							busy === person.username
								? $t("common.sending")
								: $t("group.invite")
						}}
					</UiButton>
					<UiTag
						v-else
						:type="person.state === 'member' ? 'dark' : 'taupe'"
						class="mr-2"
					>
						{{
							person.state === "member"
								? $t("group.member")
								: $t("group.invited")
						}}
					</UiTag>
				</li>
			</ul>
			<UiSkeleton v-else />
		</template>
	</div>
</template>
