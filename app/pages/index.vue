<script setup lang="ts">
// Stays alive while another tab is open (useTabPage)
definePageMeta({ keepalive: true, scrollToTop: false });
useTabPage([dataKeys.activityMap.key]);

const { t } = useI18n();
// What it's found by in search (CLAUDE/SEO.md); the bottom nav still says
// "Entdecken". The description is the app's default (app.vue)
useHead({
	title: () => t("seo.homeTitle"),
});

const { points, error } = await useActivityMap();
// Header filters (location, date), shared with the category pages
const { filter, matches } = useActivityFilter();
// The user's own position as a dot, once they've allowed location
const myPosition = useMyPosition();

// Mood filter in the sheet below the map. 0 = any level of that mood
const moodFilter = ref<MoodFilter>({
	mood_energy: 0,
	mood_social: 0,
	mood_adventure: 0,
});
const filterOpen = ref(false);

// Last map view: useState outlives the page, so after opening an activity and
// coming back the map shows the same spot (null = default view)
const camera = useState<MapCamera | null>("discover-camera", () => null);

// An activity shows when it passes the header filters and its moods are at
// most MOOD_CLOSE steps from the picked levels in total (moodDistance).
// close: not an exact match
const visiblePoints = computed(() =>
	(points.value ?? []).flatMap((point) => {
		if (!matches(point)) return [];
		const distance = moodDistance(point, moodFilter.value);
		return distance <= MOOD_CLOSE ? [{ ...point, close: distance > 0 }] : [];
	}),
);

// "1 activity", "3 activities": all within the chosen distance, close ones too
const visibleCount = computed(() => {
	const count = visiblePoints.value.length;
	return t("discover.activityCount", count);
});

// Note over the map: loading, or nothing left after the filters
const status = computed(() => {
	if (!points.value) return t("discover.loading");
	if (!visiblePoints.value.length) return t("discover.empty");
	return "";
});

// Each pin shows the activity's photo or icon. Close matches are faded and passed
// first, so the exact ones lie on top
const markers = computed<MapMarker[]>(() =>
	[...visiblePoints.value]
		.sort((a, b) => Number(b.close) - Number(a.close))
		.map((point) => ({
			id: point.id,
			lng: point.lng,
			lat: point.lat,
			label: point.close
				? t("discover.closeMatch", { name: point.name })
				: point.name,
			photo: point.photo,
			icon: point.icon,
			faded: point.close,
		})),
);

// Tapped pin: its activity shows as a card above the nav. Gone when the
// filters hide it
const selectedId = ref<string | null>(null);
const selected = computed(() =>
	visiblePoints.value.find((point) => point.id === selectedId.value),
);
// Card and open sheet would cover each other: one closes the other
watch(selectedId, (id) => {
	if (id) filterOpen.value = false;
});
watch(filterOpen, (open) => {
	if (open) selectedId.value = null;
});
</script>

<template>
	<div>
		<!-- No space-y-4 on the root (styleguide exception): it would give the map a
		     bottom margin, which shrinks the fixed box and leaves a gap above the nav.
		     The content below has its own stack -->
		<!-- The map fills the whole screen, behind the header, the nav and
		     the filter sheet. It flies to the location filter's place. The sand shows until the map has loaded. The Mapbox
		     logo and attribution (bottom corners) move up above the nav and the
		     sheet's peek, so the nav (z-10) and sheet (z-5) don't cover them.
		     ! (important): Mapbox's CSS is unlayered and would beat Tailwind's
		     utilities layer, leaving them at bottom: 0 -->
		<div
			class="fixed inset-x-(--app-inset) top-(--app-top) bottom-(--app-bottom) bg-sand [&_.mapboxgl-ctrl-bottom-left]:bottom-[calc(var(--nav-height)+var(--sheet-peek))]! [&_.mapboxgl-ctrl-bottom-right]:bottom-[calc(var(--nav-height)+var(--sheet-peek))]!"
		>
			<MapView
				v-model:selected="selectedId"
				v-model:camera="camera"
				:markers="markers"
				:center="filter.place ?? undefined"
				:radius="filter.radius"
				:you="myPosition"
				class="h-full"
			/>
		</div>

		<!-- relative: stacks above the fixed map -->
		<div class="relative space-y-4">
			<!-- Filters instead of a title, so the page heading is for screen
			     readers only. transparent: the map shows through -->
			<h1 class="sr-only">{{ $t("seo.homeTitle") }}</h1>
			<NavHeader filters transparent />
			<UiAlert v-if="error" type="error">
				{{ apiErrorMessage(error) }}
			</UiAlert>
			<!-- While the pins load, and when the filters leave none: a small
			     note over the map (taps go through to it) -->
			<p
				v-else-if="status"
				role="status"
				class="pointer-events-none mx-auto w-fit rounded-pill bg-paper px-4 py-2 text-sm font-bold text-ink shadow-float motion-safe:animate-fade-in"
			>
				{{ status }}
			</p>
		</div>

		<UiSheet
			v-model:open="filterOpen"
			:title="$t('discover.moodTitle')"
			:meta="visibleCount"
		>
			<MoodSliders v-model="moodFilter" />
		</UiSheet>

		<!-- Preview of the tapped pin, fixed above the nav and over the sheet's
		     peek (z-10 > the sheet's z-5) -->
		<!-- It slides up a little and fades in, and back down when closed -->
		<Transition
			enter-active-class="transition-[opacity,translate] duration-200 ease-out motion-reduce:transition-none"
			leave-active-class="transition-[opacity,translate] duration-150 ease-in motion-reduce:transition-none"
			enter-from-class="translate-y-4 opacity-0"
			leave-to-class="translate-y-4 opacity-0"
		>
			<div
				v-if="selected"
				class="fixed inset-x-(--app-inset) bottom-[calc(var(--nav-height)+var(--app-bottom))] z-10 px-4 pb-4"
			>
				<ActivityPreview :activity="selected" />
			</div>
		</Transition>
	</div>
</template>
