<script setup lang="ts">
// Edit a group (owner only, the API checks again). Focus layout: the form's
// action bar takes the bottom nav's place. Delete is at the bottom and asks
// first; not while the group has upcoming activities (the API refuses it,
// the popup says so instead)
definePageMeta({ middleware: "auth", layout: "focus" });

const { t } = useI18n();
useHead({
	title: () => t("group.editTitle"),
});

const route = useRoute();
const router = useRouter();

// [slug] matches a single route segment, so it is always a string
const slug = () => route.params.slug as string;

const { group, error: loadError } = await useGroup(slug, { lazy: false });
const { updateGroup, saveGroupPhoto, deleteGroup } = useGroupActions();

throwIfNotFound(loadError);

// Set by /chats/groups/new when the group was created but its photo wasn't
const photoFailed = route.query.photo === "failed";

const owned = computed(() =>
	group.value?.isMember && group.value.isOwner ? group.value : null,
);
const initial = computed(() =>
	owned.value
		? {
				name: owned.value.name,
				description: owned.value.description,
				categoryIds: owned.value.categories.map((c) => c.id),
				isPublic: owned.value.isPublic,
				icon: owned.value.icon,
			}
		: undefined,
);

const save = async (values: GroupInput, photo: PhotoChange) => {
	await updateGroup(slug(), values);
	await saveGroupPhoto(slug(), photo);
	// Back to the info page instead of adding it again (like the activity edit)
	const infoPath = `/chats/groups/${slug()}/info`;
	if (router.options.history.state.back === infoPath) return router.back();
	return navigateTo(infoPath, { replace: true });
};

const deleteOpen = ref(false);
// Its upcoming activities (the group view lists exactly those)
const hasActivities = computed(() => !!owned.value?.activities.length);
const { run: runDelete, pending: deleting, error: deleteError } = useAction();
const onDelete = () =>
	runDelete(async () => {
		await deleteGroup(slug());
		// Replace, so Back doesn't return to the deleted group
		await navigateTo("/chats?tab=groups", { replace: true });
	});
</script>

<template>
	<div class="space-y-4">
		<NavHeader
			:close="`/chats/groups/${route.params.slug}/info`"
			:title="$t('group.editTitle')"
			:profile="false"
		/>

		<!-- Dialogs right under the header: closed, they still count as children,
		     and after the content the stack's last gap would add to the 24 px at
		     the end of the page -->
		<UiDialog v-model:open="deleteOpen" :title="$t('group.delete')">
			<div class="space-y-4">
				<p v-if="hasActivities" class="text-base">
					{{ $t("group.deleteBlocked") }}
				</p>
				<p v-else class="text-base">
					{{ $t("group.deleteConfirm") }}
				</p>
				<UiAlert v-if="deleteError" type="error">{{ deleteError }}</UiAlert>
				<UiButton
					v-if="hasActivities"
					class="w-full"
					@click="deleteOpen = false"
				>
					{{ $t("common.ok") }}
				</UiButton>
				<div v-else class="grid grid-cols-2 gap-2">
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
			{{ $t("group.photoFailed") }}
		</UiAlert>

		<UiAlert v-if="loadError" type="error">
			{{ apiErrorMessage(loadError) }}
		</UiAlert>
		<UiAlert v-else-if="!owned" type="error">
			{{ $t("group.onlyOwnerEdit") }}
		</UiAlert>

		<GroupForm
			v-else
			:initial="initial"
			:initial-photo="owned.photo"
			:submit-label="$t('activity.saveChanges')"
			:loading-label="$t('common.saving')"
			:save="save"
		>
			<UiButton class="w-full" @click="deleteOpen = true">
				{{ $t("group.delete") }}
			</UiButton>
		</GroupForm>
	</div>
</template>
