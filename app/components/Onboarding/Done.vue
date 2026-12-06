<script setup lang="ts">
// Onboarding step 5: thanks, what's done and what's not on yet. Let's go →
// Discover
defineProps<{ profile: Profile }>();
// Location allowed on step 4 (the browser remembers it)
const { permission } = useDeviceLocation();
// Back to the page that needed the login (e.g. a shared link), else home
const { takeReturn } = useAuth();
const finish = () => navigateTo(takeReturn(), { replace: true });
</script>

<template>
	<div class="flex flex-1 flex-col gap-4">
		<NavSteps
			:step="5"
			:total="ONBOARDING_STEPS"
			back="/onboarding?step=permissions"
		/>
		<!-- Exceptions (styleguide Type, Corners): the big avatar letter
		     (4rem), and a 50% radius, since the pill radius isn't round at
		     128 px -->
		<UiAvatar
			:name="profile.username"
			:photo="profile.photo"
			class="mx-auto size-32 rounded-[50%]! font-display text-[4rem] motion-safe:animate-pop-in"
		/>
		<h1 class="text-center type-title">
			{{ $t("onboarding.done.thanks", { username: profile.username }) }}
		</h1>
		<p class="text-center text-base text-muted">
			{{ $t("onboarding.done.ready") }}
		</p>
		<ul class="divide-y divide-line rounded-card bg-paper px-4">
			<li
				v-for="item in [
					'onboarding.done.emailConfirmed',
					'onboarding.done.profileCreated',
					...(profile.likes.length ? ['onboarding.done.likesAdded'] : []),
					...(permission === 'granted' ? ['onboarding.done.locationOn'] : []),
				]"
				:key="item"
				class="flex min-h-14 items-center gap-4 py-2 text-base font-bold"
			>
				<span
					class="grid size-8 shrink-0 place-items-center rounded-pill bg-green-100 text-green-700"
					aria-hidden="true"
				>
					<Icon name="nav:check" class="size-5" />
				</span>
				{{ $t(item) }}
			</li>
			<!-- Not on: the badge and notifications (not built yet), location while
			     not allowed (step 4) -->
			<li
				v-for="item in [
					{
						label: 'onboarding.done.verifiedBadge',
						icon: 'nav:user-check',
						bg: 'bg-sky-blue',
						tag: 'common.comingSoon',
					},
					...(permission === 'granted'
						? []
						: [
								{
									label: 'onboarding.done.location',
									icon: 'nav:map-pin',
									bg: 'bg-vanilla',
									tag: 'onboarding.done.off',
								},
							]),
					{
						label: 'onboarding.done.notifications',
						icon: 'nav:bell',
						bg: 'bg-peach',
						tag: 'common.comingSoon',
					},
				]"
				:key="item.label"
				class="flex min-h-14 items-center gap-4 py-2 text-base font-bold"
			>
				<span
					class="grid size-8 shrink-0 place-items-center rounded-pill"
					:class="item.bg"
					aria-hidden="true"
				>
					<Icon :name="item.icon" class="size-5" />
				</span>
				<span class="min-w-0 flex-1">{{ $t(item.label) }}</span>
				<UiTag type="faded">{{ $t(item.tag) }}</UiTag>
			</li>
		</ul>
		<UiActionBar sticky class="mt-auto">
			<UiButton variant="primary" class="w-full" @click="finish">
				{{ $t("onboarding.done.letsGo") }}
			</UiButton>
		</UiActionBar>
	</div>
</template>
