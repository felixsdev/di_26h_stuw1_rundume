<script setup lang="ts">
// Only for logged-in users, see app/middleware/auth.ts
definePageMeta({ middleware: "auth" });

useHead({
	title: "Edit profile",
});

// The photo, the bio, the optional details and the likes (3 words with an
// icon each) on the profile. An empty detail field clears it (the API stores null). The
// username has its own page (/settings)
const { profile, error: loadError } = await useProfile({ lazy: false });
const { updateProfile, saveProfilePhoto } = useProfileActions();
const photo = ref<PhotoChange>();
const fields = ref({
	bio: profile.value?.bio ?? "",
	birth_date: profile.value?.birth_date ?? "",
	location: profile.value?.location ?? "",
	instagram_url: profile.value?.instagram_url ?? "",
	facebook_url: profile.value?.facebook_url ?? "",
});
const likes = ref(likesToEdit(profile.value));
const likeIcons = ref(likeIconsToEdit(profile.value));
const errorMessage = ref("");
const loading = ref(false);

// Latest birth date allowed: AGE_MIN years ago today. A hint for the date
// picker only, the API checks it
const latestBirthDate = (() => {
	const today = new Date();
	today.setFullYear(today.getFullYear() - AGE_MIN);
	return today.toISOString().slice(0, 10);
})();

const save = async () => {
	errorMessage.value = "";
	loading.value = true;
	try {
		await updateProfile({
			...fields.value,
			likes: likes.value,
			like_icons: likeIcons.value,
		});
		await saveProfilePhoto(photo.value);
		await navigateTo("/profile");
	} catch (error) {
		errorMessage.value = apiErrorMessage(error);
	} finally {
		loading.value = false;
	}
};
</script>

<template>
	<div class="space-y-4">
		<NavHeader close="/profile" title="Edit profile" />
		<UiAlert v-if="loadError" type="error">
			{{ apiErrorMessage(loadError) }}
		</UiAlert>
		<form v-else class="space-y-8" @submit.prevent="save">
			<!-- Like the activity form: the photo field first, no label above it -->
			<UiPhotoInput v-model="photo" shape="round" :current="profile?.photo" />
			<UiTextarea
				v-model="fields.bio"
				label="Bio · optional"
				placeholder="What should others know about you?"
				rows="3"
				:maxlength="BIO_MAX"
			/>
			<fieldset class="space-y-4">
				<legend class="mb-4 type-section">About you (optional)</legend>
				<UiFieldGroup>
					<UiInput
						v-model="fields.birth_date"
						label="Birth date (only your age is shown)"
						type="date"
						min="1900-01-01"
						:max="latestBirthDate"
					/>
					<UiInput
						v-model="fields.location"
						label="Location"
						placeholder="Luzern, CH"
						type="text"
						:minlength="LOCATION_MIN"
						:maxlength="LOCATION_MAX"
						autocomplete="address-level2"
					/>
					<UiInput
						v-model="fields.instagram_url"
						label="Instagram link"
						placeholder="instagram.com/yourname"
						type="text"
						inputmode="url"
						autocapitalize="off"
						:maxlength="SOCIAL_URL_MAX"
					/>
					<UiInput
						v-model="fields.facebook_url"
						label="Facebook link"
						placeholder="facebook.com/yourname"
						type="text"
						inputmode="url"
						autocapitalize="off"
						:maxlength="SOCIAL_URL_MAX"
					/>
				</UiFieldGroup>
			</fieldset>
			<ProfileLikesInputs v-model="likes" v-model:icons="likeIcons" />
			<!-- On a bar above the bottom nav, like the activity form -->
			<UiActionBar fixed>
				<UiAlert v-if="errorMessage" type="error">
					{{ errorMessage }}
				</UiAlert>
				<UiButton
					variant="success"
					class="w-full"
					type="submit"
					:disabled="loading"
				>
					{{ loading ? "Saving..." : "Save profile" }}
				</UiButton>
			</UiActionBar>
		</form>
	</div>
</template>
