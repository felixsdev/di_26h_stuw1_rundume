<template>
	<!-- Like default.vue, but without the bottom nav: for steps that have to be
	     finished first (/onboarding), where every link would lead back anyway.
	     --nav-height: the action bar (UiActionBar) then sits near the bottom edge -->
	<div class="min-h-dvh [--nav-height:1rem]">
		<NuxtRouteAnnouncer />
		<main class="px-4 py-6">
			<slot />
		</main>
	</div>
</template>
