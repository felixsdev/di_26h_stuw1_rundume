<script setup lang="ts">
// Only for logged-in users, see app/middleware/auth.ts
// The people the user blocked (Settings → Blocked profiles), each with
// Unblock. Blocking happens at the end of a profile (ProfileView)
definePageMeta({ middleware: "auth" });

const { t } = useI18n();
useHead({
	title: () => t("settings.blocked"),
});

const { blocked, error } = await useBlockedUsers();
const { unblock } = useBlockActions();

// The one being unblocked, its button waits
const busy = ref("");
const { run, error: unblockError } = useAction();
const onUnblock = async (username: string) => {
	busy.value = username;
	await run(() => unblock(username));
	busy.value = "";
};
</script>

<template>
	<div class="space-y-4">
		<NavHeader
			back="/settings"
			:title="$t('settings.blocked')"
			:profile="false"
		/>

		<UiAlert v-if="unblockError" type="error">{{ unblockError }}</UiAlert>
		<UiAlert v-if="error" type="error">{{ apiErrorMessage(error) }}</UiAlert>
		<template v-else-if="blocked">
			<p v-if="!blocked.length" class="text-base text-muted">
				{{ $t("settings.blockedNone") }}
			</p>
			<ul v-else class="space-y-2">
				<!-- The whole card opens the profile (like /friends/add): the
				     link's ::after covers it, Unblock is raised above it -->
				<li
					v-for="person in blocked"
					:key="person.username"
					class="relative flex hover-grow-card items-center gap-4 rounded-card bg-paper p-2 motion-safe:animate-fade-in"
				>
					<NuxtLink
						:to="userUrl(person.username)"
						class="flex min-w-0 flex-1 items-center gap-4 after:absolute after:inset-0 after:rounded-card focus-visible:outline-none focus-visible:after:outline-2 focus-visible:after:outline-ink"
					>
						<UiAvatar
							:name="person.username"
							:photo="person.photo"
							class="size-14 text-section"
						/>
						<span class="truncate text-base font-bold text-ink">
							{{ person.username }}
						</span>
					</NuxtLink>
					<UiButton
						variant="secondary"
						onPaper
						class="relative"
						:disabled="busy === person.username"
						@click="onUnblock(person.username)"
					>
						{{
							busy === person.username
								? $t("profile.block.unblocking")
								: $t("profile.block.unblock")
						}}
					</UiButton>
				</li>
			</ul>
		</template>
		<UiSkeleton v-else />
	</div>
</template>
