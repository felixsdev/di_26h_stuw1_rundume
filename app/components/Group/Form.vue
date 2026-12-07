<script setup lang="ts">
// Create and edit form of a group, laid out like ActivityForm: cover (a photo
// or an icon, the same field as activities, required), details, categories
// (optional, up to GROUP_CATEGORIES_MAX), who can join. The page
// passes `save`, which sends the values and the photo change and navigates
// on; anything it throws is shown above the button. initialPhoto: URL of the
// saved photo (edit).
// Default slot: extra content at the end (edit: Delete)
const props = defineProps<{
	initial?: GroupInput;
	initialPhoto?: string | null;
	submitLabel: string;
	loadingLabel: string;
	save: (values: GroupInput, photo: PhotoChange) => Promise<unknown>;
}>();

const photo = ref<PhotoChange>();
const icon = ref<string | null>(props.initial?.icon ?? null);
// Which cover the form shows and saves. A new group starts without one
const cover = ref<"photo" | "icon" | null>(
	icon.value ? "icon" : props.initialPhoto ? "photo" : null,
);
const name = ref(props.initial?.name ?? "");
const description = ref(props.initial?.description ?? "");
const categoryIds = ref<string[]>(props.initial?.categoryIds ?? []);
const isPublic = ref(props.initial?.isPublic ?? false);

const { run, pending, error } = useAction();
const { t } = useI18n();

const onSubmit = async () => {
	// A new photo picked, or the saved one kept
	const hasPhoto =
		!!photo.value || (photo.value === undefined && !!props.initialPhoto);
	if (
		(cover.value === "photo" && !hasPhoto) ||
		(cover.value === "icon" && !icon.value) ||
		!cover.value
	) {
		error.value = t("activity.form.errors.cover");
		return;
	}
	// The name input validates this with its pattern attribute, which
	// textareas don't support
	if (EMOJI_PATTERN.test(description.value)) {
		error.value = t("activity.form.errors.descriptionEmoji");
		return;
	}
	await run(() =>
		props.save(
			{
				name: name.value,
				description: description.value,
				categoryIds: categoryIds.value,
				isPublic: isPublic.value,
				// With an icon the API removes a saved photo
				icon: cover.value === "icon" ? icon.value : null,
			},
			// With an icon the photo change stays undefined, the API removes a
			// saved photo
			cover.value === "photo" ? photo.value : undefined,
		),
	);
};
</script>

<template>
	<form @submit.prevent="onSubmit">
		<!-- The fields in their own stack: the action bar's spacer outside it, so
		     no space-y gap adds to the 24 px above the bar -->
		<div class="space-y-8">
			<ActivityCoverField
				v-model:cover="cover"
				v-model:photo="photo"
				v-model:icon="icon"
				:current="initialPhoto"
			/>
			<section class="space-y-3">
				<h2 class="type-section">{{ $t("activity.form.details") }}</h2>
				<UiFieldGroup>
					<UiInput
						v-model="name"
						:label="$t('activity.form.name')"
						:placeholder="$t('group.form.namePlaceholder')"
						type="text"
						:maxlength="GROUP_NAME_MAX"
						:pattern="`${NO_EMOJI_CHARACTERS}*`"
						:title="$t('activity.form.noEmoji')"
						required
					/>
					<UiTextarea
						v-model="description"
						:label="$t('activity.form.description')"
						:placeholder="$t('group.form.descriptionPlaceholder')"
						rows="3"
						:maxlength="GROUP_DESCRIPTION_MAX"
					/>
				</UiFieldGroup>
			</section>

			<CategoryPicker
				v-model="categoryIds"
				:label="$t('activity.form.categories')"
				:max="GROUP_CATEGORIES_MAX"
			/>

			<fieldset>
				<legend class="sr-only">{{ $t("activity.form.whoCanJoin") }}</legend>
				<div class="rounded-card bg-paper px-4">
					<UiRadioList
						v-model="isPublic"
						:label="$t('activity.form.whoCanJoin')"
						:options="[
							{
								value: false,
								icon: 'nav:lock',
								title: $t('common.private'),
								description: $t('group.form.privateDescription'),
							},
							{
								value: true,
								icon: 'nav:globe',
								title: $t('common.public'),
								description: $t('group.form.publicDescription'),
							},
						]"
					/>
				</div>
			</fieldset>

			<slot />
		</div>

		<!-- On a bar at the bottom (no nav, focus layout), like ActivityForm -->
		<UiActionBar fixed>
			<UiAlert v-if="error" type="error">{{ error }}</UiAlert>
			<UiButton
				variant="success"
				class="w-full"
				type="submit"
				:disabled="pending"
			>
				<Icon name="nav:check" class="size-5" aria-hidden="true" />
				{{ pending ? loadingLabel : submitLabel }}
			</UiButton>
		</UiActionBar>
	</form>
</template>
