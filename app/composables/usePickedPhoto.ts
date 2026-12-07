// The picked photo of a photo field (UiPhotoInput, ActivityCoverField):
// - pickedUrl: a preview URL for a picked photo, released when it's replaced
//   or the field goes away, so the browser can free the memory
// - onPick: the file input's change handler. Shrinks the photo right away
//   (utils/resizePhoto.ts) and sets the model; resolves true once it did
// - reading / errorMessage: while it shrinks, and why it couldn't
// photo: the field's model, a PhotoChange (undefined = keep the saved one,
// null = remove it, Blob = the new one)
// Usage: const { pickedUrl, reading, errorMessage, onPick } = usePickedPhoto(photo);

export const usePickedPhoto = (photo: Ref<PhotoChange>) => {
	const { t } = useNuxtApp().$i18n;
	const pickedUrl = ref<string | null>(null);
	const release = () => {
		if (pickedUrl.value) URL.revokeObjectURL(pickedUrl.value);
	};
	watch(
		photo,
		(change) => {
			release();
			pickedUrl.value = change ? URL.createObjectURL(change.photo) : null;
		},
		{ immediate: true },
	);
	onBeforeUnmount(release);

	const reading = ref(false);
	const errorMessage = ref("");

	const onPick = async (event: Event) => {
		const input = event.target as HTMLInputElement;
		const file = input.files?.[0];
		// Cleared, so picking the same file again still fires change
		input.value = "";
		if (!file) return false;
		errorMessage.value = "";
		reading.value = true;
		try {
			photo.value = await resizePhoto(file);
			return true;
		} catch {
			errorMessage.value = t("errors.photoUnreadable");
			return false;
		} finally {
			reading.value = false;
		}
	};

	return { pickedUrl, reading, errorMessage, onPick };
};
