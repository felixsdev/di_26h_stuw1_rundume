<script setup lang="ts">
// Only for logged-in users, see app/middleware/auth.ts. Focus layout: the
// action bar takes the bottom nav's place
definePageMeta({ middleware: "auth", layout: "focus" });

const { t } = useI18n();
useHead({
	title: () => t("profile.edit"),
});

// The photo, the username, the bio, the optional details and the likes (3
// words with an icon each) on the profile. An empty detail field clears it
// (the API stores null)
const { profile, error: loadError } = await useProfile({ lazy: false });
const { updateProfile, saveProfilePhoto } = useProfileActions();
const photo = ref<PhotoChange>();
const fields = ref({
	username: profile.value?.username ?? "",
	bio: profile.value?.bio ?? "",
	birth_date: profile.value?.birth_date ?? "",
	location: profile.value?.location ?? "",
	instagram_url: profile.value?.instagram_url ?? "",
	facebook_url: profile.value?.facebook_url ?? "",
});
const likes = ref(likesToEdit(profile.value));
const likeIcons = ref(likeIconsToEdit(profile.value));
const { run, pending, error } = useAction();

const save = () =>
	run(async () => {
		await updateProfile({
			...fields.value,
			likes: likes.value,
			like_icons: likeIcons.value,
		});
		await saveProfilePhoto(photo.value);
		await navigateTo("/profile");
	});
</script>

<template>
	<div class="space-y-4">
		<NavHeader close="/settings" :title="$t('profile.edit')" :profile="false" />
		<UiAlert v-if="loadError" type="error">
			{{ apiErrorMessage(loadError) }}
		</UiAlert>
		<form v-else class="space-y-8" @submit.prevent="save">
			<!-- Like the activity form: the photo field first, no label above it -->
			<UiPhotoInput v-model="photo" :current="profile?.photo" />
			<ProfileUsernameInput v-model="fields.username" />
			<UiTextarea
				v-model="fields.bio"
				:label="$t('profile.bio')"
				:placeholder="$t('profile.bioPlaceholder')"
				rows="3"
				:maxlength="BIO_MAX"
			/>
			<fieldset class="space-y-4">
				<legend class="mb-4 type-section">{{ $t("profile.aboutYou") }}</legend>
				<UiFieldGroup>
					<UiDateInput
						v-model="fields.birth_date"
						:label="$t('profile.birthDateLabel')"
						min="1900-01-01"
						:max="latestBirthDate()"
					/>
					<UiInput
						v-model="fields.location"
						:label="$t('profile.location')"
						:placeholder="$t('profile.locationPlaceholder')"
						type="text"
						:minlength="LOCATION_MIN"
						:maxlength="LOCATION_MAX"
						autocomplete="address-level2"
					/>
					<UiInput
						v-model="fields.instagram_url"
						:label="$t('profile.instagram')"
						:placeholder="$t('profile.instagramPlaceholder')"
						type="text"
						inputmode="url"
						autocapitalize="off"
						:maxlength="SOCIAL_URL_MAX"
					/>
					<UiInput
						v-model="fields.facebook_url"
						:label="$t('profile.facebook')"
						:placeholder="$t('profile.facebookPlaceholder')"
						type="text"
						inputmode="url"
						autocapitalize="off"
						:maxlength="SOCIAL_URL_MAX"
					/>
				</UiFieldGroup>
			</fieldset>
			<ProfileLikesInputs v-model="likes" v-model:icons="likeIcons" />
			<!-- On a bar at the bottom (no nav, focus layout), like the activity form -->
			<UiActionBar fixed>
				<UiAlert v-if="error" type="error">
					{{ error }}
				</UiAlert>
				<UiButton
					variant="success"
					class="w-full"
					type="submit"
					:disabled="pending"
				>
					<Icon name="nav:check" class="size-5" aria-hidden="true" />
					{{ pending ? $t("common.saving") : $t("profile.save") }}
				</UiButton>
			</UiActionBar>
		</form>
	</div>
</template>
