<script setup lang="ts">
// Create a group (from the Groups tab). Focus layout: the form's action bar
// takes the bottom nav's place. Opens the new group's chat afterwards
definePageMeta({ middleware: "auth", layout: "focus" });

const { t } = useI18n();
useHead({
	title: () => t("group.newTitle"),
});

const { createGroup, saveGroupPhoto } = useGroupActions();

// The photo goes up once the group exists. If only that fails, the group is
// there already (sending the form again would create it twice): the edit
// page opens to try the photo again
const onCreate = async (values: GroupInput, photo: PhotoChange) => {
	const { slug } = await createGroup(values);
	try {
		await saveGroupPhoto(slug, photo);
	} catch {
		return navigateTo(`/chats/groups/${slug}/edit?photo=failed`, {
			replace: true,
		});
	}
	return navigateTo(`/chats/groups/${slug}`, { replace: true });
};
</script>

<template>
	<div class="space-y-4">
		<NavHeader
			close="/chats?tab=groups"
			:title="$t('group.newTitle')"
			:profile="false"
		/>
		<GroupForm
			:submit-label="$t('group.create')"
			:loading-label="$t('common.creating')"
			:save="onCreate"
		/>
	</div>
</template>
