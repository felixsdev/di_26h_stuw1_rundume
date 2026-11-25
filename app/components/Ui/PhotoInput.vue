<script setup lang="ts">
// Photo field of a form: shows the photo (the saved one, or the one just
// picked), a button to choose another and one to remove it. A picked photo is
// shrunk right away (utils/resizePhoto.ts); the page uploads it on submit.
// v-model is a PhotoChange: undefined = unchanged, null = remove, Blob = new.
// current: URL of the saved photo (null = none). shape: wide (activity
// cover) or round (profile photo)
// Usage: <UiPhotoInput v-model="photo" label="Photo" :current="activity.photo" />
const props = withDefaults(
	defineProps<{
		// Left out when the field is labelled around it (activity cover tabs)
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
		<div :class="shape === 'round' ? 'flex items-center gap-4' : 'space-y-2'">
			<!-- Preview: the photo, or a gray spot like everywhere without one -->
			<div
				class="grid shrink-0 place-items-center overflow-hidden bg-gray text-muted"
				:class="
					shape === 'round'
						? 'size-24 rounded-full'
						: 'aspect-video w-full rounded-card'
				"
			>
				<img v-if="shown" :src="shown" alt="" class="size-full object-cover" />
				<Icon v-else name="lucide:image" class="size-8" aria-hidden="true" />
			</div>
			<div class="flex flex-wrap gap-2">
				<!-- A label around the hidden input opens the file picker. The input
				     stays focusable, its focus ring shows on the label -->
				<label
					class="inline-flex min-h-12 hover-grow cursor-pointer items-center justify-center gap-2 rounded-full border border-line bg-white px-6 text-base font-bold text-ink focus-within:outline-2 focus-within:outline-offset-2 focus-within:outline-ink"
				>
					<Icon name="lucide:camera" class="size-5" aria-hidden="true" />
					{{ reading ? "Reading..." : shown ? "Change photo" : "Choose photo" }}
					<input
						type="file"
						accept="image/*"
						class="sr-only"
						:disabled="reading"
						@change="onPick"
					/>
				</label>
				<UiButton v-if="shown" variant="danger" @click="onRemove">
					Remove
				</UiButton>
			</div>
		</div>
		<UiAlert v-if="errorMessage" type="error">{{ errorMessage }}</UiAlert>
	</div>
</template>
