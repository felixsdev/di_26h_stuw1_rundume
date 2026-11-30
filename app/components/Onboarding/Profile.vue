<script setup lang="ts">
// Onboarding step 2: username, then photo, birthday and bio (optional).
// Saves on Continue, then emits next. The username is the only required
// step: "Skip onboarding" saves this step too and goes straight to Discover.
// Back (top left) is grayed out: no way back before a username is saved
const props = defineProps<{ profile: Profile }>();
const emit = defineEmits<{ next: [] }>();
const { updateProfile, saveProfilePhoto } = useProfileActions();

const username = ref(props.profile.username);
const birthDate = ref(props.profile.birth_date ?? "");
const bio = ref(props.profile.bio ?? "");
// Optional, can be added later on /profile/edit
const photo = ref<PhotoChange>();
const errorMessage = ref("");
const loading = ref(false);
const form = useTemplateRef("form");

const save = async (skip = false) => {
	errorMessage.value = "";
	loading.value = true;
	try {
		await updateProfile({
			username: username.value,
			birth_date: birthDate.value,
			bio: bio.value,
		});
		await saveProfilePhoto(photo.value);
		if (skip) await navigateTo("/", { replace: true });
		else emit("next");
	} catch (error) {
		errorMessage.value = apiErrorMessage(error);
	} finally {
		loading.value = false;
	}
};

// Not a submit button, so Enter still means Continue. The form's own checks
// (username) run first
const skip = () => {
	if (form.value?.reportValidity()) save(true);
};
</script>

<template>
	<form ref="form" class="flex flex-1 flex-col gap-4" @submit.prevent="save()">
		<NavSteps :step="2" :total="ONBOARDING_STEPS" back-disabled />
		<h1 class="type-title">Tell us about you</h1>
		<p class="text-base text-muted">You can change it all later.</p>
		<ProfileUsernameInput v-model="username" :hint="false" />
		<h2 class="mt-4 type-section">Optional</h2>
		<UiPhotoInput v-model="photo" :current="profile.photo" />
		<UiInput
			v-model="birthDate"
			label="Birthday (Only your age shows on your profile.)"
			type="date"
			min="1900-01-01"
			:max="latestBirthDate()"
		/>
		<UiTextarea
			v-model="bio"
			label="Bio"
			placeholder="What should others know about you?"
			rows="3"
			:maxlength="BIO_MAX"
		/>
		<UiActionBar sticky class="mt-auto">
			<UiAlert v-if="errorMessage" type="error">{{ errorMessage }}</UiAlert>
			<UiButton variant="soft" class="w-full" :disabled="loading" @click="skip">
				Skip onboarding
			</UiButton>
			<UiButton
				variant="success"
				class="w-full"
				type="submit"
				:disabled="loading || !username.trim()"
			>
				{{ loading ? "Saving..." : "Continue" }}
			</UiButton>
		</UiActionBar>
	</form>
</template>
