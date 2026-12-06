<script setup lang="ts">
// Onboarding step 4: permissions, all optional (notifications not built
// yet). Location: "Allow" makes the browser ask. Allowed, Discover's
// location filter starts at the user's place. A page can't take a browser
// permission back or ask again once blocked, so then the button goes away.
// Continue emits next, allowed or not
defineEmits<{ next: [] }>();
const { permission, locate } = useDeviceLocation();
const { filter } = useActivityFilter();
const locating = ref(false);
const allowLocation = async () => {
	locating.value = true;
	try {
		filter.value = { ...filter.value, place: await locate() };
	} catch {
		// Blocked or not found: permission says which, the card shows it
	} finally {
		locating.value = false;
	}
};
</script>

<template>
	<div class="flex flex-1 flex-col gap-4">
		<NavSteps
			:step="4"
			:total="ONBOARDING_STEPS"
			back="/onboarding?step=likes"
		/>
		<h1 class="type-title">{{ $t("onboarding.permissions.title") }}</h1>
		<p class="text-base text-muted">
			{{ $t("onboarding.permissions.intro") }}
		</p>
		<ul class="space-y-4">
			<li class="flex items-center gap-4 rounded-card bg-paper p-4">
				<span
					class="relative grid size-11 shrink-0 place-items-center"
					aria-hidden="true"
				>
					<Icon
						name="dot:vanilla-1"
						class="absolute inset-0 size-full text-vanilla"
					/>
					<Icon name="nav:map-pin" class="relative size-6" />
				</span>
				<span class="min-w-0 flex-1">
					<span class="block text-base font-bold">{{
						$t("onboarding.permissions.location")
					}}</span>
					<span class="block text-sm text-muted">
						{{ $t("onboarding.permissions.locationText") }}
					</span>
				</span>
				<span
					v-if="permission === 'granted'"
					class="grid size-8 shrink-0 place-items-center rounded-pill bg-mint text-ink motion-safe:animate-pop-in"
				>
					<Icon name="nav:check" class="size-5" aria-hidden="true" />
					<span class="sr-only">{{
						$t("onboarding.permissions.allowed")
					}}</span>
				</span>
				<UiTag
					v-else-if="permission !== 'prompt'"
					type="faded"
					class="shrink-0"
				>
					{{
						permission === "denied"
							? $t("onboarding.permissions.blocked")
							: $t("onboarding.permissions.notAvailable")
					}}
				</UiTag>
				<UiButton
					v-else
					on-paper
					class="shrink-0"
					:disabled="locating"
					@click="allowLocation"
				>
					{{
						locating
							? $t("onboarding.permissions.asking")
							: $t("onboarding.permissions.allow")
					}}
				</UiButton>
			</li>
			<li class="flex items-center gap-4 rounded-card bg-paper p-4">
				<span
					class="relative grid size-11 shrink-0 place-items-center"
					aria-hidden="true"
				>
					<Icon
						name="dot:peach-2"
						class="absolute inset-0 size-full text-peach"
					/>
					<Icon name="nav:bell" class="relative size-6" />
				</span>
				<span class="min-w-0 flex-1">
					<span class="block text-base font-bold">{{
						$t("onboarding.permissions.notifications")
					}}</span>
					<span class="block text-sm text-muted">
						{{ $t("onboarding.permissions.notificationsText") }}
					</span>
				</span>
				<UiTag type="faded" class="shrink-0">{{
					$t("common.comingSoon")
				}}</UiTag>
			</li>
		</ul>
		<UiActionBar sticky class="mt-auto">
			<UiButton variant="primary" class="w-full" @click="$emit('next')">
				{{ $t("common.continue") }}
			</UiButton>
		</UiActionBar>
	</div>
</template>
