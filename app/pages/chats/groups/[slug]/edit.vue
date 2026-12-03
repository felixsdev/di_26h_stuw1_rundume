<script setup lang="ts">
// Edit a group (owner only, the API checks again). Focus layout: the form's
// action bar takes the bottom nav's place. Delete is at the bottom and asks
// first; not while the group has upcoming activities (the API refuses it,
// the popup says so instead)
definePageMeta({ middleware: "auth", layout: "focus" });

useHead({
	title: "Edit group",
});

const route = useRoute();
const router = useRouter();

// [slug] matches a single route segment, so it is always a string
const slug = () => route.params.slug as string;

const { group, error: loadError } = await useGroup(slug, { lazy: false });
const { updateGroup, saveGroupPhoto, deleteGroup } = useGroupActions();

throwIfNotFound(loadError, "Group not found");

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
			title="Edit group"
			:profile="false"
		/>
		<UiAlert v-if="photoFailed" type="warning">
			Your group was created, but its photo couldn't be saved. Try again here.
		</UiAlert>

		<UiAlert v-if="loadError" type="error">
			{{ apiErrorMessage(loadError) }}
		</UiAlert>
		<UiAlert v-else-if="!owned" type="error">
			Only the owner can edit this group.
		</UiAlert>

		<GroupForm
			v-else
			:initial="initial"
			:initial-photo="owned.photo"
			submit-label="Save changes"
			loading-label="Saving..."
			:save="save"
		>
			<UiButton class="w-full" @click="deleteOpen = true">
				Delete group
			</UiButton>
		</GroupForm>

		<UiDialog v-model:open="deleteOpen" title="Delete group">
			<div class="space-y-4">
				<p v-if="hasActivities" class="text-base font-medium">
					This group still has upcoming activities. You can delete it once
					they have started.
				</p>
				<p v-else class="text-base font-medium">
					Delete this group with its chat? Activities that already happened
					stay, just without the group. This can't be undone.
				</p>
				<UiAlert v-if="deleteError" type="error">{{ deleteError }}</UiAlert>
				<UiButton
					v-if="hasActivities"
					class="w-full"
					@click="deleteOpen = false"
				>
					OK
				</UiButton>
				<div v-else class="grid grid-cols-2 gap-2">
					<UiButton :disabled="deleting" @click="deleteOpen = false">
						Cancel
					</UiButton>
					<UiButton
						variant="danger-solid"
						:disabled="deleting"
						@click="onDelete"
					>
						{{ deleting ? "Deleting..." : "Yes, delete" }}
					</UiButton>
				</div>
			</div>
		</UiDialog>
	</div>
</template>
