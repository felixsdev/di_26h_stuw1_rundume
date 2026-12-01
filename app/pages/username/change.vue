<script setup lang="ts">
// Only for logged-in users, see app/middleware/auth.ts
definePageMeta({ middleware: "auth" });

useHead({
	title: "Change username",
});

const { profile, error: loadError } = await useProfile({ lazy: false });
const { updateProfile } = useProfileActions();
const username = ref(profile.value?.username ?? "");
const updated = ref(false);
const { run, pending, error } = useAction();

const saveUsername = () =>
	run(async () => {
		await updateProfile({ username: username.value });
		updated.value = true;
	});
</script>

<template>
	<div class="space-y-4">
		<NavHeader close="/settings" title="Change username" />
		<UiAlert v-if="loadError" type="error">
			{{ apiErrorMessage(loadError) }}
		</UiAlert>
		<template v-else-if="updated">
			<UiAlert type="success">Your username has been updated.</UiAlert>
			<UiActionBar>
				<UiButton to="/settings" variant="primary" class="w-full">
					Back to settings
				</UiButton>
			</UiActionBar>
		</template>
		<form v-else class="space-y-4" @submit.prevent="saveUsername">
			<ProfileUsernameInput v-model="username" />
			<UiActionBar>
				<UiAlert v-if="error" type="error">
					{{ error }}
				</UiAlert>
				<UiButton
					variant="success"
					class="w-full"
					type="submit"
					:disabled="pending"
				>
					{{ pending ? "Saving..." : "Save new username" }}
				</UiButton>
			</UiActionBar>
		</form>
	</div>
</template>
