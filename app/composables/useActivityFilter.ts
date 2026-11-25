// Location and date filters (FilterChips): one state for Discover and the category
// pages, so a filter picked on one page still holds on the others.
// useState: shared by every component and kept while navigating.
// Docs: https://nuxt.com/docs/4.x/api/composables/use-state
//
// Usage:
//   const { filter, filtering, matches } = useActivityFilter();
//   const shown = computed(() => activities.value.filter(matches));

export const useActivityFilter = () => {
	const filter = useState<ActivityFilter>("activity-filter", () => ({
		place: FILTER_DEFAULT_PLACE,
		radius: FILTER_DEFAULT_RADIUS,
		when: null,
		day: null,
	}));
	// Taken on the server and reused in the browser, so "Today" matches
	const now = useState("activity-filter-now", () => new Date().toISOString());

	// Date keys that pass the date filter, null = any date
	const days = computed(() => {
		const { when, day } = filter.value;
		if (!when) return null;
		if (when === "day") return day ? [day] : null;
		return filterDays(when, now.value);
	});

	// Something is filtered besides the start (Luzern · 10 km): shows counts
	const filtering = computed(
		() =>
			days.value !== null ||
			filter.value.place?.name !== FILTER_DEFAULT_PLACE.name ||
			filter.value.radius !== FILTER_DEFAULT_RADIUS,
	);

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

	// Labels of the two pills: "Luzern · 10 km", "Today"
	const placeLabel = computed(() =>
		filter.value.place
			? `${filter.value.place.name} · ${filter.value.radius} km`
			: "Anywhere",
	);
	const dateLabel = computed(() => {
		const { when, day } = filter.value;
		if (when === "day" && day) return formatDayKey(day);
		return DATE_LABELS[when ?? "any"];
	});

	// Quick picks: in the date panel and as a chip row on the category pages
	const pickWhen = (when: ActivityWhen | null) => {
		filter.value = { ...filter.value, when, day: null };
	};

	return {
		filter,
		now,
		filtering,
		matches,
		placeLabel,
		dateLabel,
		pickWhen,
	};
};

// Date quick picks, null = any date
export const DATE_PRESETS: { value: ActivityWhen | null; label: string }[] = [
	{ value: null, label: "Any date" },
	{ value: "today", label: "Today" },
	{ value: "tomorrow", label: "Tomorrow" },
	{ value: "weekend", label: "This weekend" },
	{ value: "week", label: "This week" },
];

const DATE_LABELS: Record<
	Exclude<ActivityWhen, "day"> | "any" | "day",
	string
> = {
	any: "Any date",
	today: "Today",
	tomorrow: "Tomorrow",
	weekend: "This weekend",
	week: "This week",
	day: "Pick a day",
};
