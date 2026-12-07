// Location and date filters (FilterChips): one state for Discover and the category
// pages, so a filter picked on one page still holds on the others.
// useState: shared by every component and kept while navigating.
// Docs: https://nuxt.com/docs/4.x/api/composables/use-state
//
// Usage:
//   const { filter, matches } = useActivityFilter();
//   const shown = computed(() => activities.value.filter(matches));

export const useActivityFilter = () => {
	// Starts at Anywhere, any date
	const filter = useState<ActivityFilter>("activity-filter", () => ({
		place: null,
		radius: FILTER_DEFAULT_RADIUS,
		when: null,
		day: null,
	}));
	// Taken on the server and reused in the browser, so "Today" matches
	const now = useNow("activity-filter");

	// Date keys that pass the date filter, null = any date
	const days = computed(() => {
		const { when, day } = filter.value;
		if (!when) return null;
		if (when === "day") return day ? [day] : null;
		return filterDays(when, now.value);
	});

	// Without a location an activity can't be in the radius, so a set place
	// hides it
	const matches = (activity: FilterableActivity) => {
		if (days.value && !days.value.includes(zurichDateKey(activity.starts_at)))
			return false;
		const { place, radius } = filter.value;
		if (!place) return true;
		const { lat, lng } = activity;
		if (lat === null || lng === null) return false;
		return distanceKm(place, { lat, lng }) <= radius;
	};

	// Labels of the two pills: "Luzern · 10 km", "Today" (in the app's language)
	const { t } = useNuxtApp().$i18n;
	const { formatDayKey } = useDates();
	const placeLabel = computed(() =>
		filter.value.place
			? `${filter.value.place.name} · ${filter.value.radius} km`
			: t("filter.anywhere"),
	);
	const dateLabel = computed(() => {
		const { when, day } = filter.value;
		if (when === "day" && day) return formatDayKey(day);
		return t(
			DATE_PRESETS.find((preset) => preset.value === when)?.label ??
				"filter.pickDay",
		);
	});

	// Quick picks: in the date panel and as a chip row on the category pages
	const pickWhen = (when: ActivityWhen | null) => {
		filter.value = { ...filter.value, when, day: null };
	};

	// Anywhere, any date (the radius stays for the next place)
	const clearFilter = () => {
		filter.value = { ...filter.value, place: null, when: null, day: null };
	};

	return {
		filter,
		now,
		matches,
		placeLabel,
		dateLabel,
		pickWhen,
		clearFilter,
	};
};

// Date quick picks, null = any date. label: a translation key
export const DATE_PRESETS: { value: ActivityWhen | null; label: string }[] = [
	{ value: null, label: "filter.anyDate" },
	{ value: "today", label: "filter.today" },
	{ value: "tomorrow", label: "filter.tomorrow" },
	{ value: "weekend", label: "filter.weekend" },
	{ value: "week", label: "filter.week" },
];
