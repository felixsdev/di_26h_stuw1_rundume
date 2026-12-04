<script setup lang="ts">
// "Route" popup: pick the maps app for directions to the point (Apple Maps,
// Google Maps, Waze), rows in one paper card like settings. Picking one
// opens it and closes the popup.
// Usage: <ActivityRouteDialog v-model:open="routeOpen" :point="{ lng, lat }" />
const props = defineProps<{ point: MapPoint }>();
const open = defineModel<boolean>("open", { default: false });

const apps = computed(() => mapApps(props.point));
</script>

<template>
	<UiDialog v-model:open="open" :title="$t('activity.route.label')">
		<p class="-mt-2 text-base text-muted">{{ $t("activity.route.openIn") }}</p>
		<ul class="divide-y divide-line rounded-card bg-paper px-4">
			<li v-for="app in apps" :key="app.name">
				<a
					:href="app.url"
					target="_blank"
					rel="noopener noreferrer"
					class="group flex min-h-14 press-card items-center gap-4 py-2 text-base font-bold text-ink focus-visible:outline-2 focus-visible:outline-ink"
					@click="open = false"
				>
					<span class="min-w-0 flex-1">{{ app.name }}</span>
					<Icon
						name="nav:chevron-right"
						class="size-5 shrink-0 text-muted transition-transform duration-300 group-hover:translate-x-1 motion-reduce:transition-none"
						aria-hidden="true"
					/>
				</a>
			</li>
		</ul>
	</UiDialog>
</template>
