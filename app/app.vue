<template>
	<div class="min-h-dvh bg-gray-50 pb-20 text-gray-950">
		<NuxtRouteAnnouncer />
		<!-- Page padding lives here; each page's root is a space-y-4 stack -->
		<main class="px-4 py-6">
			<NuxtPage />
		</main>
		<NavBottom />
	</div>
</template>
