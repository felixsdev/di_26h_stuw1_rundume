<script setup lang="ts">
// ⋯ button in the header of other people's profiles (/users/:username).
// Opens a popup with Report (Coming soon) and Block. Block asks first in a
// second popup; once blocked, only Report is left (Unblock sits in
// ProfileView's action bar)
const props = defineProps<{ profile: PublicProfile }>();

const menuOpen = ref(false);
const blockOpen = ref(false);

const { block } = useBlockActions();
const { run, pending: blockBusy, error: blockError } = useAction();

// One popup at a time: the menu closes before the question opens
const askBlock = () => {
	menuOpen.value = false;
	blockOpen.value = true;
};

const onBlock = () =>
	run(async () => {
		await block(props.profile.username);
		blockOpen.value = false;
	});
</script>

<template>
	<button
		type="button"
		:aria-label="$t('profile.menu.title')"
		class="grid size-11 hover-grow cursor-pointer place-items-center rounded-pill bg-paper text-ink focus-visible:outline-2 focus-visible:outline-ink"
		@click="menuOpen = true"
	>
		<Icon name="nav:more" class="size-6" aria-hidden="true" />
	</button>

	<UiDialog v-model:open="menuOpen" :title="$t('profile.menu.title')">
		<ul class="rounded-card bg-paper px-4">
			<UiSettingsRow icon="nav:shield" blob="dot:coral" color="text-coral" soon>
				{{ $t("profile.report", { username: profile.username }) }}
			</UiSettingsRow>
			<UiSettingsRow
				v-if="!profile.blocked"
				icon="nav:user-blocked"
				blob="dot:lilac"
				color="text-lilac"
				@click="askBlock"
			>
				{{ $t("profile.block.block", { username: profile.username }) }}
			</UiSettingsRow>
		</ul>
	</UiDialog>

	<UiDialog
		v-model:open="blockOpen"
		:title="$t('profile.block.title', { username: profile.username })"
	>
		<div class="space-y-4">
			<p class="text-base">
				{{ $t("profile.block.confirm", { username: profile.username }) }}
			</p>
			<UiAlert v-if="blockError" type="error">{{ blockError }}</UiAlert>
			<div class="grid grid-cols-2 gap-2">
				<UiButton
					variant="secondary"
					:disabled="blockBusy"
					@click="blockOpen = false"
				>
					{{ $t("common.cancel") }}
				</UiButton>
				<UiButton variant="danger-solid" :disabled="blockBusy" @click="onBlock">
					{{ $t("profile.block.yesBlock") }}
				</UiButton>
			</div>
		</div>
	</UiDialog>
</template>
