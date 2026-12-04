<script setup lang="ts">
// New direct chat (the nudge on the Direct tab): search everyone by username,
// friends or not, and tap someone to open the chat with them. Anyone logged
// in can message anyone (requireDirectPartner)
definePageMeta({ middleware: "auth", layout: "focus" });

const { t } = useI18n();
useHead({
	title: () => t("chat.newDirect"),
});

const search = ref("");
const { users, pending, error, ready, term } = useUserSearch(search);
</script>

<template>
	<div class="space-y-4">
		<NavHeader
			back="/chats?tab=direct"
			:title="$t('chat.newDirect')"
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
				class="field rounded-pill! pl-12"
			/>
		</label>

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
			<li v-for="person in users" :key="person.username">
				<NuxtLink
					:to="directChatUrl(person.username)"
					class="flex hover-grow-card items-center gap-4 rounded-card bg-paper p-2 focus-visible:outline-2 focus-visible:outline-ink motion-safe:animate-fade-in"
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
			</li>
		</ul>
		<UiSkeleton v-else />
	</div>
</template>
