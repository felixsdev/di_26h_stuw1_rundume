<script setup lang="ts">
// Photo field of a form: without a photo a dashed upload card, with one the
// photo (saved or just picked): a tap picks another, the × in the corner
// removes it. A picked photo is
// shrunk right away (utils/resizePhoto.ts); the page uploads it on submit.
// v-model is a PhotoChange: undefined = unchanged, null = remove, Blob = new.
// current: URL of the saved photo (null = none). shape: wide (activity
// cover) or round (profile photo)
// Usage: <UiPhotoInput v-model="photo" label="Photo" :current="activity.photo" />
const props = withDefaults(
	defineProps<{
		// Left out when the field is labelled around it
		label?: string;
		current?: string | null;
		shape?: "wide" | "round";
	}>(),
	{ current: null, shape: "wide" },
);
const model = defineModel<PhotoChange>();

// A preview URL for a picked photo; released when it's replaced or the
// field goes away, so the browser can free the memory
const pickedUrl = ref<string | null>(null);
watch(
	model,
	(change) => {
		if (pickedUrl.value) URL.revokeObjectURL(pickedUrl.value);
		pickedUrl.value = change ? URL.createObjectURL(change) : null;
	},
	{ immediate: true },
);
onBeforeUnmount(() => {
	if (pickedUrl.value) URL.revokeObjectURL(pickedUrl.value);
});

const shown = computed(() =>
	model.value === undefined ? props.current : pickedUrl.value,
);

const reading = ref(false);
const errorMessage = ref("");

const onPick = async (event: Event) => {
	const input = event.target as HTMLInputElement;
	const file = input.files?.[0];
	// Cleared, so picking the same file again still fires change
	input.value = "";
	if (!file) return;
	errorMessage.value = "";
	reading.value = true;
	try {
		model.value = await resizePhoto(file);
	} catch {
		errorMessage.value = "This photo can't be read, try a JPEG or PNG";
	} finally {
		reading.value = false;
	}
};

// With a saved photo: remove it on save. Without: just drop the picked one
const onRemove = () => {
	model.value = props.current ? null : undefined;
};
</script>

<template>
	<div class="space-y-2">
		<span v-if="label" class="block text-sm font-medium text-ink">
			{{ label }}
		</span>
		<!-- No photo yet: the whole dashed card opens the file picker. The input
		     stays focusable, its focus ring shows on the label -->
		<label
			v-if="!shown"
			class="flex hover-grow-card cursor-pointer flex-col items-center gap-1 rounded-card border-2 border-dashed border-muted/40 bg-paper px-4 py-6 text-center focus-within:outline-2 focus-within:outline-offset-2 focus-within:outline-ink"
		>
			<span
				class="mb-2 grid size-14 place-items-center rounded-pill bg-cream text-ink"
			>
				<Icon name="nav:image" class="size-6" aria-hidden="true" />
			</span>
			<span class="font-bold text-ink">
				{{
					reading
						? "Reading..."
						: shape === "round"
							? "Upload profile photo"
							: "Upload cover photo"
				}}
			</span>
			<span class="text-sm text-muted">
				{{
					shape === "round"
						? "A square photo works best"
						: "Optional · landscape works best"
				}}
			</span>
			<input
				type="file"
				accept="image/*"
				class="sr-only"
				:disabled="reading"
				@change="onPick"
			/>
		</label>
		<!-- With a photo: a tap picks another. The × sits beside the label, not
		     in it (no button inside a label) -->
		<div v-else class="relative" :class="shape === 'round' && 'w-fit'">
			<label
				class="block hover-grow-card cursor-pointer focus-within:outline-2 focus-within:outline-offset-2 focus-within:outline-ink"
				:class="shape === 'round' ? 'rounded-pill' : 'rounded-card'"
			>
				<img
					:src="shown"
					alt=""
					class="bg-gray object-cover"
					:class="
						shape === 'round'
							? 'size-24 rounded-pill'
							: 'aspect-video w-full rounded-card'
					"
				/>
				<span class="sr-only">{{
					reading ? "Reading..." : "Change photo"
				}}</span>
				<input
					type="file"
					accept="image/*"
					class="sr-only"
					:disabled="reading"
					@change="onPick"
				/>
			</label>
			<button
				type="button"
				class="absolute grid size-11 hover-grow cursor-pointer place-items-center rounded-pill bg-paper text-ink focus-visible:outline-2 focus-visible:outline-ink"
				:class="shape === 'round' ? '-top-1 -right-3' : 'top-2 right-2'"
				aria-label="Remove photo"
				@click="onRemove"
			>
				<Icon name="nav:close" class="size-5" aria-hidden="true" />
			</button>
		</div>
		<UiAlert v-if="errorMessage" type="error">{{ errorMessage }}</UiAlert>
	</div>
</template>
