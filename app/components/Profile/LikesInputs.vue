<script setup lang="ts">
// The LIKES_COUNT fields for the words someone likes, each with an icon to
// pick (app/assets/icons/activities/), used on /onboarding and /profile/edit.
// Same rules as the API (shared/utils/limits.ts, activityIcons.ts).
// The icons are radio buttons, so the browser asks for one per word.
// heading: false keeps the legend for screen readers only, when the page
// already has a title for it (the onboarding step)
withDefaults(defineProps<{ heading?: boolean }>(), { heading: true });
const likes = defineModel<string[]>({ required: true });
const icons = defineModel<string[]>("icons", { required: true });
const examples = ["hiking", "coffee", "jazz"];
const { activityIcons } = useRuntimeConfig().public;
</script>

<template>
	<!-- min-w-0: a fieldset is min-content wide by default, which would stretch
	     the page to fit the icon rows instead of letting them scroll -->
	<fieldset class="min-w-0 space-y-8">
		<legend :class="heading ? 'mb-4 type-section' : 'sr-only'">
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
			<fieldset class="min-w-0">
				<legend class="sr-only">Icon for word {{ index + 1 }}</legend>
				<!-- Scrolls sideways edge to edge, like the other chip rows (py-1: room
				     for a chip to grow on hover). relative: keeps each sr-only radio
				     (absolute) inside its chip, so it's clipped with the row instead
				     of widening the page -->
				<div
					class="-mx-4 -my-1 flex scrollbar-none gap-2 overflow-x-auto overflow-y-hidden px-4 py-1"
				>
					<label
						v-for="icon in activityIcons"
						:key="icon"
						class="relative chip size-11 hover-grow px-0 has-checked:bg-ink has-checked:text-cream has-focus-visible:outline-2 has-focus-visible:outline-ink"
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
						<span class="sr-only">{{ activityIconLabel(icon) }}</span>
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
