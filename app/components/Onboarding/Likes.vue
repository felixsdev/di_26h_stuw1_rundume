<script setup lang="ts">
// Onboarding step 3: the likes (3 words with an icon) and the bio
// (optional). Saving the likes ends the onboarding for the middleware
// (needsOnboarding). Saves on Continue, then emits next
const props = defineProps<{ profile: Profile }>();
const emit = defineEmits<{ next: [] }>();
const { updateProfile } = useProfileActions();

// Prefilled if already set, e.g. when coming back to this step
const likes = ref(likesToEdit(props.profile));
const likeIcons = ref(likeIconsToEdit(props.profile));
const bio = ref(props.profile.bio ?? "");
const errorMessage = ref("");
const loading = ref(false);

const save = async () => {
	errorMessage.value = "";
	loading.value = true;
	try {
		await updateProfile({
			likes: likes.value,
			like_icons: likeIcons.value,
			bio: bio.value,
		});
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
		<NavSteps
			:step="3"
			:total="ONBOARDING_STEPS"
			back="/onboarding?step=profile"
		/>
		<h1 class="type-title">What do you enjoy?</h1>
		<p class="text-base text-muted">
			Three words with an icon, and a few words about you if you like. Both show
			on your profile.
		</p>
		<ProfileLikesInputs
			v-model="likes"
			v-model:icons="likeIcons"
			:heading="false"
		/>
		<UiTextarea
			v-model="bio"
			label="Bio · optional"
			placeholder="What should others know about you?"
			rows="3"
			:maxlength="BIO_MAX"
		/>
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
