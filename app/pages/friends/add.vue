<script setup lang="ts">
// Only for logged-in users, see app/middleware/auth.ts
// Find people by username (the + on the own friends list) and add them.
// Each result shows where you stand: Add, Requested, Accept or Friends
definePageMeta({ middleware: "auth" });

useHead({
	title: "Find friends",
});

const search = ref("");
const { users, pending, error, ready, term } = useUserSearch(search);
const { addFriend, acceptFriend } = useFriendActions();

// The one being added or accepted, its buttons wait
const busy = ref("");
const actionError = ref("");

const run = async (
	action: (username: string) => Promise<void>,
	username: string,
) => {
	busy.value = username;
	actionError.value = "";
	try {
		await action(username);
	} catch (error) {
		actionError.value = apiErrorMessage(error);
	} finally {
		busy.value = "";
	}
};
</script>

<template>
	<div class="space-y-4">
		<NavHeader close="/profile" title="Find friends" />

		<label class="relative block">
			<span class="sr-only">Search by username</span>
			<Icon
				name="nav:search"
				class="pointer-events-none absolute top-1/2 left-4 size-5 -translate-y-1/2 text-ink"
				aria-hidden="true"
			/>
			<input
				v-model="search"
				type="search"
				placeholder="Search by username"
				autocomplete="off"
				autocapitalize="off"
				class="field rounded-pill! pl-12"
			/>
		</label>

		<UiAlert v-if="actionError" type="error">{{ actionError }}</UiAlert>

		<p v-if="!ready" class="text-sm text-muted">
			Type at least {{ USER_SEARCH_MIN }} letters of a username.
		</p>
		<UiAlert v-else-if="error" type="error">
			{{ apiErrorMessage(error) }}
		</UiAlert>
		<p
			v-else-if="users && !users.length && !pending"
			class="text-base text-muted"
		>
			No one found for “{{ term }}”.
		</p>
		<ul v-else-if="users" class="space-y-2">
			<li
				v-for="person in users"
				:key="person.username"
				class="flex items-center gap-4 rounded-card bg-paper p-2 motion-safe:animate-fade-in"
			>
				<NuxtLink
					:to="`/users/${encodeURIComponent(person.username)}`"
					class="flex min-w-0 flex-1 items-center gap-4 rounded-card focus-visible:outline-2 focus-visible:outline-ink"
				>
					<UiAvatar
						:name="person.username"
						:photo="person.photo"
						class="size-14 text-section"
					/>
					<span class="truncate text-base font-bold text-ink hover:underline">
						{{ person.username }}
					</span>
				</NuxtLink>
				<UiButton
					v-if="person.friendship === 'none'"
					variant="primary"
					:disabled="busy === person.username"
					@click="run(addFriend, person.username)"
				>
					Add
				</UiButton>
				<UiButton
					v-else-if="person.friendship === 'incoming'"
					variant="success"
					:disabled="busy === person.username"
					@click="run(acceptFriend, person.username)"
				>
					Accept
				</UiButton>
				<UiTag
					v-else
					:type="person.friendship === 'friends' ? 'dark' : 'taupe'"
					class="mr-2"
				>
					{{ person.friendship === "friends" ? "Friends" : "Requested" }}
				</UiTag>
			</li>
		</ul>
		<UiSkeleton v-else />
	</div>
</template>
