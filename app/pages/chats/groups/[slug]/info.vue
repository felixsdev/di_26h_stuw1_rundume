<script setup lang="ts">
// A group's info page (from the chat header), members only, laid out like an
// activity or a profile: the hero (cover, name, Public/Private and category
// tags, description), then the members (avatars, a tap opens the list) and
// the upcoming group activities (+ New activity). Any member invites people
// (Invite, /chats/groups/:slug/invite). Action bar: Edit (owner) or Leave
// (everyone else), Chat and, for public groups, Share. The owner also makes
// a member owner or removes them (tap them in the list). Each asks first.
// Nobody leaves while they're in an upcoming activity of the group (the API
// refuses it, the popup says so instead of asking).
// Focus layout: no bottom nav, back leads to the chat
definePageMeta({ middleware: "auth", layout: "focus" });

const route = useRoute();

// [slug] matches a single route segment, so it is always a string
const slug = () => route.params.slug as string;

const { group: view, error } = await useGroup(slug);
const { leaveGroup, removeMember, makeOwner } = useGroupActions();
// The logged-in user's username (to leave), from the cached profile
const { profile } = await useProfile();

throwIfNotFound(error, "Group not found");

// Non-members (e.g. just removed) go to the chat page, which offers to join
const group = computed(() => (view.value?.isMember ? view.value : null));
watch(
	() => view.value?.isMember,
	(isMember) => {
		if (isMember === false)
			navigateTo(`/chats/groups/${slug()}`, { replace: true });
	},
	{ immediate: true },
);

useHead({
	title: () => group.value?.name ?? "Group",
});

// Upcoming group activities you're in (your own, joined or asked to join):
// while there are any, you can't leave (the same rule as the API)
const keepingActivities = computed(
	() =>
		group.value?.activities.filter(
			(a) =>
				a.status === "owner" ||
				a.status === "accepted" ||
				a.status === "pending",
		) ?? [],
);
const leaveBlocked = computed(
	() => confirm.value?.kind === "leave" && keepingActivities.value.length > 0,
);
const leaveText = computed(() => {
	const names = keepingActivities.value.map((a) => `“${a.name}”`);
	if (names.length) {
		return `You're in upcoming activities of this group: ${names.join(", ")}. Leave them (your own: delete them or move them out of the group) or wait until they have started, then you can leave.`;
	}
	return group.value?.isPublic
		? "Leave this group? You can join again in Discover."
		: "Leave this group? You can only join again when a member invites you.";
});

// One confirmation popup for every action here
type Confirm =
	| { kind: "leave" }
	| { kind: "remove"; username: string }
	| { kind: "owner"; username: string };
const confirm = ref<Confirm | null>(null);
const confirmOpen = computed({
	get: () => confirm.value !== null,
	set: (open) => {
		if (!open) confirm.value = null;
	},
});
const confirmText = computed(() => {
	const c = confirm.value;
	if (!c) return { title: "", text: "", button: "" };
	return {
		leave: {
			title: leaveBlocked.value ? "You can't leave yet" : "Leave group",
			text: leaveText.value,
			button: "Yes, leave",
		},
		remove: {
			title: "Remove member",
			text: `Remove ${"username" in c ? c.username : ""} from the group? Not possible while they're in one of its upcoming activities.`,
			button: "Yes, remove",
		},
		owner: {
			title: "Make owner",
			text: `Make ${"username" in c ? c.username : ""} the owner? You stay a member, but can't edit the group anymore.`,
			button: "Yes, make owner",
		},
	}[c.kind];
});

// The member tapped by the owner: Show profile, Make owner, Remove
const picked = ref<string | null>(null);
const pickedOpen = computed({
	get: () => picked.value !== null,
	set: (open) => {
		if (!open) picked.value = null;
	},
});
const pick = (username: string) => {
	membersOpen.value = false;
	picked.value = username;
};

// All members in a popup, like "Who's going" on an activity
const membersOpen = ref(false);
// Avatars on the members card, like the friends on a profile
const membersPreview = computed(
	() => group.value?.members.slice(0, PROFILE_FRIENDS_PREVIEW) ?? [],
);
const ask = (next: Confirm) => {
	picked.value = null;
	actionError.value = "";
	confirm.value = next;
};

