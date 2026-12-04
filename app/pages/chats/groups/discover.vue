<script setup lang="ts">
// Find groups (from the Groups tab): public groups the user isn't in yet,
// newest first. The search filters them by name
definePageMeta({ middleware: "auth" });

const { t } = useI18n();
useHead({
	title: () => t("group.discoverTitle"),
});

const { groups, error } = await useDiscoverGroups();

const search = ref("");
const found = computed(() => {
	const query = search.value.trim().toLowerCase();
	return groups.value?.filter(
		(group) => !query || group.name.toLowerCase().includes(query),
	);
});
</script>

<template>
	<div class="space-y-4">
		<NavHeader back="/chats?tab=groups" :title="$t('group.discoverTitle')" />

		<label class="relative block">
			<span class="sr-only">{{ $t("group.search") }}</span>
			<Icon
				name="nav:search"
				class="pointer-events-none absolute top-1/2 left-4 size-5 -translate-y-1/2 text-ink"
				aria-hidden="true"
			/>
			<input
				v-model="search"
				type="search"
				:placeholder="$t('group.search')"
				class="field rounded-pill! pl-12"
			/>
		</label>

		<UiAlert v-if="error" type="error">
			{{ apiErrorMessage(error) }}
		</UiAlert>
		<template v-else-if="found">
			<p
				v-if="found.length === 0"
				class="text-base text-muted"
				aria-live="polite"
			>
				{{ groups?.length ? $t("group.noPublicMatch") : $t("group.noPublic") }}
			</p>
			<ul v-else class="space-y-2">
				<li v-for="group in found" :key="group.slug">
					<GroupCard :group="group" />
				</li>
			</ul>
		</template>
		<UiSkeleton v-else />
	</div>
</template>
