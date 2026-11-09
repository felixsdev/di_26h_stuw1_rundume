<script setup lang="ts">
useHead({
	title: "Change username",
});

// Logged-in only: not in redirectOptions.exclude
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
	<main class="space-y-4 px-4 py-6">
		<NavHeader title="Change username" back="/profile" />
		<UiAlert v-if="loadError" type="error">
			{{ apiErrorMessage(loadError) }}
		</UiAlert>
		<UiAlert v-else-if="updated">
			Your username has been updated.
		</UiAlert>
		<template v-else>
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
				@click="changeUsername"
			>
				{{ loading ? "Saving..." : "Save new username" }}
			</UiButton>
		</template>
	</main>
</template>
