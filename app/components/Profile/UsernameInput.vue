<script setup lang="ts">
// Username field with its rules, used on /onboarding and /username/change.
// Same rules as the API (shared/utils/limits.ts).
// hint: false hides the rules text below (onboarding)
withDefaults(defineProps<{ hint?: boolean }>(), { hint: true });
const username = defineModel<string>({ required: true });
</script>

<template>
	<div class="space-y-4">
		<UiInput
			v-model="username"
			label="Username"
			type="text"
			:minlength="USERNAME_MIN"
			:maxlength="USERNAME_MAX"
			:pattern="`${USERNAME_CHARACTERS}+`"
			title="Letters, numbers and _ . - only"
			autocomplete="username"
			required
		/>
		<p v-if="hint" class="text-sm text-muted">
			{{ USERNAME_MIN }} to {{ USERNAME_MAX }} characters: letters, numbers and
			_ . -
		</p>
	</div>
</template>
