// Activity times: entered and shown in ACTIVITY_TIMEZONE (limits.ts), the same
// on the server and in the browser, so server-rendered times match.
// Stored as timestamptz (UTC ISO strings in the API).
// The form works with wall time "YYYY-MM-DDTHH:mm", the value format of
// <input type="datetime-local">, which has no time zone.
// Words ("Fri 21 Nov", "Today") follow a DateLocale: the app passes the chosen
// language's (app/composables/useDates.ts), English is the default
// Docs: https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/Intl/DateTimeFormat

const LOCAL = /^(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2})$/;

// h23: midnight is "00", never "24"
const parts = new Intl.DateTimeFormat("en-GB", {
	timeZone: ACTIVITY_TIMEZONE,
	year: "numeric",
	month: "2-digit",
	day: "2-digit",
	hour: "2-digit",
	minute: "2-digit",
	hourCycle: "h23",
});

// The language of the words: a BCP 47 tag for Intl ("de-CH") and the
// words for today and tomorrow
export type DateLocale = { tag: string; today: string; tomorrow: string };
const ENGLISH: DateLocale = {
	tag: "en-GB",
	today: "Today",
	tomorrow: "Tomorrow",
};

// One formatter per language and with or without the year, made on first use
const wordFormats = new Map<string, Intl.DateTimeFormat>();
const wordFormat = (tag: string, withYear: boolean) => {
	const key = `${tag}|${withYear}`;
	let format = wordFormats.get(key);
	if (!format) {
		format = new Intl.DateTimeFormat(tag, {
			timeZone: ACTIVITY_TIMEZONE,
			weekday: "short",
			day: "numeric",
			month: "short",
			...(withYear ? { year: "numeric" } : {}),
		});
		wordFormats.set(key, format);
	}
	return format;
};

const pick = (formatter: Intl.DateTimeFormat, time: number) => {
	const out: Record<string, string> = {};
	for (const { type, value } of formatter.formatToParts(time))
		out[type] = value;
	return out;
};

const wall = (time: number) => {
	const p = pick(parts, time);
	return {
		year: p.year!.padStart(4, "0"),
		month: p.month!,
		day: p.day!,
		hour: p.hour!,
		minute: p.minute!,
	};
};

// The wall time of an instant: "2026-11-21T18:00"
export const isoToZurichLocal = (iso: string) => {
	const w = wall(Date.parse(iso));
	return `${w.year}-${w.month}-${w.day}T${w.hour}:${w.minute}`;
};

// Wall time → UTC ISO string. null when the text isn't a valid
// "YYYY-MM-DDTHH:mm", or the time doesn't exist (skipped by the clock change)
export const zurichLocalToIso = (local: string): string | null => {
	const m = LOCAL.exec(local);
	if (!m) return null;
	const [y, mo, d, h, mi] = m.slice(1).map(Number) as [
		number,
		number,
		number,
		number,
		number,
	];
	const asUtc = Date.UTC(y, mo - 1, d, h, mi);
	// How far the zone is ahead of UTC at a given instant
	const offset = (time: number) => {
		const w = wall(time);
		return Date.UTC(+w.year, +w.month - 1, +w.day, +w.hour, +w.minute) - time;
	};
	// Twice, in case the first guess lands on the other side of a clock change
	const time = asUtc - offset(asUtc - offset(asUtc));
	if (Number.isNaN(time)) return null;
	const iso = new Date(time).toISOString();
	// Round trip: catches days like 31 February and times in the clock change gap
	return isoToZurichLocal(iso) === local ? iso : null;
};

// The date in the zone, for grouping: "2026-11-21"
export const zurichDateKey = (iso: string) =>
	isoToZurichLocal(iso).slice(0, 10);

const time = (iso: string) => isoToZurichLocal(iso).slice(11);

// "Fri 21 Nov 2026", "Fr., 21. Nov. 2026" (or without the year). English
// without the comma Intl puts after the weekday when there is a year
const dateWords = (iso: string, withYear = true, locale = ENGLISH) => {
	const text = wordFormat(locale.tag, withYear).format(Date.parse(iso));
	return locale.tag.startsWith("en") ? text.replace(", ", " ") : text;
};

// "Fri 21 Nov 2026, 18:00", "Fri 21 Nov 2026, 18:00-21:00" (hyphen: Satoshi's
// en dash is too wide) or, across midnight, "Fri 21 Nov 2026, 18:00 – Sat 22 Nov, 02:00"
export const formatActivityTime = (
	startsAt: string,
	endsAt: string | null,
	locale = ENGLISH,
) => {
	const start = `${dateWords(startsAt, true, locale)}, ${time(startsAt)}`;
	if (!endsAt) return start;
	if (zurichDateKey(endsAt) === zurichDateKey(startsAt))
		return `${start}-${time(endsAt)}`;
	const sameYear =
		zurichDateKey(endsAt).slice(0, 4) === zurichDateKey(startsAt).slice(0, 4);
	return `${start} – ${dateWords(endsAt, !sameYear, locale)}, ${time(endsAt)}`;
};

