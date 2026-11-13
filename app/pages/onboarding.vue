<script setup lang="ts">
// First page after signing in, until the user has saved their likes (see
// needsOnboarding in useProfile.ts). Only for logged-in users
definePageMeta({ middleware: "auth", layout: "focus" });

useHead({
	title: "Welcome",
});

const { profile, error: loadError } = await useProfile();
const { updateProfile } = useProfileActions();
const { signOut } = useAuth();
const username = ref(profile.value?.username ?? "");
// Prefilled if the likes are already set, e.g. when opening the page again
const likes = ref<string[]>(
	profile.value?.likes.length
		? [...profile.value.likes]
		: Array(LIKES_COUNT).fill(""),
);
const errorMessage = ref("");
const saving = ref(false);

async function save() {
	errorMessage.value = "";
	saving.value = true;
	try {
		await updateProfile({ username: username.value, likes: likes.value });
		await navigateTo("/", { replace: true });
	} catch (error) {
		errorMessage.value = apiErrorMessage(error);
	} finally {
		saving.value = false;
	}
}

// Every other page leads back here, so logging out has to be possible here
const onLogout = async () => {
	await signOut();
	return navigateTo("/login");
};
</script>

<template>
	<div class="space-y-4">
		<NavHeader title="Welcome" :profile="false" />
		<UiAlert v-if="loadError" type="error">
			{{ apiErrorMessage(loadError) }}
		</UiAlert>
		<form v-else class="space-y-4" @submit.prevent="save">
			<p class="text-base text-gray-500">
				Pick your name and tell others what you like.
			</p>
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
			<ProfileLikesInputs v-model="likes" />
			<UiAlert v-if="errorMessage" type="error">
				{{ errorMessage }}
			</UiAlert>
			<UiButton color="green" class="w-full" type="submit" :disabled="saving">
				{{ saving ? "Saving..." : "Let's go" }}
			</UiButton>
		</form>
		<UiButton color="red" class="w-full" @click="onLogout">Logout</UiButton>
	</div>
</template>
