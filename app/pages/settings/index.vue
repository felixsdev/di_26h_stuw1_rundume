<script setup lang="ts">
// Only for logged-in users, see app/middleware/auth.ts
definePageMeta({ middleware: "auth" });

const { t } = useI18n();
useHead({
	title: () => t("settings.title"),
});

// Account settings, behind the gear on /profile
const { signOut } = useAuth();
const { deleteAccount } = useProfileActions();
const signingOut = ref(false);

// signOut never throws (useAuth.ts)
const onSignOut = async () => {
	signingOut.value = true;
	await signOut();
	signingOut.value = false;
	return navigateTo("/login");
};

// Language: the row opens a popup with the languages, each in its own
// language. Picking one switches right away (useLanguage.ts)
const { language, languages, setLanguage } = useLanguage();
const languageOpen = ref(false);
const { run: runLanguage, error: languageError } = useAction();
const languageOptions = computed(() =>
	languages.value.map(({ code, name }) => ({
		value: code,
		icon: "nav:globe",
		title: name,
	})),
);
const languageName = computed(
	() => languages.value.find(({ code }) => code === language.value)?.name,
);
const chosenLanguage = computed({
	get: () => language.value,
	set: (code: Language) =>
		runLanguage(async () => {
			await setLanguage(code);
			languageOpen.value = false;
		}),
});

// Delete account: the row opens a popup that asks first
const deleteOpen = ref(false);
const { run, pending: deleting, error: deleteError } = useAction();

const onDeleteAccount = () =>
	run(async () => {
		await deleteAccount();
		await navigateTo("/", { replace: true });
	});
</script>

<template>
	<div class="space-y-4">
		<NavHeader back="/profile" :title="$t('settings.title')" :profile="false" />

		<!-- Dialogs right under the header: closed, they still count as children,
		     and after the content the stack's last gap would add to the 24 px at
		     the end of the page -->
		<UiDialog v-model:open="languageOpen" :title="$t('settings.language')">
			<div class="space-y-4">
				<div class="rounded-card bg-paper px-4">
					<UiRadioList
						v-model="chosenLanguage"
						:label="$t('settings.language')"
						:options="languageOptions"
					/>
				</div>
				<UiAlert v-if="languageError" type="error">{{ languageError }}</UiAlert>
			</div>
		</UiDialog>

		<UiDialog v-model:open="deleteOpen" :title="$t('settings.deleteAccount')">
			<div class="space-y-4">
				<p class="text-base">
					{{ $t("settings.deleteConfirm") }}
				</p>
				<UiAlert v-if="deleteError" type="error">{{ deleteError }}</UiAlert>
				<div class="grid grid-cols-2 gap-2">
					<UiButton :disabled="deleting" @click="deleteOpen = false">
						{{ $t("common.cancel") }}
					</UiButton>
					<UiButton
						variant="danger-solid"
						:disabled="deleting"
						@click="onDeleteAccount"
					>
						{{ deleting ? $t("common.deleting") : $t("common.yesDelete") }}
					</UiButton>
				</div>
			</div>
		</UiDialog>

		<div class="space-y-8">
			<UiSettingsGroup :title="$t('settings.general')">
				<UiSettingsRow
					icon="nav:globe"
					blob="dot:sky-blue"
					color="text-sky-blue"
					:value="languageName"
					@click="languageOpen = true"
				>
					{{ $t("settings.language") }}
				</UiSettingsRow>
				<UiSettingsRow
					icon="nav:bell"
					blob="dot:peach-1"
					color="text-peach"
					soon
				>
					{{ $t("settings.pushNotifications") }}
				</UiSettingsRow>
			</UiSettingsGroup>

			<UiSettingsGroup :title="$t('settings.account')">
				<UiSettingsRow
					icon="nav:mail"
					blob="dot:lavender"
					color="text-lavender"
					to="/email/change"
				>
					{{ $t("settings.changeEmail") }}
				</UiSettingsRow>
				<UiSettingsRow
					icon="nav:key"
					blob="dot:vanilla-2"
					color="text-vanilla"
					to="/password/change"
				>
					{{ $t("settings.changePassword") }}
				</UiSettingsRow>
				<UiSettingsRow
					icon="nav:send"
					blob="dot:pink-2"
					color="text-pink"
					to="/password/reset"
				>
					{{ $t("settings.resetPassword") }}
				</UiSettingsRow>
				<UiSettingsRow
					icon="nav:log-out"
					blob="dot:peach-3"
					color="text-peach"
					:disabled="signingOut"
					@click="onSignOut"
				>
					{{ signingOut ? $t("settings.signingOut") : $t("settings.signOut") }}
				</UiSettingsRow>
				<UiSettingsRow
					icon="nav:trash"
					blob="dot:pink-3"
					color="text-pink"
					@click="deleteOpen = true"
				>
					{{ $t("settings.deleteAccount") }}
				</UiSettingsRow>
			</UiSettingsGroup>

			<UiSettingsGroup :title="$t('settings.safety')">
				<UiSettingsRow
					icon="nav:user-blocked"
					blob="dot:lilac"
					color="text-lilac"
					to="/settings/blocked"
				>
					{{ $t("settings.blocked") }}
				</UiSettingsRow>
				<UiSettingsRow
					icon="nav:shield"
					blob="dot:sage"
					color="text-sage"
					to="/safety"
				>
					{{ $t("settings.safetyTips") }}
				</UiSettingsRow>
			</UiSettingsGroup>

			<UiSettingsGroup :title="$t('settings.help')">
				<UiSettingsRow
					icon="nav:lifebuoy"
					blob="dot:coral"
					color="text-coral"
					soon
				>
					{{ $t("settings.support") }}
				</UiSettingsRow>
				<UiSettingsRow
					icon="nav:lock"
					blob="dot:sky-blue"
					color="text-sky-blue"
					soon
				>
					{{ $t("settings.privacy") }}
				</UiSettingsRow>
			</UiSettingsGroup>
		</div>
	</div>
</template>
