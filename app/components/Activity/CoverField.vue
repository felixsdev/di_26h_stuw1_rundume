<script setup lang="ts">
// Cover of the activity form: a photo or an icon (on its pastel color).
// Without one two dashed buttons side by side: "Upload photo" opens the file
// picker, "Choose icon" a popup with the icons. With one only its preview: a
// tap swaps it (file picker or icon popup), the × in the corner removes it. A picked photo is shrunk right away
// (utils/resizePhoto.ts); the form uploads it on submit.
// cover: which one is shown and saved (null = none chosen yet).
// photo: PhotoChange (undefined = keep the saved one, Blob = new).
// current: URL of the saved photo (null = none)
// Usage: <ActivityCoverField v-model:cover="cover" v-model:photo="photo" v-model:icon="icon" :current="initialPhoto" />
const props = withDefaults(defineProps<{ current?: string | null }>(), {
	current: null,
});
const cover = defineModel<"photo" | "icon" | null>("cover", { default: null });
const photo = defineModel<PhotoChange>("photo");
const icon = defineModel<string | null>("icon", { default: null });

const { activityIcons } = useRuntimeConfig().public;

// A preview URL for a picked photo; released when it's replaced or the
// field goes away, so the browser can free the memory
const pickedUrl = ref<string | null>(null);
watch(
	photo,
	(change) => {
		if (pickedUrl.value) URL.revokeObjectURL(pickedUrl.value);
		pickedUrl.value = change ? URL.createObjectURL(change) : null;
	},
	{ immediate: true },
);
onBeforeUnmount(() => {
	if (pickedUrl.value) URL.revokeObjectURL(pickedUrl.value);
});

const shownPhoto = computed(() =>
	cover.value === "photo"
		? photo.value === undefined
			? props.current
			: pickedUrl.value
		: null,
);
const hasCover = computed(() =>
	cover.value === "photo" ? !!shownPhoto.value : !!(cover.value && icon.value),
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
		photo.value = await resizePhoto(file);
		cover.value = "photo";
	} catch {
		errorMessage.value = "This photo can't be read, try a JPEG or PNG";
	} finally {
		reading.value = false;
	}
};

// Back to no cover: drops a picked photo (a saved one is replaced by
// whatever is chosen next, the form needs a cover to save)
const onRemove = () => {
	cover.value = null;
	photo.value = undefined;
	errorMessage.value = "";
};

const pickerOpen = ref(false);
const chooseIcon = (name: string) => {
	icon.value = name;
	cover.value = "icon";
	pickerOpen.value = false;
};
</script>

<template>
	<div class="space-y-2">
		<!-- With a cover: just the preview, the × removes it -->
		<div v-if="hasCover" class="relative">
			<ActivityCover
				:photo="shownPhoto ?? null"
				:icon="cover === 'icon' ? icon : null"
				class="aspect-video w-full rounded-card"
			/>
			<button
				type="button"
				class="absolute top-2 right-2 grid size-11 hover-grow cursor-pointer place-items-center rounded-pill bg-paper text-ink drop-shadow-md focus-visible:outline-2 focus-visible:outline-ink"
				:aria-label="cover === 'photo' ? 'Remove photo' : 'Remove icon'"
				@click="onRemove"
			>
				<Icon name="nav:close" class="size-5" aria-hidden="true" />
			</button>
		</div>
		<!-- Without a cover: two dashed tiles. The file input stays focusable,
		     its focus ring shows on the label -->
		<div v-else class="flex items-center gap-2">
			<label
				class="flex flex-1 hover-grow-card cursor-pointer flex-col items-center justify-center gap-1 rounded-card border-2 border-dashed border-muted/40 bg-paper px-4 py-6 text-ink focus-within:outline-2 focus-within:outline-offset-2 focus-within:outline-ink"
			>
				<span
					class="mb-2 grid size-14 place-items-center rounded-pill bg-cream"
				>
					<Icon name="nav:image" class="size-6" aria-hidden="true" />
				</span>
				<span class="font-bold">
					{{ reading ? "Reading..." : "Upload photo" }}
				</span>
				<input
					type="file"
					accept="image/*"
					class="sr-only"
					:disabled="reading"
					@change="onPick"
				/>
			</label>
			<span class="shrink-0 text-sm text-muted">or</span>
			<button
				type="button"
				class="flex flex-1 hover-grow-card cursor-pointer flex-col items-center justify-center gap-1 rounded-card border-2 border-dashed border-muted/40 bg-paper px-4 py-6 text-ink focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink"
				@click="pickerOpen = true"
			>
				<span
					class="mb-2 grid size-14 place-items-center rounded-pill bg-cream"
				>
					<Icon name="nav:categories" class="size-6" aria-hidden="true" />
				</span>
				<span class="font-bold">Choose icon</span>
			</button>
		</div>
		<UiAlert v-if="errorMessage" type="error">{{ errorMessage }}</UiAlert>
		<UiDialog v-model:open="pickerOpen" title="Icon">
			<ul class="flex flex-wrap justify-center gap-2">
				<li v-for="name in activityIcons" :key="name">
					<button
						type="button"
						class="chip size-11 hover-grow px-0"
						:aria-pressed="cover === 'icon' && icon === name"
						:aria-label="activityIconLabel(name)"
						@click="chooseIcon(name)"
					>
						<Icon
							:name="`activity:${name}`"
							class="size-7"
							aria-hidden="true"
						/>
					</button>
				</li>
			</ul>
		</UiDialog>
	</div>
</template>
