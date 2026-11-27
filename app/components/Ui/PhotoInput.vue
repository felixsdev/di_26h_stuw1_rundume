<script setup lang="ts">
// Photo field of a form: without a photo a dashed upload card, with one the
// photo (saved or just picked), a button to choose another and one to remove it. A picked photo is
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
		<div
			v-else
			:class="shape === 'round' ? 'flex items-center gap-4' : 'space-y-2'"
		>
			<img
				:src="shown"
				alt=""
				class="shrink-0 bg-gray object-cover"
				:class="
					shape === 'round'
						? 'size-24 rounded-pill'
						: 'aspect-video w-full rounded-card'
				"
			/>
			<div class="flex flex-wrap gap-2">
				<label
					class="inline-flex min-h-12 hover-grow cursor-pointer items-center justify-center gap-2 rounded-pill bg-paper px-6 text-base font-bold text-ink focus-within:outline-2 focus-within:outline-offset-2 focus-within:outline-ink"
				>
					<Icon name="nav:camera" class="size-5" aria-hidden="true" />
					{{ reading ? "Reading..." : "Change photo" }}
					<input
						type="file"
						accept="image/*"
						class="sr-only"
						:disabled="reading"
						@change="onPick"
					/>
				</label>
				<UiButton variant="danger" @click="onRemove">Remove</UiButton>
			</div>
		</div>
		<UiAlert v-if="errorMessage" type="error">{{ errorMessage }}</UiAlert>
	</div>
</template>
