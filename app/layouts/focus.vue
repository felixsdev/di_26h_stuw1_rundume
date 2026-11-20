<template>
	<!-- Like default.vue, but without the bottom nav: for steps that have to be
	     finished first (/onboarding), where every link would lead back anyway -->
	<div
		class="min-h-dvh bg-gray-50 text-gray-950 [--page-bg:var(--color-gray-50)]"
	>
		<NuxtRouteAnnouncer />
		<main class="px-4 py-6">
			<slot />
		</main>
	</div>
</template>
