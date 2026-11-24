<script setup lang="ts">
// The LIKES_COUNT fields for the words someone likes, each with an icon to
// pick (app/assets/icons/activities/), used on /onboarding and /profile/edit.
// Same rules as the API (shared/utils/limits.ts, likeIcons.ts).
// The icons are radio buttons, so the browser asks for one per word
const likes = defineModel<string[]>({ required: true });
const icons = defineModel<string[]>("icons", { required: true });
const examples = ["hiking", "coffee", "jazz"];
</script>

<template>
	<fieldset class="space-y-8">
		<legend class="mb-2 text-base font-medium">
			{{ LIKES_COUNT }} words you like
		</legend>
		<div v-for="(_, index) in likes" :key="index" class="space-y-2">
			<UiInput
				v-model="likes[index]!"
				:label="`Word ${index + 1}`"
				:placeholder="examples[index]"
				type="text"
				:minlength="LIKE_MIN"
				:maxlength="LIKE_MAX"
				:pattern="`${LIKE_CHARACTERS}+`"
				title="One word: letters, numbers and - only"
				required
			/>
			<fieldset>
				<legend class="sr-only">Icon for word {{ index + 1 }}</legend>
				<!-- Scrolls sideways edge to edge, like the other chip rows (py-1: room
				     for a chip to grow on hover) -->
				<div class="-mx-4 -my-1 flex scrollbar-none gap-2 overflow-x-auto px-4 py-1">
					<label
						v-for="icon in LIKE_ICONS"
						:key="icon"
						class="chip hover-grow size-11 px-0 has-checked:border-ink has-checked:bg-ink has-checked:text-cream has-focus-visible:outline-2 has-focus-visible:outline-ink"
					>
						<input
							v-model="icons[index]"
							type="radio"
							:name="`like-icon-${index}`"
							:value="icon"
							class="sr-only"
							required
						/>
						<Icon :name="`activity:${icon}`" class="size-7" />
						<span class="sr-only">{{ likeIconLabel(icon) }}</span>
					</label>
				</div>
			</fieldset>
		</div>
		<p class="text-sm text-muted">
			One word each, {{ LIKE_MIN }} to {{ LIKE_MAX }} characters, and an icon
			for each. They show on your profile.
		</p>
	</fieldset>
</template>
