<script setup lang="ts">
// Only for logged-in users, see app/middleware/auth.ts. Focus layout: no
// bottom nav, and the header has no bell or profile button.
// Find people by username (the + on the own friends list) and add them.
// Each result shows where you stand: Add, Requested, Accept or Friends
definePageMeta({ middleware: "auth", layout: "focus" });

const { t } = useI18n();
useHead({
	title: () => t("profile.findFriends"),
});

const search = ref("");
const { users, pending, error, ready, term } = useUserSearch(search);
const { addFriend, acceptFriend } = useFriendActions();

// The one being added or accepted, its buttons wait
const busy = ref("");
const { run: runAction, error: actionError } = useAction();

const run = async (
	action: (username: string) => Promise<void>,
	username: string,
) => {
	busy.value = username;
	await runAction(() => action(username));
	busy.value = "";
};
</script>

<template>
	<div class="space-y-4">
		<NavHeader
			back="/profile"
			:title="$t('profile.findFriends')"
			:profile="false"
		/>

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
			v-else-if="users && !users.length && !pending"
			class="text-base text-muted"
		>
			{{ $t("friends.noneFound", { term }) }}
		</p>
		<ul v-else-if="users" class="space-y-2">
			<!-- The whole card opens the profile (like the friends list): the
			     link's ::after covers it. A button can't sit inside a link, so
			     Add and Accept are raised above that cover (relative) -->
			<li
				v-for="person in users"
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
					v-if="person.friendship === 'none'"
					variant="primary"
					class="relative"
					:disabled="busy === person.username"
					@click="run(addFriend, person.username)"
				>
					{{
						busy === person.username
							? $t("common.sending")
							: $t("profile.friend.add")
					}}
				</UiButton>
				<UiButton
					v-else-if="person.friendship === 'incoming'"
					variant="success"
					class="relative"
					:disabled="busy === person.username"
					@click="run(acceptFriend, person.username)"
				>
					{{
						busy === person.username
							? $t("profile.friend.accepting")
							: $t("profile.friend.accept")
					}}
				</UiButton>
				<UiTag
					v-else
					:type="person.friendship === 'friends' ? 'dark' : 'taupe'"
					class="mr-2"
				>
					{{
						person.friendship === "friends"
							? $t("profile.friend.friends")
							: $t("profile.friend.requested")
					}}
				</UiTag>
			</li>
		</ul>
		<UiSkeleton v-else />
	</div>
</template>
