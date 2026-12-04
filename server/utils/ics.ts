// One event as an iCalendar file (.ics, RFC 5545), for "Add to calendar".
// Times in UTC, so every calendar app shows them in its own time zone.
//
// Usage:
//   const ics = icsEvent({ uid, title, starts, ends, description, url, lat, lng });

type IcsEvent = {
	uid: string;
	title: string;
	starts: Date;
	ends: Date;
	description?: string | null;
	url?: string;
	lat?: number | null;
	lng?: number | null;
};

// 2026-12-05T13:50:00.000Z → 20261205T135000Z
const icsDate = (date: Date) =>
	date
		.toISOString()
		.replace(/[-:]/g, "")
		.replace(/\.\d{3}/, "");

// Backslash, semicolon, comma and line breaks are escaped in text values
const icsText = (text: string) =>
	text
		.replace(/\\/g, "\\\\")
		.replace(/;/g, "\\;")
		.replace(/,/g, "\\,")
		.replace(/\r?\n/g, "\\n");

// Lines longer than 75 bytes continue on the next line after a space
const fold = (line: string) => {
	const bytes = new TextEncoder();
	const parts: string[] = [];
	let part = "";
	for (const char of line) {
		const limit = parts.length ? 74 : 75;
		if (bytes.encode(part + char).length > limit) {
			parts.push(part);
			part = "";
		}
		part += char;
	}
	parts.push(part);
	return parts.join("\r\n ");
};

export const icsEvent = (event: IcsEvent) => {
	const lines = [
		"BEGIN:VCALENDAR",
		"VERSION:2.0",
		"PRODID:-//meetup//activity//EN",
		"CALSCALE:GREGORIAN",
		"METHOD:PUBLISH",
		"BEGIN:VEVENT",
		`UID:${event.uid}`,
		`DTSTAMP:${icsDate(new Date())}`,
		`DTSTART:${icsDate(event.starts)}`,
		`DTEND:${icsDate(event.ends)}`,
		`SUMMARY:${icsText(event.title)}`,
	];
	if (event.description)
		lines.push(`DESCRIPTION:${icsText(event.description)}`);
	if (event.url) lines.push(`URL:${event.url}`);
	if (event.lat != null && event.lng != null) {
		lines.push(`GEO:${event.lat};${event.lng}`);
	}
	lines.push("END:VEVENT", "END:VCALENDAR");
	// Lines end in CRLF
	return lines.map(fold).join("\r\n") + "\r\n";
};
