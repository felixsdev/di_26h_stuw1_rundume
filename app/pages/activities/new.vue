<script setup lang="ts">
// Only for logged-in users, see app/middleware/auth.ts. Focus layout: the
// form's action bar takes the bottom nav's place.
// ?group=slug (from a group's info page): posted in that group, which it
// returns to afterwards
definePageMeta({ middleware: "auth", layout: "focus" });

const { t } = useI18n();
useHead({
	title: () => t("activity.newTitle"),
});

const route = useRoute();
const groupSlug =
	typeof route.query.group === "string" ? route.query.group : null;
// Only members get the whole group (the API checks again when saving)
const { group: groupView, error: groupError } = groupSlug
	? await useGroup(groupSlug, { lazy: false })
	: { group: ref(null), error: ref(null) };
const group = computed(() =>
	groupView.value?.isMember
		? { slug: groupView.value.slug, name: groupView.value.name }
		: null,
);
const backTo = groupSlug ? `/chats/groups/${groupSlug}/info` : "/calendar";

const { createActivity, saveActivityPhoto } = useActivityActions();

// The photo goes up once the activity exists. If only that fails, the
// activity is there already: sending the form again would create it twice,
// so the edit page opens to try the photo again
const onCreate = async (values: ActivityInput, photo: PhotoChange) => {
	const { slug } = await createActivity(values);
	try {
		await saveActivityPhoto(slug, photo);
	} catch {
		return navigateTo(`/activities/${slug}/edit?photo=failed`, {
			replace: true,
		});
	}
	// The group's page lists it (refreshed, it was loaded before)
	if (group.value) {
		await refreshNuxtData(`group-${group.value.slug}`);
		return navigateTo(backTo, { replace: true });
	}
	return navigateTo("/calendar");
};
</script>

<template>
	<div class="space-y-4">
		<NavHeader
			:close="backTo"
			:title="$t('activity.newTitle')"
			:profile="false"
		/>
		<UiAlert v-if="groupSlug && (groupError || !group)" type="error">
			{{
				groupError
					? apiErrorMessage(groupError)
					: $t("activity.onlyMembersPost")
			}}
		</UiAlert>
		<ActivityForm
			v-else
			:group="group"
			:submit-label="$t('activity.create')"
			:loading-label="$t('common.creating')"
			:save="onCreate"
		/>
	</div>
</template>
