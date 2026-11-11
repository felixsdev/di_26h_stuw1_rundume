<script setup lang="ts">
useHead({
	title: "Change username",
});

// Listed in redirectOptions.include (nuxt.config.ts), so logged-out visitors are sent to /login
const { data: profile, error: loadError } = await useFetch("/api/profile");
const username = ref(profile.value?.username ?? "");
const loading = ref(false);
const errorMessage = ref("");
const updated = ref(false);

// Remove emoji as soon as they're typed or pasted, like in the activity form
watch(username, (value) => (username.value = removeEmoji(value)));

const changeUsername = async () => {
	loading.value = true;
	errorMessage.value = "";
	try {
		await $fetch("/api/profile", {
			method: "PATCH",
			body: { username: username.value },
		});
		updated.value = true;
	} catch (error) {
		errorMessage.value = apiErrorMessage(error);
	} finally {
		loading.value = false;
	}
};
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
		<form v-else class="space-y-4" @submit.prevent="changeUsername">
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
			<UiButton color="orange" class="w-full" :disabled="loading" type="submit">
				{{ loading ? "Saving..." : "Save new username" }}
			</UiButton>
		</form>
	</div>
</template>
