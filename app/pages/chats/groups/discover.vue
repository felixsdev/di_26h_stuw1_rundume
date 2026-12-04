<script setup lang="ts">
// Find groups (from the Groups tab): public groups the user isn't in yet,
// newest first. The search filters them by name, the chips by category (one
// at a time, a group shows under each of its categories)
// Category names in the app's language
const categoryName = useCategoryName();
definePageMeta({ middleware: "auth" });

const { t } = useI18n();
useHead({
	title: () => t("group.discoverTitle"),
});

const { groups, error } = await useDiscoverGroups();

const search = ref("");
// The categories its groups have (by name). null = all
const category = ref<string | null>(null);
const categories = computed(() => {
	const byId = new Map(
		(groups.value ?? []).flatMap((group) =>
			group.categories.map((c) => [c.id, c] as const),
		),
	);
	return [...byId.values()].sort((a, b) => a.name.localeCompare(b.name));
});
const found = computed(() => {
	const query = search.value.trim().toLowerCase();
	return groups.value?.filter(
		(group) =>
			(!category.value ||
				group.categories.some((c) => c.id === category.value)) &&
			(!query || group.name.toLowerCase().includes(query)),
	);
});
const pickCategory = (id: string) => {
	category.value = category.value === id ? null : id;
};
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
			<!-- Category chips, like the date chips on category pages -->
			<ul
				v-if="categories.length"
				class="-mx-4 -my-1 flex scrollbar-none gap-2 overflow-x-auto overflow-y-hidden px-4 py-1"
			>
				<li v-for="c in categories" :key="c.id" class="shrink-0">
					<button
						type="button"
						:aria-pressed="category === c.id"
						class="chip hover-grow"
						@click="pickCategory(c.id)"
					>
						{{ categoryName(c) }}
					</button>
				</li>
			</ul>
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
