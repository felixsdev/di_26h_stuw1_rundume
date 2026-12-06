<script setup lang="ts">
// The LIKES_COUNT words someone likes, each with an icon
// (app/assets/icons/activities/), used on /profile/edit (onboarding has
// ProfileLikesPicker).
// Same rules as the API (shared/utils/limits.ts, activityIcons.ts).
// Compact: one row per word, its icon as a square paper button on the left
// (on its pastel blob color, dashed + while none is picked) that opens a
// popup with all icons. Picking one closes it.
// Optional: all empty is fine, once one word or icon is filled in all of
// them are required.
const likes = defineModel<string[]>({ required: true });
const icons = defineModel<string[]>("icons", { required: true });
const { t } = useI18n();
const examples = computed(() => t("profile.likes.examples").split(", "));
const required = computed(
	() => likes.value.some((word) => word.trim()) || icons.value.some(Boolean),
);

// Which word's icon the popup is picking (null = closed)
const picking = ref<number | null>(null);
const pickerOpen = computed({
	get: () => picking.value !== null,
	set: (open) => {
		if (!open) picking.value = null;
	},
});
const pick = (icon: string) => {
	if (picking.value === null) return;
	icons.value[picking.value] = icon;
	picking.value = null;
};

// A word without icon: the form's check lands on its hidden field, which
// opens the popup for it (the first one only, the popup shows one at a time)
const onMissingIcon = (index: number) => {
	if (picking.value === null) picking.value = index;
};
</script>

<template>
	<fieldset class="min-w-0 space-y-2">
		<legend class="mb-3 type-section">
			{{ $t("profile.likes.wordsYouLike", { count: LIKES_COUNT }) }}
		</legend>
		<div v-for="(_, index) in likes" :key="index" class="relative flex gap-2">
			<button
				type="button"
				class="grid w-18 shrink-0 hover-grow cursor-pointer place-items-center rounded-card focus-visible:outline-2 focus-visible:outline-ink"
				:class="
					icons[index]
						? iconBlob(icons[index]!).background
						: 'border-2 border-dashed border-muted/40 bg-paper'
				"
				:aria-label="
					icons[index]
						? $t('profile.likes.iconFor', {
								n: index + 1,
								icon: $t(`icons.${icons[index]}`),
							})
						: $t('profile.likes.pickIconFor', { n: index + 1 })
				"
				@click="picking = index"
			>
				<Icon
					v-if="icons[index]"
					:name="`activity:${icons[index]}`"
					class="size-9 text-ink"
					aria-hidden="true"
				/>
				<Icon
					v-else
					name="nav:create"
					class="size-6 text-muted"
					aria-hidden="true"
				/>
			</button>
			<!-- Required (once any like is filled in), so the form checks the icon
			     too. Not shown: an invalid one opens the popup instead -->
			<input
				:value="icons[index]"
				class="sr-only"
				tabindex="-1"
				aria-hidden="true"
				:required
				@invalid="onMissingIcon(index)"
			/>
			<!-- The wrapper stretches: UiInput hands its class to the <input> -->
			<div class="min-w-0 flex-1">
				<UiInput
					v-model="likes[index]!"
					:label="$t('profile.likes.word', { n: index + 1 })"
					:placeholder="examples[index]"
					type="text"
					:minlength="LIKE_MIN"
					:maxlength="LIKE_MAX"
					:pattern="`${LIKE_CHARACTERS}+`"
					:title="$t('profile.likes.wordTitle')"
					:required
				/>
			</div>
		</div>

		<UiDialog
			v-model:open="pickerOpen"
			:title="
				picking !== null && likes[picking]
					? $t('profile.likes.iconForWord', { word: likes[picking] })
					: $t('profile.likes.pickIcon')
			"
		>
			<ActivityIconGrid
				:selected="picking !== null ? icons[picking] : null"
				@pick="pick"
			/>
		</UiDialog>
	</fieldset>
</template>
