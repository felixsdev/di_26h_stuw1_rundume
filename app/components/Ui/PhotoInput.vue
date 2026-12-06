<script setup lang="ts">
// Profile photo field (onboarding, profile edit): without a photo a dashed
// upload card, with one the photo as a circle (saved or just picked), the ×
// on its corner removes it. A picked photo is shrunk right away
// (usePickedPhoto); the page uploads it on submit. The activity cover has
// its own field (ActivityCoverField).
// v-model is a PhotoChange: undefined = unchanged, null = remove, Blob = new.
// current: URL of the saved photo (null = none)
// Usage: <UiPhotoInput v-model="photo" :current="profile.photo" />
const props = withDefaults(defineProps<{ current?: string | null }>(), {
	current: null,
});
const model = defineModel<PhotoChange>();

const { pickedUrl, reading, errorMessage, onPick } = usePickedPhoto(model);

const shown = computed(() =>
	model.value === undefined ? props.current : pickedUrl.value,
);

// With a saved photo: remove it on save. Without: just drop the picked one
const onRemove = () => {
	model.value = props.current ? null : undefined;
};
</script>

<template>
	<div class="space-y-2">
		<!-- No photo yet: the whole dashed card opens the file picker. The input
		     stays focusable, its focus ring shows on the label -->
		<label
			v-if="!shown"
			class="flex hover-grow-card cursor-pointer flex-col items-center justify-center gap-1 rounded-card border-2 border-dashed border-muted/40 bg-paper px-4 py-6 text-ink focus-within:outline-2 focus-within:outline-offset-2 focus-within:outline-ink"
		>
			<span class="mb-2 grid size-14 place-items-center rounded-pill bg-cream">
				<Icon name="nav:image" class="size-6" aria-hidden="true" />
			</span>
			<span class="text-base font-bold">
				{{ reading ? $t("ui.readingPhoto") : $t("ui.uploadPhoto") }}
			</span>
			<input
				type="file"
				accept="image/*"
				class="sr-only"
				:disabled="reading"
				@change="onPick"
			/>
		</label>
		<!-- With a photo: just the photo, the × removes it -->
		<div v-else class="relative w-fit">
			<img
				:src="shown"
				alt=""
				class="size-24 rounded-pill bg-gray object-cover"
			/>
			<button
				type="button"
				class="absolute -top-1 -right-3 grid size-11 hover-grow cursor-pointer place-items-center rounded-pill bg-paper text-ink drop-shadow-float focus-visible:outline-2 focus-visible:outline-ink"
				:aria-label="$t('ui.removePhoto')"
				@click="onRemove"
			>
				<Icon name="nav:close" class="size-5" aria-hidden="true" />
			</button>
		</div>
		<UiAlert v-if="errorMessage" type="error">{{ errorMessage }}</UiAlert>
	</div>
</template>
