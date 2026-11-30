<script setup lang="ts">
// Pick the LIKES_COUNT likes as chips (onboarding): the ready-made ones
// (utils/likePresets.ts), then own ones. The last chip "Your own" (dashed)
// opens a popup for a word and an icon; the new like joins the chips
// (picked while there is room) and "Your own" stays for another one.
// The models hold only the picked likes, in the order they were picked
// (0 to LIKES_COUNT, the step shows the count on its button). Saved likes
// that are no preset show as own chips.
// Same word rules as the API (shared/utils/limits.ts)
const likes = defineModel<string[]>({ required: true });
const icons = defineModel<string[]>("icons", { required: true });
const { activityIcons } = useRuntimeConfig().public;

const sameWord = (a: string, b: string) => a.toLowerCase() === b.toLowerCase();
const isPreset = (word: string) =>
	LIKE_PRESETS.some((preset) => sameWord(preset.word, word));

// Own likes added here or saved before, shown after the presets
const custom = ref(
	likes.value
		.map((word, index) => ({ word, icon: icons.value[index] ?? "" }))
		.filter((like) => !isPreset(like.word)),
);
const options = computed(() => [...LIKE_PRESETS, ...custom.value]);

const full = computed(() => likes.value.length >= LIKES_COUNT);
const isPicked = (word: string) => likes.value.some((w) => sameWord(w, word));

const toggle = (like: { word: string; icon: string }) => {
	const index = likes.value.findIndex((w) => sameWord(w, like.word));
	if (index >= 0) {
		likes.value = likes.value.toSpliced(index, 1);
		icons.value = icons.value.toSpliced(index, 1);
	} else if (!full.value) {
		likes.value = [...likes.value, like.word];
		icons.value = [...icons.value, like.icon];
	}
};

// The "Your own" popup. Not a <form>: it sits inside the step's form
const adding = ref(false);
const newWord = ref("");
const newIcon = ref("");
const addError = ref("");

const openAdd = () => {
	if (full.value) return;
	newWord.value = "";
	newIcon.value = "";
	addError.value = "";
	adding.value = true;
};

const add = () => {
	const word = newWord.value.normalize("NFC").trim();
	if (word.length < LIKE_MIN || word.length > LIKE_MAX) {
		addError.value = `One word, ${LIKE_MIN} to ${LIKE_MAX} characters`;
		return;
	}
	if (!LIKE_PATTERN.test(word)) {
		addError.value = "Only letters, numbers and - (one word)";
		return;
	}
	// A word that is already a chip just gets picked
	const existing = options.value.find((like) => sameWord(like.word, word));
	if (existing) {
		if (!isPicked(existing.word)) toggle(existing);
		adding.value = false;
		return;
	}
	if (!newIcon.value) {
		addError.value = "Pick an icon";
		return;
	}
	const like = { word, icon: newIcon.value };
	custom.value.push(like);
	toggle(like);
	adding.value = false;
};
</script>

<template>
	<fieldset class="min-w-0 space-y-3">
		<legend class="sr-only">Pick {{ LIKES_COUNT }} likes</legend>
		<div class="flex flex-wrap gap-2">
			<button
				v-for="like in options"
				:key="like.word"
				type="button"
				class="chip hover-grow pl-1.5 aria-disabled:text-muted"
				:aria-pressed="isPicked(like.word)"
				:aria-disabled="full && !isPicked(like.word)"
				@click="toggle(like)"
			>
				<ProfileLikeIcon :icon="like.icon" class="size-8" />
				{{ like.word }}
			</button>
			<button
				type="button"
				class="chip hover-grow border-2 border-dashed border-muted/40 aria-disabled:text-muted"
				:aria-disabled="full"
				@click="openAdd"
			>
				<Icon name="nav:create" class="size-5" aria-hidden="true" />
				Your own
			</button>
		</div>

		<UiDialog v-model:open="adding" title="Your own like">
			<div class="space-y-4">
				<UiInput
					v-model="newWord"
					label="Word"
					placeholder="e.g. coffee"
					type="text"
					:maxlength="LIKE_MAX"
					enterkeyhint="done"
					@keydown.enter.prevent="add"
				/>
				<div class="grid grid-cols-5 gap-2" role="group" aria-label="Icon">
					<button
						v-for="icon in activityIcons"
						:key="icon"
						type="button"
						class="grid aspect-square hover-grow cursor-pointer place-items-center rounded-small focus-visible:outline-2 focus-visible:outline-ink"
						:class="
							newIcon === icon ? 'bg-ink text-cream' : 'bg-paper text-ink'
						"
						:aria-pressed="newIcon === icon"
						:aria-label="activityIconLabel(icon)"
						@click="newIcon = icon"
					>
						<Icon
							:name="`activity:${icon}`"
							class="size-7"
							aria-hidden="true"
						/>
					</button>
				</div>
				<UiAlert v-if="addError" type="error">{{ addError }}</UiAlert>
				<UiButton variant="success" class="w-full" @click="add"> Add </UiButton>
			</div>
		</UiDialog>
	</fieldset>
</template>
