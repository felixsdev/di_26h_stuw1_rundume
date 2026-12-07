<script setup lang="ts">
// Only for logged-in users, see app/middleware/auth.ts. Focus layout: the
// form's action bar takes the bottom nav's place
definePageMeta({ middleware: "auth", layout: "focus" });

const { t } = useI18n();
useHead({
	title: () => t("activity.editTitle"),
});

const route = useRoute();
const router = useRouter();

// [slug] matches a single route segment, so it is always a string
const slug = () => route.params.slug as string;

const { activity, error: loadError } = await useActivity(slug, { lazy: false });
const { updateActivity, saveActivityPhoto, deleteActivity } =
	useActivityActions();

// Set by /activities/new when the activity was created but its photo wasn't
const photoFailed = route.query.photo === "failed";

throwIfNotFound(loadError);

// The form works with category ids and wall times, the API sends whole
// categories and UTC times
const initial = computed(() =>
	activity.value
		? {
				...activity.value,
				starts_at: isoToZurichLocal(activity.value.starts_at),
				ends_at: activity.value.ends_at
					? isoToZurichLocal(activity.value.ends_at)
					: null,
				categoryIds: activity.value.categories.map((c) => c.id),
				// Its group, if the viewer may see it (the owner can't leave a
				// group with an upcoming activity of theirs, so it is shown)
				groupSlug: activity.value.group?.slug ?? null,
			}
		: undefined,
);

const saveActivity = async (values: ActivityInput, photo: PhotoChange) => {
	await updateActivity(slug(), values);
	await saveActivityPhoto(slug(), photo);
	// Go back instead of adding the detail page again, so its back button
	// doesn't return to this form. history.state.back is the previous in-app
	// path (Vue Router), null when there is none
	const detailPath = `/activities/${slug()}`;
	if (router.options.history.state.back === detailPath) return router.back();
	return navigateTo(detailPath, { replace: true });
};

// Delete, at the bottom of the page, asks in a popup first
const deleteOpen = ref(false);
const { run: runDelete, pending: deleting, error: deleteError } = useAction();
const openDelete = () => {
	deleteError.value = "";
	deleteOpen.value = true;
};
const onDelete = () =>
	runDelete(async () => {
		await deleteActivity(slug());
		// Replace, so Back doesn't return to the deleted activity
		await navigateTo("/calendar", { replace: true });
	});
</script>

<template>
	<div class="space-y-4">
		<NavHeader
			:close="`/activities/${route.params.slug}`"
			:title="$t('activity.editTitle')"
			:profile="false"
		/>

		<!-- Dialogs right under the header: closed, they still count as children,
		     and after the content the stack's last gap would add to the 24 px at
		     the end of the page -->
		<UiDialog v-model:open="deleteOpen" :title="$t('activity.delete')">
			<div class="space-y-4">
				<p class="text-base">
					{{ $t("activity.deleteConfirm") }}
				</p>
				<UiAlert v-if="deleteError" type="error">{{ deleteError }}</UiAlert>
				<div class="grid grid-cols-2 gap-2">
					<UiButton :disabled="deleting" @click="deleteOpen = false">
						{{ $t("common.cancel") }}
					</UiButton>
					<UiButton
						variant="danger-solid"
						:disabled="deleting"
						@click="onDelete"
					>
						{{ deleting ? $t("common.deleting") : $t("common.yesDelete") }}
					</UiButton>
				</div>
			</div>
		</UiDialog>

		<UiAlert v-if="photoFailed" type="warning">
			{{ $t("activity.photoFailed") }}
		</UiAlert>

		<UiAlert v-if="loadError" type="error">
			{{ apiErrorMessage(loadError) }}
		</UiAlert>

		<!-- Show the form only to the owner (the API checks this again) -->
		<UiAlert v-else-if="!activity?.isOwner" type="error">
			{{ $t("activity.onlyOwnEdit") }}
		</UiAlert>

		<!-- Started activities are locked (the API checks this again), they
		     can only be deleted -->
		<template v-else-if="activity?.isOver">
			<UiAlert type="error">
				{{ $t("activity.startedLocked") }}
			</UiAlert>
			<UiButton class="w-full" @click="openDelete">{{
				$t("activity.delete")
			}}</UiButton>
		</template>

		<ActivityForm
			v-else
			:initial="initial"
			:initial-photo="activity?.photo"
			:group="activity?.group"
			:submit-label="$t('activity.saveChanges')"
			:loading-label="$t('common.saving')"
			:save="saveActivity"
		>
			<UiButton class="w-full" @click="openDelete">{{
				$t("activity.delete")
			}}</UiButton>
		</ActivityForm>
	</div>
</template>
