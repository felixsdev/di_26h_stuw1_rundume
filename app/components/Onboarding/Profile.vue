<script setup lang="ts">
// Onboarding step 2: username, photo (optional) and birthday (optional).
// Saves on Continue, then emits next
const props = defineProps<{ profile: Profile }>();
const emit = defineEmits<{ next: [] }>();
const { updateProfile, saveProfilePhoto } = useProfileActions();

const username = ref(props.profile.username);
const birthDate = ref(props.profile.birth_date ?? "");
// Optional, can be added later on /profile/edit
const photo = ref<PhotoChange>();
const errorMessage = ref("");
const loading = ref(false);

// "Only your age (29) shows on your profile", once a valid date is picked
const age = computed(() =>
	/^\d{4}-\d{2}-\d{2}$/.test(birthDate.value)
		? ageFromBirthDate(birthDate.value)
		: null,
);

const save = async () => {
	errorMessage.value = "";
	loading.value = true;
	try {
		await updateProfile({
			username: username.value,
			birth_date: birthDate.value,
		});
		await saveProfilePhoto(photo.value);
		emit("next");
	} catch (error) {
		errorMessage.value = apiErrorMessage(error);
	} finally {
		loading.value = false;
	}
};
</script>

<template>
	<form class="flex flex-1 flex-col gap-4" @submit.prevent="save">
		<NavSteps :step="2" :total="ONBOARDING_STEPS" />
		<h1 class="type-title">Tell us about you</h1>
		<p class="text-base text-muted">
			A photo, a username and your birthday. That's all, and you can change it
			later.
		</p>
		<UiPhotoInput v-model="photo" :current="profile.photo" />
		<ProfileUsernameInput v-model="username" />
		<div class="space-y-2">
			<UiInput
				v-model="birthDate"
				label="Birthday · optional"
				type="date"
				min="1900-01-01"
				:max="latestBirthDate()"
			/>
			<p class="text-sm text-muted">
				Only your age{{ age === null ? "" : ` (${age})` }} shows on your
				profile.
			</p>
		</div>
		<UiActionBar class="mt-auto">
			<UiAlert v-if="errorMessage" type="error">{{ errorMessage }}</UiAlert>
			<UiButton
				variant="success"
				class="w-full"
				type="submit"
				:disabled="loading"
			>
				{{ loading ? "Saving..." : "Continue" }}
			</UiButton>
		</UiActionBar>
	</form>
</template>
