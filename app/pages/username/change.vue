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
		<p
			v-if="loadError"
			class="border border-gray-200 bg-gray-100 p-4 text-base text-gray-950"
		>
			{{ apiErrorMessage(loadError) }}
		</p>
		<div
			v-else-if="updated"
			class="border border-gray-200 bg-gray-100 p-4 text-base text-gray-950"
		>
			Your username has been updated.
		</div>
		<template v-else>
			<input
				v-model="username"
				type="text"
				placeholder="Username"
				:minlength="USERNAME_MIN"
				:maxlength="USERNAME_MAX"
				autocomplete="username"
				class="block w-full border border-gray-200 border-b-gray-950 bg-gray-100 p-4 text-base text-gray-950 placeholder:text-gray-500 transition-colors duration-300 focus:border-gray-950 focus:bg-gray-50 focus:outline-gray-950"
			/>
			<div
				v-if="errorMessage"
				class="border border-gray-200 bg-gray-100 p-4 text-base text-gray-950"
			>
				{{ errorMessage }}
			</div>
			<ButtonApp
				color="orange"
				class="w-full"
				:disabled="loading || !username.trim()"
				@click="changeUsername"
			>
				{{ loading ? "Saving..." : "Save new username" }}
			</ButtonApp>
		</template>
	</main>
</template>
