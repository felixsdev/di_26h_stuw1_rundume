<script setup lang="ts">
// Only for logged-in users, see app/middleware/auth.ts
definePageMeta({ middleware: "auth" });

useHead({
	title: "Change username",
});

const { profile, error: loadError } = await useProfile();
const { updateUsername } = useProfileActions();
const username = ref(profile.value?.username ?? "");
const errorMessage = ref("");
const updated = ref(false);

async function saveUsername() {
	errorMessage.value = "";
	try {
		await updateUsername(username.value);
		updated.value = true;
	} catch (error) {
		errorMessage.value = apiErrorMessage(error);
	}
}
</script>

<template>
	<div class="space-y-4">
		<NavHeader title="Change username" back="/profile" />
		<UiAlert v-if="loadError" type="error">
			{{ apiErrorMessage(loadError) }}
		</UiAlert>
		<UiAlert v-else-if="updated" type="success">
			Your username has been updated.
		</UiAlert>
		<form v-else class="space-y-4" @submit.prevent="saveUsername">
			<!-- Same rules as the API (shared/utils/limits.ts) -->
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
			<p class="text-sm text-gray-500">
				{{ USERNAME_MIN }} to {{ USERNAME_MAX }} characters: letters, numbers
				and _ . -
			</p>
			<UiAlert v-if="errorMessage" type="error">
				{{ errorMessage }}
			</UiAlert>
			<UiButton color="orange" class="w-full" type="submit">
				Save new username
			</UiButton>
		</form>
	</div>
</template>
