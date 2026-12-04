// Activities by day under a heading ("Today", "Tomorrow", "Fri 5 Dec"), for
// lists that are already sorted by start (either way), so each day is one run.
// Pass a nowIso taken on the server (useState), like formatDayHeading

import type { DateLocale } from "#shared/utils/activityTime";

export const groupByDay = <T extends { starts_at: string }>(
	activities: T[],
	nowIso: string,
	locale?: DateLocale,
) => {
	const groups: { heading: string; activities: T[] }[] = [];
	for (const activity of activities) {
		const heading = formatDayHeading(activity.starts_at, nowIso, locale);
		const last = groups.at(-1);
		if (last?.heading === heading) last.activities.push(activity);
		else groups.push({ heading, activities: [activity] });
	}
	return groups;
};
