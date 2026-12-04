<script setup lang="ts">
// Username field with its rules, used on /onboarding and /profile/edit.
// Same rules as the API (shared/utils/limits.ts).
// hint: false hides the rules text below (onboarding)
withDefaults(defineProps<{ hint?: boolean }>(), { hint: true });
const username = defineModel<string>({ required: true });
</script>

<template>
	<div class="space-y-4">
		<UiInput
			v-model="username"
			:label="$t('profile.username')"
			type="text"
			:minlength="USERNAME_MIN"
			:maxlength="USERNAME_MAX"
			:pattern="`${USERNAME_CHARACTERS}+`"
			:title="$t('profile.usernameTitle')"
			autocomplete="username"
			required
		/>
		<p v-if="hint" class="text-sm text-muted">
			{{ $t("profile.usernameHint", { min: USERNAME_MIN, max: USERNAME_MAX }) }}
		</p>
	</div>
</template>
