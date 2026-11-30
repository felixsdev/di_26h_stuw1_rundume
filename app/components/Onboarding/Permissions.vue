<script setup lang="ts">
// Onboarding step 4: permissions, can be skipped (notifications not built
// yet). Location: "Allow" makes the browser ask. Allowed, Discover's
// location filter starts at the user's place. A page can't take a browser
// permission back or ask again once blocked, so then the button goes away.
// Continue and Skip both emit next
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
		<h1 class="type-title">Almost done!</h1>
		<p class="text-base text-muted">
			Two permissions so the app works better for you. Notifications are coming
			soon.
		</p>
		<ul class="space-y-4">
			<li class="flex items-center gap-4 rounded-card bg-paper p-4">
				<span class="relative size-11 shrink-0" aria-hidden="true">
					<Icon
						name="dot:vanilla-1"
						class="absolute inset-0 size-full text-vanilla"
					/>
					<Icon name="nav:map-pin" class="relative m-2.5 size-6" />
				</span>
				<span class="min-w-0 flex-1">
					<span class="block text-base font-bold">Location</span>
					<span class="block text-sm text-muted">
						Shows events near you. Others never see where you are. You can turn
						it off in your browser's settings.
					</span>
				</span>
				<span
					v-if="permission === 'granted'"
					class="grid size-8 shrink-0 place-items-center rounded-pill bg-green-100 text-green-700 motion-safe:animate-pop-in"
				>
					<Icon name="nav:check" class="size-5" aria-hidden="true" />
					<span class="sr-only">Allowed</span>
				</span>
				<UiTag
					v-else-if="permission !== 'prompt'"
					type="faded"
					class="shrink-0"
				>
					{{ permission === "denied" ? "Blocked" : "Not available" }}
				</UiTag>
				<UiButton
					v-else
					on-paper
					class="shrink-0"
					:disabled="locating"
					@click="allowLocation"
				>
					{{ locating ? "Asking..." : "Allow" }}
				</UiButton>
			</li>
			<li class="flex items-center gap-4 rounded-card bg-paper p-4">
				<span class="relative size-11 shrink-0" aria-hidden="true">
					<Icon
						name="dot:peach-2"
						class="absolute inset-0 size-full text-peach"
					/>
					<Icon name="nav:bell" class="relative m-2.5 size-6" />
				</span>
				<span class="min-w-0 flex-1">
					<span class="block text-base font-bold">Notifications</span>
					<span class="block text-sm text-muted">
						When someone joins, writes to you or an event starts soon.
					</span>
				</span>
				<UiTag type="faded" class="shrink-0">Coming soon</UiTag>
			</li>
		</ul>
		<UiActionBar class="mt-auto">
			<button
				type="button"
				class="flex min-h-12 w-full cursor-pointer items-center justify-center text-base font-bold text-ink hover:underline active:underline"
				@click="$emit('next')"
			>
				Skip
			</button>
			<UiButton variant="primary" class="w-full" @click="$emit('next')">
				Continue
			</UiButton>
		</UiActionBar>
	</div>
</template>
