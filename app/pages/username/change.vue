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
			<UiInput
				v-model="username"
				type="text"
				placeholder="Username"
				:minlength="USERNAME_MIN"
				:maxlength="USERNAME_MAX"
				autocomplete="username"
			/>
			<UiAlert v-if="errorMessage" type="error">
				{{ errorMessage }}
			</UiAlert>
			<UiButton
				color="orange"
				class="w-full"
				:disabled="loading || !username.trim()"
				type="submit"
			>
				{{ loading ? "Saving..." : "Save new username" }}
			</UiButton>
		</form>
	</div>
</template>
