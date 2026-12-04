<template>
	<div class="min-h-dvh">
		<!-- Like default.vue, but without the bottom nav: for steps that have to
		     be finished first (/onboarding), where every link would lead back
		     anyway. One root, no comment above it (page transition) -->
		<NuxtRouteAnnouncer />
		<main class="px-4 py-6">
			<slot />
		</main>
	</div>
</template>
