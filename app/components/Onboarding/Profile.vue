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
const { run, pending, error } = useAction();
const { takeReturn } = useAuth();
const form = useTemplateRef("form");

const save = (skip = false) =>
	run(async () => {
		await updateProfile({
			username: username.value,
			birth_date: birthDate.value,
			bio: bio.value,
		});
		await saveProfilePhoto(photo.value);
		// Skipped: back to the page that needed the login, else home
		if (skip) await navigateTo(takeReturn(), { replace: true });
		else emit("next");
	});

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
		<UiDateInput
			v-model="birthDate"
			label="Birth date (only your age is shown)"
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
			<UiAlert v-if="error" type="error">{{ error }}</UiAlert>
			<UiButton variant="soft" class="w-full" :disabled="pending" @click="skip">
				Skip onboarding
			</UiButton>
			<UiButton
				variant="success"
				class="w-full"
				type="submit"
				:disabled="pending || !username.trim()"
			>
				{{ pending ? "Saving..." : "Continue" }}
			</UiButton>
		</UiActionBar>
	</form>
</template>
