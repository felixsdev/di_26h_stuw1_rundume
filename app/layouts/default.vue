<template>
	<!-- Shell of every page, and of the error page (app.vue and error.vue) -->
	<div class="min-h-dvh bg-gray-50 pb-20 text-gray-950">
		<NuxtRouteAnnouncer />
		<!-- Page padding lives here; each page's root is a space-y-4 stack -->
		<main class="px-4 py-6">
			<slot />
		</main>
		<NavBottom />
	</div>
</template>
