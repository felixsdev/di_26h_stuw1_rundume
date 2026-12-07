<script setup lang="ts">
// Desktop (lg) shows the nav rail here too (the action bar no longer takes
// its place), except on pages with definePageMeta({ rail: false })
const route = useRoute();
const rail = computed(() => route.meta.rail !== false);
</script>

<template>
	<div
		class="min-h-dvh"
		:class="rail && 'lg:pl-(--side-width) lg:[--side-width:6rem]'"
	>
		<!-- Like default.vue, but without the bottom nav: for steps that have to
		     be finished first (/onboarding), where every link would lead back
		     anyway, and pages whose action bar takes the nav's place -->
		<NuxtRouteAnnouncer />
		<main class="page-column px-4 py-6">
			<slot />
		</main>
		<NavBottom v-if="rail" class="max-lg:hidden" />
	</div>
</template>
