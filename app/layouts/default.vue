<template>
	<!-- Shell of every page, and of the error page (app.vue and error.vue).
	     Page color and text color come from <html> (main.css) -->
	<div class="min-h-dvh pb-(--nav-height)">
		<NuxtRouteAnnouncer />
		<!-- Page padding lives here; each page's root is a space-y-4 stack -->
		<main class="px-4 py-6">
			<slot />
		</main>
		<NavBottom />
	</div>
</template>
