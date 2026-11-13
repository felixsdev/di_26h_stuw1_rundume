<script setup lang="ts">
// The LIKES_COUNT fields for the words someone likes, used on /onboarding and
// /likes/change. Same rules as the API (shared/utils/limits.ts)
const likes = defineModel<string[]>({ required: true });
const examples = ["hiking", "coffee", "jazz"];
</script>

<template>
	<fieldset class="space-y-4">
		<legend class="mb-2 text-base text-gray-950">
			{{ LIKES_COUNT }} words you like
		</legend>
		<UiInput
			v-for="(_, index) in likes"
			:key="index"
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
		<p class="text-sm text-gray-500">
			One word each, {{ LIKE_MIN }} to {{ LIKE_MAX }} characters. They show on
			your profile.
		</p>
	</fieldset>
</template>