const { run, pending, error: actionError } = useAction();
const onConfirm = () =>
	run(async () => {
		const c = confirm.value;
		const g = group.value;
		if (!c || !g) return;
		if (c.kind === "leave") {
			if (!profile.value) return;
			// Replace, so Back doesn't return here
			await leaveGroup(g.slug, profile.value.username);
			await navigateTo("/chats?tab=groups", { replace: true });
		} else if (c.kind === "remove") {
			await removeMember(g.slug, c.username);
		} else {
			await makeOwner(g.slug, c.username);
		}
		confirm.value = null;
	});

const NuxtLink = resolveComponent("NuxtLink");
</script>

<template>
	<div>
		<NavHeader :back="`/chats/groups/${slug()}`" transparent :profile="false" />

		<UiAlert v-if="error" type="error" class="mt-4">
			{{ apiErrorMessage(error) }}
		</UiAlert>

		<template v-else-if="group">
			<!-- Hero, like activities and profiles. -mt-17 undoes the page
			     padding and the header row, so it starts at the top of the
			     screen, behind the fixed header -->
			<UiHero
				:title="group.name"
				:photo="group.photo"
				:icon="group.icon"
				class="-mt-17 motion-safe:animate-fade-in"
			>
				<template #aside>
					<p class="flex flex-wrap gap-2">
						<UiTag>
							<Icon
								:name="group.isPublic ? 'nav:globe' : 'nav:lock'"
								class="size-3.5"
								aria-hidden="true"
							/>
							{{ group.isPublic ? "Public" : "Private" }}
						</UiTag>
						<UiTag v-for="category in group.categories" :key="category.id">
							{{ category.name }}
						</UiTag>
					</p>
				</template>
				<!-- Under the title like an activity's description -->
				<p
					v-if="group.description"
					class="pt-2 text-intro font-medium whitespace-pre-line text-ink"
				>
					{{ group.description }}
				</p>
			</UiHero>

			<!-- 24 px under the title, sections 32 px apart (styleguide) -->
			<div class="mt-6 space-y-8 motion-safe:animate-fade-in">
				<!-- Like the friends card on a profile -->
				<section class="space-y-3">
					<h2 class="type-section">Members</h2>
					<button
						type="button"
						aria-haspopup="dialog"
						class="group flex w-full press-card cursor-pointer items-center gap-4 rounded-card bg-paper p-4 text-left focus-visible:outline-2 focus-visible:outline-ink"
						@click="membersOpen = true"
					>
						<span class="flex -space-x-2">
							<UiAvatar
								v-for="member in membersPreview"
								:key="member.username"
								:name="member.username"
								:photo="member.photo"
								class="size-10 border-2 border-paper text-base"
							/>
						</span>
						<span class="min-w-0 flex-1 text-base font-bold text-ink">
							{{ group.members.length }}
							{{ group.members.length === 1 ? "member" : "members" }}
						</span>
						<Icon
							name="nav:chevron-right"
							class="size-5 shrink-0 text-muted transition-transform duration-300 group-hover:translate-x-1 motion-reduce:transition-none"
							aria-hidden="true"
						/>
					</button>
					<UiButton class="w-full" :to="`/chats/groups/${group.slug}/invite`">
						<Icon name="nav:user-plus" class="size-5" aria-hidden="true" />
						Invite people
					</UiButton>
				</section>

				<section class="space-y-3">
					<h2 class="type-section">Activities</h2>
					<p v-if="!group.activities.length" class="text-base text-muted">
						No upcoming activities yet.
					</p>
					<ul v-else class="space-y-2">
						<li v-for="activity in group.activities" :key="activity.id">
							<ActivityCard :activity="activity" />
						</li>
					</ul>
					<UiButton class="w-full" :to="`/activities/new?group=${group.slug}`">
						<Icon name="nav:create" class="size-5" aria-hidden="true" />
						New activity
					</UiButton>
				</section>
			</div>

			<!-- Like the activity page: Edit (owner) or Leave, the chat, then
			     Share as an icon (public groups only: private ones invite) -->
			<UiActionBar fixed>
				<div class="flex gap-2">
					<UiButton
						v-if="group.isOwner"
						:to="`/chats/groups/${group.slug}/edit`"
						variant="soft"
						class="flex-1"
					>
						<Icon name="nav:pencil" class="size-5" aria-hidden="true" />
						Edit
					</UiButton>
					<UiButton
						v-else
						variant="soft"
						class="flex-1"
						@click="ask({ kind: 'leave' })"
					>
						<Icon name="nav:log-out" class="size-5" aria-hidden="true" />
						Leave
					</UiButton>
					<UiButton
						:to="`/chats/groups/${group.slug}`"
						variant="primary"
						class="flex-1"
					>
						<Icon name="nav:chats" class="size-5" aria-hidden="true" />
						Chat
					</UiButton>
					<UiShareButton
						v-if="group.isPublic"
						icon
						kind="group"
						:title="group.name"
						:path="`/chats/groups/${group.slug}`"
					/>
				</div>
			</UiActionBar>

			<!-- Rows like "Who's going": the owner taps others for actions,
			     everyone else (and the owner's own row) leads to the profile -->
			<UiDialog v-model:open="membersOpen" title="Members">
				<ul class="rounded-card bg-paper px-4 py-1">
					<li v-for="member in group.members" :key="member.username">
						<component
							:is="group.isOwner && !member.isOwner ? 'button' : NuxtLink"
							:type="group.isOwner && !member.isOwner ? 'button' : undefined"
							:to="
								group.isOwner && !member.isOwner
									? undefined
									: userUrl(member.username)
							"
							class="group flex min-h-12 w-full press-card cursor-pointer items-center gap-4 py-3 text-left focus-visible:outline-2 focus-visible:outline-ink"
							@click="
								group.isOwner && !member.isOwner
									? pick(member.username)
									: (membersOpen = false)
							"
						>
							<UiAvatar
								:name="member.username"
								:photo="member.photo"
								class="size-10 text-base"
							/>
							<span class="min-w-0 flex-1 truncate text-base font-bold">
								{{ member.username }}
							</span>
							<UiTag v-if="member.isOwner" type="info">Owner</UiTag>
							<Icon
								name="nav:chevron-right"
								class="size-5 shrink-0 text-muted transition-transform duration-300 group-hover:translate-x-1 motion-reduce:transition-none"
								aria-hidden="true"
							/>
						</component>
					</li>
				</ul>
			</UiDialog>

			<UiDialog v-model:open="pickedOpen" :title="picked ?? ''">
				<div v-if="picked" class="space-y-2">
					<UiLinkRow :to="userUrl(picked)">Show profile</UiLinkRow>
					<UiButton
						class="w-full"
						@click="ask({ kind: 'owner', username: picked })"
					>
						Make owner
					</UiButton>
					<UiButton
						class="w-full"
						@click="ask({ kind: 'remove', username: picked })"
					>
						Remove from group
					</UiButton>
				</div>
			</UiDialog>

			<UiDialog v-model:open="confirmOpen" :title="confirmText.title">
				<div class="space-y-4">
					<p class="text-base font-medium">{{ confirmText.text }}</p>
					<UiAlert v-if="actionError" type="error">{{ actionError }}</UiAlert>
					<UiButton
						v-if="leaveBlocked"
						class="w-full"
						@click="confirm = null"
					>
						OK
					</UiButton>
					<div v-else class="grid grid-cols-2 gap-2">
						<UiButton :disabled="pending" @click="confirm = null">
							Cancel
						</UiButton>
						<UiButton
							variant="danger-solid"
							:disabled="pending"
							@click="onConfirm"
						>
							{{ pending ? "One moment..." : confirmText.button }}
						</UiButton>
					</div>
				</div>
			</UiDialog>
		</template>
		<UiSkeleton v-else class="mt-4" />
	</div>
</template>
