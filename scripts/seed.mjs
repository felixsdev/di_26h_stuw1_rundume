// Fills the Supabase project with demo content (users, groups, activities,
// chats) for presentations. Writes with the secret key, like the server.
// Dates are relative to the day it runs (Europe/Zurich), so run it shortly
// before the presentation.
//
// Demo users get emails demo-<name>@example.com and the password below, so
// you can log in as any of them. Every account that isn't a demo user (your
// own) is woven in: friends, a friend request, a group invite, a join
// request on your own activity, chats. Sign up your accounts before seeding.
//
// Photos are optional: put JPEGs (under 4 MB) in scripts/seed-photos/, named
// as the `photo` fields below (e.g. fondue.jpg, lena.jpg). Without a file the
// icon is used. Thumbnails are made with macOS `sips`.
//
// Usage:
//   node --env-file=.env scripts/seed.mjs          add demo content
//   node --env-file=.env scripts/seed.mjs --reset  delete demo users first
//                                                  (and with them their content)
//   node --env-file=.env scripts/seed.mjs --reset-only

import { execFileSync } from "node:child_process";
import { createHash, randomUUID } from "node:crypto";
import { existsSync, mkdtempSync, readFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { createClient } from "@supabase/supabase-js";
import { AwsClient } from "aws4fetch";

const DEMO_PREFIX = "demo-";
const DEMO_DOMAIN = "@example.com";
const DEMO_PASSWORD = "Password1!";
const PHOTO_DIR = new URL("./seed-photos/", import.meta.url).pathname;
const TIMEZONE = "Europe/Zurich";

const env = process.env;
for (const key of ["NUXT_PUBLIC_SUPABASE_URL", "NUXT_SUPABASE_SECRET_KEY"]) {
	if (!env[key]) {
		console.error(
			`Missing ${key}. Run with: node --env-file=.env scripts/seed.mjs`,
		);
		process.exit(1);
	}
}

const db = createClient(
	env.NUXT_PUBLIC_SUPABASE_URL,
	env.NUXT_SUPABASE_SECRET_KEY,
	{ auth: { persistSession: false, autoRefreshToken: false } },
);

// Throws on a Supabase error, returns the data otherwise
const must = async (promise, what) => {
	const { data, error } = await promise;
	if (error) throw new Error(`${what}: ${error.message}`);
	return data;
};

// ---------------------------------------------------------------------------
// Time: a Zurich wall-clock time, days from today, as a Date

const zurichParts = (date) =>
	Object.fromEntries(
		new Intl.DateTimeFormat("en-CA", {
			timeZone: TIMEZONE,
			year: "numeric",
			month: "2-digit",
			day: "2-digit",
			hour: "2-digit",
			minute: "2-digit",
			hourCycle: "h23",
		})
			.formatToParts(date)
			.map((p) => [p.type, Number(p.value)]),
	);

const today = zurichParts(new Date());

// at(2, "19:30") → the day after tomorrow, 19:30 in Zurich
const at = (days, time) => {
	const [hour, minute] = time.split(":").map(Number);
	const guess = Date.UTC(
		today.year,
		today.month - 1,
		today.day + days,
		hour,
		minute,
	);
	const shown = zurichParts(new Date(guess));
	const offset =
		Date.UTC(shown.year, shown.month - 1, shown.day, shown.hour, shown.minute) -
		guess;
	return new Date(guess - offset);
};
const hoursAgo = (h) => new Date(Date.now() - h * 3600_000);
const iso = (date) => date.toISOString();

// ---------------------------------------------------------------------------
// Photos (optional, R2)

const r2 = (() => {
	const keys = [
		"NUXT_R2_ACCESS_KEY_ID",
		"NUXT_R2_SECRET_ACCESS_KEY",
		"NUXT_R2_ACCOUNT_ID",
		"NUXT_R2_BUCKET",
	];
	if (!keys.every((k) => env[k])) return null;
	const client = new AwsClient({
		accessKeyId: env.NUXT_R2_ACCESS_KEY_ID,
		secretAccessKey: env.NUXT_R2_SECRET_ACCESS_KEY,
		service: "s3",
		region: "auto",
	});
	const host = [
		env.NUXT_R2_ACCOUNT_ID,
		env.NUXT_R2_JURISDICTION,
		"r2.cloudflarestorage.com",
	]
		.filter(Boolean)
		.join(".");
	return { client, bucketUrl: `https://${host}/${env.NUXT_R2_BUCKET}` };
})();

const thumbDir = mkdtempSync(join(tmpdir(), "rundume-seed-"));

const putFile = async (key, data) => {
	const response = await r2.client.fetch(`${r2.bucketUrl}/${key}`, {
		method: "PUT",
		body: new Uint8Array(data),
		headers: {
			"Content-Type": "image/jpeg",
			"Cache-Control": "public, max-age=31536000, immutable",
		},
	});
	if (!response.ok)
		throw new Error(
			`R2 upload failed: ${response.status} ${await response.text()}`,
		);
};

// Uploads scripts/seed-photos/<name> and a 320 px thumbnail under folder.
// Returns { photo_path, thumb_path } or null (no file, no R2)
const uploadPhoto = async (name, folder) => {
	if (!name || !r2) return null;
	const file = join(PHOTO_DIR, name);
	if (!existsSync(file)) return null;
	const data = readFileSync(file);
	if (data.length > 4 * 1024 * 1024) {
		console.warn(`  skipped ${name}: over 4 MB`);
		return null;
	}
	const base = `${folder}/${randomUUID()}`;
	const keys = { photo_path: `${base}.jpg`, thumb_path: null };
	await putFile(keys.photo_path, data);
	try {
		const out = join(thumbDir, `${randomUUID()}.jpg`);
		execFileSync(
			"sips",
			["-Z", "320", "-s", "format", "jpeg", file, "--out", out],
			{ stdio: "ignore" },
		);
		keys.thumb_path = `${base}-thumb.jpg`;
		await putFile(keys.thumb_path, readFileSync(out));
	} catch {
		// No sips (not macOS): lists show the full photo
	}
	return keys;
};

const removePhotos = async (keys) => {
	const unique = [...new Set(keys.filter(Boolean))];
	if (!unique.length || !r2) return;
	for (let i = 0; i < unique.length; i += 1000) {
		const body = `<?xml version="1.0" encoding="UTF-8"?><Delete><Quiet>true</Quiet>${unique
			.slice(i, i + 1000)
			.map((key) => `<Object><Key>${key}</Key></Object>`)
			.join("")}</Delete>`;
		const response = await r2.client.fetch(`${r2.bucketUrl}?delete`, {
			method: "POST",
			body,
			headers: {
				"Content-Type": "application/xml",
				"Content-MD5": createHash("md5").update(body).digest("base64"),
			},
		});
		const answer = await response.text();
		if (!response.ok || answer.includes("<Error>"))
			console.warn(`R2 delete failed: ${answer}`);
	}
};

// ---------------------------------------------------------------------------
// Content

// key: used below to refer to the user; photo: optional file in seed-photos/
const USERS = [
	{
		key: "lena",
		username: "lena.meier",
		bio: "Bergkind aus Kriens. Am liebsten draussen, egal bei welchem Wetter.",
		location: "Kriens",
		birth: "1998-04-12",
		likes: ["Wandern", "Fondue", "Skitouren"],
		icons: ["hiking", "picnic", "ski"],
		language: "de",
		photo: "lena.jpg",
	},
	{
		key: "jonas",
		username: "jonas_b",
		bio: "Velo, Kaffee, Velo. Suche immer Leute für Feierabendrunden.",
		location: "Luzern",
		birth: "1995-09-03",
		likes: ["Velo", "Kaffee", "Bouldern"],
		icons: ["bike", "picnic", "climbing"],
		language: "de",
		photo: "jonas.jpg",
	},
	{
		key: "mia",
		username: "mia.kaufmann",
		bio: "Yoga-Lehrerin, Pflanzenmama, Sauna-Fan.",
		location: "Luzern",
		birth: "1997-01-22",
		likes: ["Yoga", "Sauna", "Pflanzen"],
		icons: ["yoga", "wellness", "gardening"],
		language: "de",
		photo: "mia.jpg",
	},
	{
		key: "noah",
		username: "noah.frei",
		bio: "Brettspiele, Jassen und gute Pizza. Immer für einen Spieleabend zu haben.",
		location: "Emmen",
		birth: "1999-07-30",
		likes: ["Brettspiele", "Jassen", "Pizza"],
		icons: ["sport-trophy", "sport-medal", "picnic"],
		language: "de",
		photo: "noah.jpg",
	},
	{
		key: "sara",
		username: "sara_rossi",
		bio: "Moved to Lucerne for work. Looking for people to explore the mountains with.",
		location: "Luzern",
		birth: "1996-11-08",
		likes: ["Hiking", "Photography", "Travel"],
		icons: ["hiking", "nature-hills-with-sun", "travel"],
		language: "en",
		photo: "sara.jpg",
	},
	{
		key: "luca",
		username: "luca.steiner",
		bio: "Fussball am Montag, Tennis am Donnerstag, Couch am Sonntag.",
		location: "Horw",
		birth: "1994-02-17",
		likes: ["Fussball", "Tennis", "Grillieren"],
		icons: ["football", "sport-tennis", "barbecue"],
		language: "de",
		photo: "luca.jpg",
	},
	{
		key: "elena",
		username: "elena.v",
		bio: "Tanzen ist meine Therapie. Salsa, Bachata, Disco.",
		location: "Luzern",
		birth: "2000-05-14",
		likes: ["Salsa", "Konzerte", "Kunst"],
		icons: ["dance-ballet", "dance-disco-ball", "nature-flower"],
		language: "de",
		photo: "elena.jpg",
	},
	{
		key: "tim",
		username: "tim_huber",
		bio: "Snowboarder im Winter, Seeschwimmer im Sommer.",
		location: "Ebikon",
		birth: "1997-12-01",
		likes: ["Snowboard", "Seeschwimmen", "Camping"],
		icons: ["ski-beanie", "swimming", "camping"],
		language: "de",
		photo: "tim.jpg",
	},
	{
		key: "anna",
		username: "anna.graf",
		bio: "Lauftreff-Organisatorin. Tempo egal, Hauptsache zusammen.",
		location: "Luzern",
		birth: "1993-03-25",
		likes: ["Laufen", "Fitness", "Smoothies"],
		icons: ["sport-stopwatch", "fitness", "nature-leaf"],
		language: "de",
		photo: "anna.jpg",
	},
	{
		key: "david",
		username: "david.okafor",
		bio: "Engineer, amateur chef, always up for a lake swim.",
		location: "Meggen",
		birth: "1992-08-19",
		likes: ["Cooking", "Swimming", "Basketball"],
		icons: ["barbecue", "swimming", "sport-basketball"],
		language: "en",
		photo: "david.jpg",
	},
	{
		key: "nina",
		username: "nina_wyss",
		bio: "Pilze sammeln, Kräuter trocknen, Waldspaziergänge.",
		location: "Malters",
		birth: "1996-10-10",
		likes: ["Pilze", "Natur", "Tee"],
		icons: ["nature-mushroom", "nature-fir-trees", "nature-leaf"],
		language: "de",
		photo: "nina.jpg",
	},
	{
		key: "marco",
		username: "marco.bianchi",
		bio: "Ticino in Luzern. Ich koche Risotto für alle.",
		location: "Luzern",
		birth: "1991-06-06",
		likes: ["Risotto", "Wein", "Wandern"],
		icons: ["picnic", "nature-hills-with-sun", "hiking"],
		language: "de",
		photo: "marco.jpg",
	},
	{
		key: "chiara",
		username: "chiara.l",
		bio: "Skifahren, Schlitteln, Glühwein. Winter ist die beste Jahreszeit.",
		location: "Engelberg",
		birth: "1999-02-02",
		likes: ["Ski", "Schlitteln", "Glühwein"],
		icons: ["ski-skier", "ski-snowman", "ski-gondola"],
		language: "de",
		photo: "chiara.jpg",
	},
	{
		key: "ben",
		username: "ben.schmid",
		bio: "Neu in der Stadt, offen für alles.",
		location: "Luzern",
		birth: "2001-09-27",
		likes: ["Musik", "Volleyball", "Reisen"],
		icons: ["dance-disco-ball", "beach", "roadtrip-map"],
		language: "de",
		photo: "ben.jpg",
	},
	{
		key: "julia",
		username: "julia.amrein",
		bio: "Fotografin. Ich bin die mit der Kamera bei jedem Ausflug.",
		location: "Littau",
		birth: "1995-04-04",
		likes: ["Fotografie", "Museen", "Kaffee"],
		icons: ["nature-butterfly", "travel", "picnic"],
		language: "de",
		photo: "julia.jpg",
	},
];

const GROUPS = [
	{
		key: "berg",
		owner: "lena",
		name: "Bergfreunde Zentralschweiz",
		description:
			"Wanderungen, Skitouren und Schneeschuh-Touren rund um Luzern. Alle Levels willkommen, wir warten aufeinander.",
		isPublic: true,
		icon: "hiking",
		categories: ["outdoor", "sports-and-fitness"],
		members: ["sara", "tim", "chiara", "nina", "marco", "julia"],
		photo: "group-berg.jpg",
	},
	{
		key: "spiele",
		owner: "noah",
		name: "Spieleabend Luzern",
		description:
			"Jeden zweiten Mittwoch Brettspiele, Jassen und Pizza. Neue Spiele gerne mitbringen.",
		isPublic: true,
		icon: "sport-trophy",
		categories: ["games-and-fun"],
		members: ["ben", "elena", "luca", "david"],
		photo: "group-spiele.jpg",
	},
	{
		key: "lauf",
		owner: "anna",
		name: "Lauftreff Seebecken",
		description:
			"Wir laufen dienstags und samstags dem See entlang. 5 bis 10 km, gemütliches Tempo.",
		isPublic: true,
		icon: "sport-stopwatch",
		categories: ["sports-and-fitness", "outdoor"],
		members: ["jonas", "luca", "mia", "david"],
		photo: "group-lauf.jpg",
	},
	{
		key: "kochen",
		owner: "marco",
		name: "Kochclub Neustadt",
		description:
			"Einmal im Monat kochen wir zusammen ein Menü aus einem anderen Land.",
		isPublic: false,
		icon: "barbecue",
		categories: ["food-and-drink", "classes-and-workshops"],
		members: ["david", "mia", "julia"],
		photo: "group-kochen.jpg",
	},
	{
		key: "salsa",
		owner: "elena",
		name: "Salsa & Bachata Crew",
		description:
			"Social Dancing, Workshops und Partys. Keine Vorkenntnisse nötig.",
		isPublic: true,
		icon: "dance-ballet",
		categories: ["nightlife-and-parties", "classes-and-workshops"],
		members: ["ben", "sara", "chiara"],
		photo: "group-salsa.jpg",
	},
];

// day: days from today; start/end: Zurich time ("HH:MM"); end on the next day
// when earlier than start. mood: [energy, social, adventure] 1–3.
// joined: accepted participants; pending: join requests
const PLACES = {
	kapellbruecke: [47.0517, 8.3075],
	inseli: [47.0489, 8.3109],
	ufschoetti: [47.0466, 8.3196],
	pilatus: [46.9792, 8.2553],
	krienseregg: [47.0213, 8.2636],
	sonnenberg: [47.0435, 8.2847],
	rigi: [47.0567, 8.4852],
	engelberg: [46.8196, 8.4078],
	neustadt: [47.0475, 8.3029],
	kkl: [47.0503, 8.3117],
	bourbaki: [47.0538, 8.3101],
	tribschen: [47.0429, 8.3218],
	emmen: [47.0787, 8.3047],
	meggenhorn: [47.0393, 8.372],
	weihnachtsmarkt: [47.0509, 8.3088],
	musegg: [47.0548, 8.3069],
	horw: [47.0167, 8.311],
	bierhalle: [47.0471, 8.3062],
};

const ACTIVITIES = [
	// Past (shows the finished tag and the history in the calendar)
	{
		owner: "anna",
		group: "lauf",
		name: "Lauftreff am Seebecken",
		description:
			"Unsere Dienstagsrunde: 7 km dem Quai entlang bis Tribschen und zurück. Stirnlampe nicht vergessen!",
		day: -6,
		start: "18:30",
		end: "19:30",
		place: "kapellbruecke",
		mood: [3, 2, 1],
		categories: ["sports-and-fitness"],
		icon: "sport-stopwatch",
		joined: ["jonas", "luca", "mia"],
	},
	{
		owner: "marco",
		name: "Raclette-Abend",
		description:
			"Ich habe ein Raclette-Öfeli für 8 Personen. Bringt Gemüse oder Wein mit, Käse und Kartoffeln habe ich.",
		day: -4,
		start: "19:00",
		end: "23:00",
		place: "neustadt",
		mood: [1, 3, 1],
		categories: ["food-and-drink"],
		icon: "picnic",
		photo: "raclette.jpg",
		joined: ["david", "julia", "nina", "sara"],
		chat: [
			["marco", "Danke allen für den schönen Abend!", 60],
			["julia", "Fotos kommen morgen", 58],
		],
	},
	{
		owner: "lena",
		group: "berg",
		name: "Schneeschuh-Tour Krienseregg",
		description:
			"Gemütliche Schneeschuhwanderung mit Einkehr. Schneeschuhe können bei Bergsport Luzern gemietet werden.",
		day: -2,
		start: "09:30",
		end: "15:00",
		place: "krienseregg",
		mood: [2, 2, 2],
		categories: ["outdoor"],
		icon: "nature-fir-trees",
		photo: "schneeschuh.jpg",
		joined: ["sara", "tim", "nina"],
	},

	// Today
	{
		owner: "jonas",
		name: "Feierabend-Bouldern",
		description:
			"Wir treffen uns im Boulderzentrum. Anfänger:innen sind willkommen, ich zeige gerne die Basics.",
		day: 0,
		start: "18:30",
		end: "21:00",
		place: "emmen",
		mood: [3, 3, 2],
		categories: ["sports-and-fitness"],
		icon: "climbing",
		photo: "bouldern.jpg",
		max: 6,
		joined: ["ben", "luca"],
	},
	{
		owner: "elena",
		group: "salsa",
		name: "Salsa Social im Bourbaki",
		description:
			"Offener Tanzabend, um 20:00 gibt es eine kurze Einführung für Neue. Eintritt 10 Franken.",
		day: 0,
		start: "20:00",
		end: "23:30",
		place: "bourbaki",
		mood: [3, 3, 2],
		categories: ["nightlife-and-parties", "live-events"],
		icon: "dance-ballet",
		joined: ["ben", "chiara", "sara"],
	},

	// This week
	{
		owner: "mia",
		name: "Sunrise Yoga am See",
		description:
			"Sanfter Vinyasa-Flow beim Sonnenaufgang im Inseli. Matten und warmen Tee bringe ich mit. Warm anziehen!",
		day: 1,
		start: "07:15",
		end: "08:15",
		place: "inseli",
		mood: [2, 2, 1],
		categories: ["relaxation", "sports-and-fitness"],
		icon: "yoga",
		photo: "yoga.jpg",
		max: 10,
		joined: ["anna", "julia"],
	},
	{
		owner: "noah",
		group: "spiele",
		name: "Spieleabend: Neue Spiele testen",
		description:
			"Ich habe vier neue Spiele aus dem Spielladen. Pizza bestellen wir zusammen.",
		day: 2,
		start: "19:00",
		end: "23:00",
		place: "neustadt",
		mood: [1, 3, 1],
		categories: ["games-and-fun"],
		icon: "sport-trophy",
		photo: "spieleabend.jpg",
		max: 8,
		joined: ["ben", "elena", "david"],
		chat: [
			["noah", "Wer bringt Getränke mit?", 5],
			["ben", "Ich nehme Eistee und Bier mit", 4],
			["elena", "Ich bringe Chips!", 2],
		],
	},
	{
		owner: "david",
		name: "Cooking Night: Nigerian Jollof",
		description:
			"I'll teach you my grandma's jollof rice recipe. We cook together and eat together. Ingredients included, 15 CHF each.",
		day: 2,
		start: "18:30",
		end: "22:00",
		place: "tribschen",
		mood: [2, 3, 2],
		categories: ["food-and-drink", "classes-and-workshops"],
		icon: "barbecue",
		photo: "jollof.jpg",
		max: 6,
		approval: true,
		joined: ["mia", "marco"],
		pending: ["sara"],
	},
	{
		owner: "julia",
		name: "Fotowalk durch die Altstadt",
		description:
			"Wir fotografieren die Weihnachtsbeleuchtung in der Altstadt. Handy reicht völlig, ich gebe ein paar Tipps.",
		day: 3,
		start: "17:00",
		end: "19:00",
		place: "kapellbruecke",
		mood: [1, 2, 2],
		categories: ["creative", "culture"],
		icon: "nature-butterfly",
		photo: "fotowalk.jpg",
		joined: ["sara", "elena"],
	},

	// Friday (presentation day) and weekend
	{
		owner: "chiara",
		name: "Glühwein am Wienachtsmärt",
		description:
			"Nach der Arbeit auf einen Glühwein am Weihnachtsmarkt auf dem Franziskanerplatz. Wir treffen uns beim grossen Baum.",
		day: 4,
		start: "18:00",
		end: "21:00",
		place: "weihnachtsmarkt",
		mood: [1, 3, 1],
		categories: ["food-and-drink", "live-events"],
		icon: "ski-snowman",
		photo: "gluehwein.jpg",
		joined: ["tim", "lena", "ben", "nina", "marco"],
		chat: [["chiara", "Ich reserviere einen Stehtisch!", 3]],
	},
	{
		owner: "ben",
		name: "Konzert im Schüür",
		description:
			"Lokale Indie-Band, Tickets an der Abendkasse 25 Franken. Wer kommt mit?",
		day: 4,
		start: "20:30",
		end: "23:59",
		place: "ufschoetti",
		mood: [2, 3, 2],
		categories: ["live-events", "nightlife-and-parties"],
		icon: "dance-disco-ball",
		photo: "konzert.jpg",
		joined: ["elena"],
	},
	{
		owner: "tim",
		group: "berg",
		name: "Erster Skitag in Engelberg",
		description:
			"Saisonstart am Titlis! Wir nehmen den Zug um 7:40 ab Luzern. Alle Levels, wir teilen uns in Gruppen auf.",
		day: 5,
		start: "07:40",
		end: "17:30",
		place: "engelberg",
		mood: [3, 3, 3],
		categories: ["outdoor", "sports-and-fitness"],
		icon: "ski-gondola",
		photo: "skitag.jpg",
		max: 10,
		joined: ["chiara", "lena", "sara"],
		chat: [
			["tim", "Neuschnee ist angesagt!", 20],
			["chiara", "Endlich!", 19],
			["sara", "Can someone lend me ski goggles?", 6],
		],
	},
	{
		owner: "anna",
		group: "lauf",
		name: "Samstagslauf zum Meggenhorn",
		description: "12 km mit Kaffee am Ende. Tempo ca. 6:00/km.",
		day: 5,
		start: "09:00",
		end: "10:30",
		place: "meggenhorn",
		mood: [3, 2, 1],
		categories: ["sports-and-fitness"],
		icon: "sport-medal",
		joined: ["jonas", "david"],
	},
	{
		owner: "nina",
		name: "Waldspaziergang & Tee",
		description:
			"Ruhiger Spaziergang über den Sonnenberg mit Thermoskanne und Lebkuchen.",
		day: 6,
		start: "14:00",
		end: "16:30",
		place: "sonnenberg",
		mood: [1, 2, 1],
		categories: ["outdoor", "relaxation"],
		icon: "nature-mushroom",
		joined: ["mia"],
	},
	{
		owner: "lena",
		group: "berg",
		membersOnly: true,
		name: "Fondue in der SAC-Hütte",
		description:
			"Aufstieg mit Schneeschuhen, Fondue in der Hütte, Abfahrt mit Schlitten. Nur für Gruppenmitglieder.",
		day: 6,
		start: "10:00",
		end: "18:00",
		place: "pilatus",
		mood: [2, 3, 3],
		categories: ["outdoor", "food-and-drink"],
		icon: "ski-snowman",
		photo: "fondue.jpg",
		max: 12,
		joined: ["marco", "nina", "chiara"],
	},

	// Next week
	{
		owner: "luca",
		name: "Hallenfussball 5 gegen 5",
		description:
			"Wir haben die Halle in Horw gebucht. Uns fehlen noch ein paar Spieler:innen.",
		day: 8,
		start: "19:30",
		end: "21:00",
		place: "horw",
		mood: [3, 3, 1],
		categories: ["sports-and-fitness", "games-and-fun"],
		icon: "football",
		max: 10,
		joined: ["jonas", "tim", "david"],
	},
	{
		owner: "sara",
		name: "Museum Night: Rosengart",
		description:
			"Let's visit the Rosengart collection (Picasso & Klee) and grab a drink afterwards. English & German welcome.",
		day: 9,
		start: "17:30",
		end: "20:30",
		place: "kkl",
		mood: [1, 2, 1],
		categories: ["culture"],
		icon: "travel",
		joined: ["julia"],
	},
	{
		owner: "marco",
		group: "kochen",
		membersOnly: true,
		name: "Kochclub: Risotto-Abend",
		description:
			"Diesmal Tessin: Risotto mit Steinpilzen, Brasato und Zabaione.",
		day: 10,
		start: "18:30",
		end: "22:30",
		place: "neustadt",
		mood: [2, 3, 1],
		categories: ["food-and-drink"],
		icon: "picnic",
		joined: ["david", "mia", "julia"],
	},
	{
		owner: "mia",
		name: "Saunaabend im Seebad",
		description: "Sauna und kurzes Eisbaden im See. Für Mutige!",
		day: 11,
		start: "19:00",
		end: "21:30",
		place: "inseli",
		mood: [2, 2, 3],
		categories: ["relaxation"],
		icon: "wellness",
		photo: "sauna.jpg",
		max: 8,
		approval: true,
		joined: ["anna", "nina"],
		pending: ["tim"],
	},
	{
		owner: "chiara",
		name: "Schlitteln auf der Rigi",
		description:
			"Mit dem Zug auf die Rigi und dann runter mit dem Schlitten. Schlitten können oben gemietet werden.",
		day: 13,
		start: "10:00",
		end: "16:00",
		place: "rigi",
		mood: [3, 3, 3],
		categories: ["outdoor", "games-and-fun"],
		icon: "ski-snowman",
		photo: "schlitteln.jpg",
		joined: ["tim", "lena", "ben"],
	},
];

// For your own (non-demo) accounts: one activity of your own, with a
// pending request, so the notifications have something to show
const OWN_ACTIVITY = {
	name: "Pizza & Film",
	description:
		"Gemütlicher Filmabend bei mir. Ich mache Pizza, ihr bringt Snacks mit.",
	day: 3,
	start: "19:30",
	end: "23:00",
	place: "bierhalle",
	mood: [1, 3, 1],
	categories: ["games-and-fun", "food-and-drink"],
	icon: "picnic",
	max: 6,
	approval: true,
	joined: ["noah", "elena"],
	pending: ["ben"],
};

const FRIENDSHIPS = [
	["lena", "sara"],
	["lena", "tim"],
	["lena", "chiara"],
	["lena", "nina"],
	["jonas", "luca"],
	["jonas", "anna"],
	["mia", "anna"],
	["mia", "nina"],
	["noah", "ben"],
	["noah", "elena"],
	["sara", "julia"],
	["sara", "david"],
	["luca", "tim"],
	["elena", "ben"],
	["david", "marco"],
	["marco", "julia"],
	["chiara", "tim"],
];

const DIRECT_CHATS = [
	[
		"sara",
		"lena",
		[
			["sara", "Hey! Thanks for organising Sunday, it was amazing", 30],
			["lena", "Gerne! Kommst du am Samstag mit nach Engelberg?", 29],
			["sara", "Yes, already signed up", 28],
		],
	],
	[
		"noah",
		"ben",
		[
			["ben", "Spielst du am Mittwoch Catan mit?", 10],
			["noah", "Klar, ich bringe die Erweiterung mit", 9],
		],
	],
];

// ---------------------------------------------------------------------------
// Reset

const listAllUsers = async () => {
	const users = [];
	for (let page = 1; ; page++) {
		const { data, error } = await db.auth.admin.listUsers({
			page,
			perPage: 1000,
		});
		if (error) throw error;
		users.push(...data.users);
		if (data.users.length < 1000) return users;
	}
};

const isDemo = (user) =>
	user.email?.startsWith(DEMO_PREFIX) && user.email.endsWith(DEMO_DOMAIN);

const reset = async () => {
	const demo = (await listAllUsers()).filter(isDemo);
	if (!demo.length) return console.log("No demo users to delete.");
	const ids = demo.map((u) => u.id);
	// Their photos: the rows go with the users (cascade), the files stay in R2
	const rows = [
		...(await must(
			db.from("profiles").select("photo_path, thumb_path").in("id", ids),
			"profiles",
		)),
		...(await must(
			db.from("groups").select("photo_path, thumb_path").in("owner_id", ids),
			"groups",
		)),
		...(await must(
			db.from("activities").select("photo_path, thumb_path").in("user_id", ids),
			"activities",
		)),
	];
	await removePhotos(rows.flatMap((r) => [r.photo_path, r.thumb_path]));
	for (const user of demo) {
		const { error } = await db.auth.admin.deleteUser(user.id);
		if (error) throw new Error(`Delete ${user.email}: ${error.message}`);
	}
	console.log(`Deleted ${demo.length} demo users and their content.`);
};

// ---------------------------------------------------------------------------
// Seed

const seed = async () => {
	const categories = await must(
		db.from("categories").select("id, slug"),
		"categories",
	);
	const categoryId = Object.fromEntries(categories.map((c) => [c.slug, c.id]));
	const categoryIds = (slugs) => {
		const ids = slugs.map((s) => categoryId[s]).filter(Boolean);
		if (!ids.length)
			throw new Error(`No category found for ${slugs.join(", ")}`);
		return ids;
	};

	const existing = await listAllUsers();
	if (existing.some(isDemo)) {
		throw new Error(
			"Demo users exist already. Run with --reset to replace them.",
		);
	}
	// Your accounts, oldest first: they get the social links below
	const own = existing
		.filter((u) => !isDemo(u))
		.sort((a, b) => a.created_at.localeCompare(b.created_at));
	console.log(`Your accounts: ${own.length}`);

	// Users. The trigger handle_new_user makes the profile row
	const id = {};
	for (const user of USERS) {
		const data = await must(
			db.auth.admin.createUser({
				email: `${DEMO_PREFIX}${user.key}${DEMO_DOMAIN}`,
				password: DEMO_PASSWORD,
				email_confirm: true,
			}),
			`Create ${user.key}`,
		);
		id[user.key] = data.user.id;
		const photo = await uploadPhoto(user.photo, `profiles/${data.user.id}`);
		await must(
			db
				.from("profiles")
				.update({
					username: user.username,
					bio: user.bio,
					location: user.location,
					birth_date: user.birth,
					likes: user.likes,
					like_icons: user.icons,
					language: user.language,
					...photo,
				})
				.eq("id", data.user.id),
			`Profile ${user.key}`,
		);
	}
	console.log(`Created ${USERS.length} demo users.`);

	// Friendships between demo users
	await must(
		db.from("friendships").insert(
			FRIENDSHIPS.map(([a, b], i) => ({
				requester_id: id[a],
				addressee_id: id[b],
				status: "accepted",
				created_at: iso(hoursAgo(400 - i * 10)),
				answered_at: iso(hoursAgo(390 - i * 10)),
			})),
		),
		"friendships",
	);

	// Groups and members
	const groupId = {};
	for (const group of GROUPS) {
		const row = await must(
			db
				.from("groups")
				.insert({
					slug: toSlug(group.name, "group"),
					name: group.name,
					description: group.description,
					is_public: group.isPublic,
					icon: group.icon,
					owner_id: id[group.owner],
					created_at: iso(hoursAgo(24 * 30)),
				})
				.select("id")
				.single(),
			`Group ${group.key}`,
		);
		groupId[group.key] = row.id;
		const photo = await uploadPhoto(group.photo, `groups/${row.id}`);
		if (photo)
			await must(
				db
					.from("groups")
					.update({ ...photo, icon: null })
					.eq("id", row.id),
				"group photo",
			);
		await must(
			db.rpc("set_group_categories", {
				p_group_id: row.id,
				p_category_ids: categoryIds(group.categories),
			}),
			"group categories",
		);
		await must(
			db.from("group_members").insert(
				[group.owner, ...group.members].map((m) => ({
					group_id: row.id,
					user_id: id[m],
				})),
			),
			"group members",
		);
	}
	await must(
		db.from("group_messages").insert([
			{
				group_id: groupId.berg,
				user_id: id.lena,
				body: "Hallo zusammen! Die Wintersaison ist eröffnet",
				created_at: iso(hoursAgo(72)),
			},
			{
				group_id: groupId.berg,
				user_id: id.tim,
				body: "Skitag am Samstag ist online, meldet euch an!",
				created_at: iso(hoursAgo(20)),
			},
			{
				group_id: groupId.berg,
				user_id: id.chiara,
				body: "Bin dabei!",
				created_at: iso(hoursAgo(19)),
			},
			{
				group_id: groupId.spiele,
				user_id: id.noah,
				body: "Nächster Spieleabend steht, diesmal mit neuen Spielen",
				created_at: iso(hoursAgo(30)),
			},
			{
				group_id: groupId.lauf,
				user_id: id.anna,
				body: "Samstag laufen wir zum Meggenhorn, Kaffee danach!",
				created_at: iso(hoursAgo(26)),
			},
		]),
		"group messages",
	);
	console.log(`Created ${GROUPS.length} groups.`);

	// Activities. create_activity only takes future starts, and participants
	// can't join started ones, so every activity is made in the future first
	// and past ones are moved back afterwards
	const createActivity = async (a, ownerId) => {
		const startsAt = at(a.day, a.start);
		let endsAt = a.end ? at(a.day, a.end) : null;
		if (endsAt && endsAt <= startsAt)
			endsAt = new Date(endsAt.getTime() + 86400_000);
		const past = startsAt <= new Date(Date.now() + 5 * 60_000);
		const shift = past ? Date.now() + 7 * 86400_000 - startsAt.getTime() : 0;
		const [lat, lng] = PLACES[a.place];
		const row = await must(
			db.rpc("create_activity", {
				p_user_id: ownerId,
				p_slug: toSlug(a.name, "activity"),
				p_name: a.name,
				p_description: a.description,
				p_mood_energy: a.mood[0],
				p_mood_social: a.mood[1],
				p_mood_adventure: a.mood[2],
				p_requires_approval: !!a.approval,
				p_starts_at: iso(new Date(startsAt.getTime() + shift)),
				p_ends_at: endsAt ? iso(new Date(endsAt.getTime() + shift)) : null,
				p_max_participants: a.max ?? null,
				p_category_ids: categoryIds(a.categories),
				p_lat: lat,
				p_lng: lng,
				p_group_id: a.group ? groupId[a.group] : null,
				p_members_only: !!a.membersOnly,
			}),
			`Activity ${a.name}`,
		);
		const photo = await uploadPhoto(a.photo, `activities/${row.id}`);
		await must(
			db
				.from("activities")
				.update({
					icon: photo ? null : a.icon,
					...photo,
					created_at: iso(hoursAgo(24 * 7 + Math.max(0, -a.day) * 24)),
				})
				.eq("id", row.id),
			"activity icon",
		);
		const participants = [
			...(a.joined ?? []).map((k, i) => ({
				user_id: id[k] ?? k,
				status: "accepted",
				created_at: iso(hoursAgo(48 - i)),
				answered_at: a.approval ? iso(hoursAgo(40 - i)) : null,
			})),
			...(a.pending ?? []).map((k) => ({
				user_id: id[k] ?? k,
				status: "pending",
				request_message: "Hallo! Darf ich mitkommen?",
				created_at: iso(hoursAgo(1)),
			})),
		];
		if (participants.length) {
			await must(
				db
					.from("activity_participants")
					.insert(participants.map((p) => ({ ...p, activity_id: row.id }))),
				"participants",
			);
		}
		if (a.chat) {
			await must(
				db.from("chat_messages").insert(
					a.chat.map(([who, body, h]) => ({
						activity_id: row.id,
						user_id: id[who] ?? who,
						body,
						created_at: iso(hoursAgo(h)),
					})),
				),
				"chat",
			);
		}
		if (past) {
			await must(
				db
					.from("activities")
					.update({
						starts_at: iso(startsAt),
						ends_at: endsAt ? iso(endsAt) : null,
					})
					.eq("id", row.id),
				"move to past",
			);
		}
		return row;
	};

	const activities = [];
	for (const a of ACTIVITIES)
		activities.push({ ...a, row: await createActivity(a, id[a.owner]) });
	console.log(`Created ${ACTIVITIES.length} activities.`);

	// Your accounts
	for (const [index, user] of own.entries()) {
		const me = user.id;
		const pair = (other) =>
			me < other
				? { user_a: me, user_b: other }
				: { user_a: other, user_b: me };

		// Friends, and one open friend request to you
		await must(
			db.from("friendships").insert([
				...["lena", "sara", "jonas", "noah", "mia"].map((k) => ({
					requester_id: id[k],
					addressee_id: me,
					status: "accepted",
					created_at: iso(hoursAgo(300)),
					answered_at: iso(hoursAgo(290)),
				})),
				{
					requester_id: id.chiara,
					addressee_id: me,
					status: "pending",
					created_at: iso(hoursAgo(2)),
				},
			]),
			"your friendships",
		);

		// Member of two groups, an open invite to the private one
		await must(
			db.from("group_members").insert([
				{ group_id: groupId.berg, user_id: me },
				{ group_id: groupId.spiele, user_id: me },
			]),
			"your groups",
		);
		await must(
			db.from("group_invites").insert({
				group_id: groupId.kochen,
				inviter_id: id.marco,
				invitee_id: me,
				status: "pending",
				created_at: iso(hoursAgo(3)),
			}),
			"your invite",
		);

		// Joined upcoming activities (the Friday Glühwein, the ski day, game night)
		const join = activities.filter((a) =>
			[
				"Glühwein am Wienachtsmärt",
				"Erster Skitag in Engelberg",
				"Spieleabend: Neue Spiele testen",
			].includes(a.name),
		);
		await must(
			db.from("activity_participants").insert(
				join.map((a) => ({
					activity_id: a.row.id,
					user_id: me,
					status: "accepted",
					created_at: iso(hoursAgo(24)),
				})),
			),
			"your activities",
		);

		// A chat with Lena
		const chat = await must(
			db
				.from("direct_chats")
				.insert({ ...pair(id.lena), created_at: iso(hoursAgo(50)) })
				.select("id")
				.single(),
			"your chat",
		);
		await must(
			db.from("direct_messages").insert([
				{
					chat_id: chat.id,
					user_id: id.lena,
					body: "Hey! Kommst du am Freitag auch an den Weihnachtsmarkt?",
					created_at: iso(hoursAgo(5)),
				},
				{
					chat_id: chat.id,
					user_id: me,
					body: "Ja, ich bin dabei!",
					created_at: iso(hoursAgo(4)),
				},
				{
					chat_id: chat.id,
					user_id: id.lena,
					body: "Super, bis dann",
					created_at: iso(hoursAgo(1)),
				},
			]),
			"your messages",
		);

		// Your own activity with a join request (first account only)
		if (index === 0) await createActivity(OWN_ACTIVITY, me);
	}

	// Direct chats between demo users
	for (const [a, b, messages] of DIRECT_CHATS) {
		const [userA, userB] = [id[a], id[b]].sort();
		const chat = await must(
			db
				.from("direct_chats")
				.insert({ user_a: userA, user_b: userB, created_at: iso(hoursAgo(40)) })
				.select("id")
				.single(),
			"chat",
		);
		await must(
			db.from("direct_messages").insert(
				messages.map(([who, body, h]) => ({
					chat_id: chat.id,
					user_id: id[who],
					body,
					created_at: iso(hoursAgo(h)),
				})),
			),
			"messages",
		);
	}

	console.log(
		`Done. Demo logins: ${DEMO_PREFIX}<name>${DEMO_DOMAIN} / ${DEMO_PASSWORD}`,
	);
};

// Same as server/utils/slug.ts
function toSlug(name, fallback) {
	const alphabet = "abcdefghijklmnopqrstuvwxyz0123456789";
	const suffix = Array.from(
		crypto.getRandomValues(new Uint8Array(6)),
		(b) => alphabet[b % alphabet.length],
	).join("");
	const base = name
		.toLowerCase()
		.normalize("NFD")
		.replace(/\p{M}/gu, "")
		.replace(/ß/g, "ss")
		.replace(/[^a-z0-9]+/g, "-")
		.slice(0, 53)
		.replace(/^-+|-+$/g, "");
	return `${base || fallback}-${suffix}`;
}

const args = process.argv.slice(2);
try {
	if (args.includes("--reset") || args.includes("--reset-only")) await reset();
	if (!args.includes("--reset-only")) await seed();
} catch (error) {
	console.error(error.message ?? error);
	process.exit(1);
}
