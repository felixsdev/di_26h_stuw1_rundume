// The date helpers (shared/utils/activityTime.ts, chat.ts, groupByDay.ts) in
// the app's language: month and weekday names ("Fr., 5. Dez.") and the words
// for today and tomorrow. Reactive: a computed or template that calls them
// updates when the language changes
//
// Usage:
//   const { formatDayKey, formatDayHeading, formatChatTime } = useDates();
//   {{ formatDayHeading(activity.starts_at, now) }}

export const useDates = () => {
	const { t, localeProperties } = useNuxtApp().$i18n;

	const locale = (): DateLocale => ({
		tag: localeProperties.value.language ?? "en-GB",
		today: t("dates.today"),
		tomorrow: t("dates.tomorrow"),
	});

	return {
		formatDayKey: (key: string, withYear = false) =>
			formatDayKey(key, withYear, locale()),
		formatDayHeading: (iso: string, nowIso: string) =>
			formatDayHeading(iso, nowIso, locale()),
		formatTimeRange: (startsAt: string, endsAt: string | null) =>
			formatTimeRange(startsAt, endsAt, locale()),
		formatActivityTime: (startsAt: string, endsAt: string | null) =>
			formatActivityTime(startsAt, endsAt, locale()),
		formatActivityWhen: (
			startsAt: string,
			endsAt: string | null,
			nowIso: string,
		) => formatActivityWhen(startsAt, endsAt, nowIso, locale()),
		formatChatTime: (iso: string, nowIso: string) =>
			formatChatTime(iso, nowIso, locale()),
		formatMonthYear: (year: number, month: number) =>
			formatMonthYear(year, month, locale()),
		monthNames: () => monthNames(locale()),
		groupByDay: <T extends { starts_at: string }>(
			activities: T[],
			nowIso: string,
		) => groupByDay(activities, nowIso, locale()),
	};
};
