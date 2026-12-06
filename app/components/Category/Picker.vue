<script setup lang="ts">
// Category field of the activity and group forms: a paper card with a label
// row (name, how many), the chosen ones as tiles and a dashed Add tile. Both
// open a popup with all categories: tap one to select it, tap again to
// deselect. v-model: the chosen ids. With max 1 a tap swaps the choice
// Category names in the app's language
const categoryName = useCategoryName();
const props = withDefaults(
	defineProps<{
		label: string;
		max: number;
		min?: number;
	}>(),
	{ min: 0 },
);
const categoryIds = defineModel<string[]>({ required: true });

const { categories: loaded, error } = await useCategories();
// Alphabetical in the app's language
const sortCategories = useSortCategories();
const categories = computed(() => sortCategories(loaded.value ?? []));

const open = ref(false);
const selected = computed(() =>
	categories.value.filter((c) => categoryIds.value.includes(c.id)),
);

// At the most: the other tiles in the popup are disabled (unless max is 1)
const full = computed(() => categoryIds.value.length >= props.max);
const toggle = (id: string) => {
	if (categoryIds.value.includes(id)) {
		categoryIds.value = categoryIds.value.filter((c) => c !== id);
	} else if (props.max === 1) {
		categoryIds.value = [id];
	} else {
		categoryIds.value = [...categoryIds.value, id];
	}
};

// "1 to 3" before one is chosen, then "2 of 3". "Optional" when none is
// required, nothing for a single one once it's chosen
const { t } = useI18n();
const count = computed(() => {
	const n = categoryIds.value.length;
	if (n)
		return props.max > 1 ? t("category.countOf", { n, max: props.max }) : "";
	return props.min
		? t("category.range", { min: props.min, max: props.max })
		: t("common.optional");
});
</script>

<template>
	<fieldset class="min-w-0 space-y-3 rounded-card bg-paper p-4">
		<legend class="sr-only">{{ label }}</legend>
		<p class="flex justify-between type-label">
			<span aria-hidden="true">{{ label }}</span>
			<span>{{ count }}</span>
		</p>
		<div class="space-y-2">
			<UiAlert v-if="error" type="error">
				{{ apiErrorMessage(error) }}
			</UiAlert>
			<!-- The chosen ones as tiles, + opens the picker. Tapping a tile
			     opens it too, so nothing is removed by accident. Edge to edge of
			     the card (-mx-4) -->
			<ul
				class="-mx-4 -my-1 flex scrollbar-none items-center gap-2 overflow-x-auto overflow-y-hidden px-4 py-1"
			>
				<li v-for="category in selected" :key="category.id" class="shrink-0">
					<CategoryTile
						:slug="category.slug"
						:icon="category.icon"
						:name="categoryName(category)"
						on-paper
						@click="open = true"
					/>
				</li>
				<!-- Dashed tile, same size as the chosen ones: a small ink circle
				     with a thick cream plus over "Add". Gone once the most are
				     chosen (tapping a tile still opens the picker). The plus is
				     drawn inline: icons are masks, so their stroke can't be made
				     thicker -->
				<li v-if="!full" class="shrink-0">
					<button
						type="button"
						class="flex size-28 hover-grow cursor-pointer flex-col items-center justify-center gap-2 rounded-card border-2 border-dashed border-muted/40 text-sm font-bold text-ink focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink"
						:aria-label="$t('category.addField', { field: label })"
						@click="open = true"
					>
						<span
							class="grid size-8 place-items-center rounded-pill bg-ink text-cream"
						>
							<svg
								viewBox="0 0 16 16"
								class="size-3"
								fill="none"
								stroke="currentColor"
								stroke-width="3"
								stroke-linecap="round"
								aria-hidden="true"
							>
								<path
									d="M8.1 2.2C7.9 5.7 7.9 10.1 8 13.8M2.2 8.1C5.8 7.8 10.1 7.9 13.8 8.2"
								/>
							</svg>
						</span>
						{{ $t("common.add") }}
					</button>
				</li>
			</ul>
		</div>
		<UiDialog v-model:open="open" :title="label">
			<ul class="flex flex-wrap justify-center gap-2">
				<li v-for="category in categories" :key="category.id">
					<CategoryTile
						:slug="category.slug"
						:icon="category.icon"
						:name="categoryName(category)"
						:selected="categoryIds.includes(category.id)"
						:disabled="max > 1 && full && !categoryIds.includes(category.id)"
						@click="toggle(category.id)"
					/>
				</li>
			</ul>
			<UiButton variant="primary" class="w-full" @click="open = false">
				{{ $t("common.done") }}
			</UiButton>
		</UiDialog>
	</fieldset>
</template>
