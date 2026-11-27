<script setup lang="ts">
// First page after signing in, until the user has saved their likes (see
// needsOnboarding in useProfile.ts). Only for logged-in users
definePageMeta({ middleware: "auth", layout: "focus" });

useHead({
	title: "Welcome",
});

const { profile, error: loadError } = await useProfile({ lazy: false });
const { updateProfile, saveProfilePhoto } = useProfileActions();
const { signOut } = useAuth();
const username = ref(profile.value?.username ?? "");
// Prefilled if the likes are already set, e.g. when opening the page again
const likes = ref(likesToEdit(profile.value));
const likeIcons = ref(likeIconsToEdit(profile.value));
// Optional, can be added later on /profile/edit
const photo = ref<PhotoChange>();
const errorMessage = ref("");
const loading = ref(false);

const save = async () => {
	errorMessage.value = "";
	loading.value = true;
	try {
		await updateProfile({
			username: username.value,
			likes: likes.value,
			like_icons: likeIcons.value,
		});
		await saveProfilePhoto(photo.value);
		await navigateTo("/", { replace: true });
	} catch (error) {
		errorMessage.value = apiErrorMessage(error);
	} finally {
		loading.value = false;
	}
};

// Every other page leads back here, so logging out has to be possible here.
// signOut never throws (useAuth.ts)
const loggingOut = ref(false);
const onLogout = async () => {
	loggingOut.value = true;
	await signOut();
	loggingOut.value = false;
	return navigateTo("/login");
};
</script>

<template>
	<div class="space-y-4">
		<NavHeader :profile="false" title="Welcome" />
		<p class="text-base text-muted">
			Pick your name and tell others what you like.
		</p>
		<UiAlert v-if="loadError" type="error">
			{{ apiErrorMessage(loadError) }}
		</UiAlert>
		<form v-else class="space-y-4" @submit.prevent="save">
			<ProfileUsernameInput v-model="username" />
			<UiPhotoInput
				v-model="photo"
				label="Photo (optional)"
				shape="round"
				:current="profile?.photo"
			/>
			<ProfileLikesInputs v-model="likes" v-model:icons="likeIcons" />
			<UiActionBar>
				<UiAlert v-if="errorMessage" type="error">
					{{ errorMessage }}
				</UiAlert>
				<UiButton
					variant="success"
					class="w-full"
					type="submit"
					:disabled="loading"
				>
					{{ loading ? "Saving..." : "Let's go" }}
				</UiButton>
			</UiActionBar>
		</form>
		<!-- Outside the form, so it also shows when the profile failed to load -->
		<UiButton
			variant="danger"
			class="w-full"
			:disabled="loggingOut"
			@click="onLogout"
		>
			{{ loggingOut ? "Logging out..." : "Logout" }}
		</UiButton>
	</div>
</template>