// Only the times: "18:00", "18:00-21:00" or, across midnight,
// "18:00 – Sat 22 Nov, 02:00"
export const formatTimeRange = (
	startsAt: string,
	endsAt: string | null,
	locale = ENGLISH,
) => {
	if (!endsAt) return time(startsAt);
	if (zurichDateKey(endsAt) === zurichDateKey(startsAt))
		return `${time(startsAt)}-${time(endsAt)}`;
	const sameYear =
		zurichDateKey(endsAt).slice(0, 4) === zurichDateKey(startsAt).slice(0, 4);
	return `${time(startsAt)} – ${dateWords(endsAt, !sameYear, locale)}, ${time(endsAt)}`;
};

// Day and time of an activity, as on its page and in its chat: "Tomorrow,
// 18:00-20:00" (formatDayHeading, formatTimeRange). Pass a nowIso taken on
// the server (useState), like formatDayHeading
export const formatActivityWhen = (
	startsAt: string,
	endsAt: string | null,
	nowIso: string,
	locale = ENGLISH,
) =>
	`${formatDayHeading(startsAt, nowIso, locale)}, ${formatTimeRange(startsAt, endsAt, locale)}`;

// A date key n days later: addDays("2026-11-30", 1) → "2026-12-01"
export const addDays = (key: string, n: number) => {
	const [y, m, d] = key.split("-").map(Number) as [number, number, number];
	return new Date(Date.UTC(y, m - 1, d + n)).toISOString().slice(0, 10);
};

// Wall time n minutes later (plain clock math, no time zone):
// addMinutes("2026-11-30T23:00", 120) → "2026-12-01T01:00"
export const addMinutes = (local: string, n: number) =>
	new Date(Date.parse(`${local}Z`) + n * 60_000).toISOString().slice(0, 16);

// Minutes from wall time a to wall time b (negative when b is earlier)
export const minutesBetween = (a: string, b: string) =>
	(Date.parse(`${b}Z`) - Date.parse(`${a}Z`)) / 60_000;

// The date keys a preset "when" filter covers, seen from nowIso (taken on the
// server, like formatDayHeading). Weekend: the coming Saturday and Sunday (only
// today on a Sunday). Week: today up to Sunday
export const filterDays = (
	when: Exclude<ActivityWhen, "day">,
	nowIso: string,
) => {
	const today = zurichDateKey(nowIso);
	if (when === "today") return [today];
	if (when === "tomorrow") return [addDays(today, 1)];
	// Day of the week of the date itself (0 = Sunday), no time zone involved
	const weekday = new Date(`${today}T00:00:00Z`).getUTCDay();
	const toSunday = (7 - weekday) % 7;
	const from = when === "week" ? 0 : Math.max(toSunday - 1, 0);
	return Array.from({ length: toSunday - from + 1 }, (_, i) =>
		addDays(today, from + i),
	);
};

// A date key as words, for the date filter: "Fri 28 Nov" (or with the year)
export const formatDayKey = (key: string, withYear = false, locale = ENGLISH) =>
	dateWords(`${key}T12:00:00Z`, withYear, locale);

// A month with its year, for the calendar header: "December 2026",
// "Dezember 2026". month: 0-11
export const formatMonthYear = (
	year: number,
	month: number,
	locale = ENGLISH,
) =>
	new Intl.DateTimeFormat(locale.tag, {
		month: "long",
		year: "numeric",
		timeZone: "UTC",
	}).format(Date.UTC(year, month, 1));

// The 12 short month names, January first, for the date wheel: "Jan",
// "Feb", … / "Jan.", "Feb.", …
export const monthNames = (locale = ENGLISH) => {
	const format = new Intl.DateTimeFormat(locale.tag, {
		month: "short",
		timeZone: "UTC",
	});
	return Array.from({ length: 12 }, (_, i) =>
		format.format(Date.UTC(2000, i, 1)),
	);
};

// Heading of a day in a list: "Today", "Tomorrow" or "Fri 21 Nov" (with the
// year when it isn't this year). Pass a nowIso taken on the server (useState), so
// the server and the browser agree on what "today" is
export const formatDayHeading = (
	iso: string,
	nowIso: string,
	locale = ENGLISH,
) => {
	const day = zurichDateKey(iso);
	const today = zurichDateKey(nowIso);
	if (day === today) return locale.today;
	if (day === addDays(today, 1)) return locale.tomorrow;
	return dateWords(iso, day.slice(0, 4) !== today.slice(0, 4), locale);
};

// Without an end time an activity counts as one hour long (calendar export,
// "Finished" tag)
const DEFAULT_LENGTH_MS = 60 * 60 * 1000;

// When it ends: ends_at, else an hour after the start
export const activityEnd = (startsAt: string, endsAt: string | null) =>
	new Date(
		endsAt ? Date.parse(endsAt) : Date.parse(startsAt) + DEFAULT_LENGTH_MS,
	);
