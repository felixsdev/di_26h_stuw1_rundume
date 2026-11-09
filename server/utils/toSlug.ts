// Turns a name into a URL slug: "Zürich Straße Café!" → "zuerich-strasse-cafe-x7k2q9"

const MAX_LENGTH = 60;
const SUFFIX_LENGTH = 6;
const FALLBACK = "activity";

// Letters that don't split into "letter + accent", so they need a fixed spelling
// (é, à, ñ, č, å … are handled by dropping the accent further down)
const SPECIAL_LETTERS: Record<string, string> = {
	ä: "ae",
	ö: "oe",
	ü: "ue",
	ß: "ss",
	æ: "ae",
	ø: "oe",
	œ: "oe",
	å: "aa",
	ł: "l",
	đ: "d",
	ð: "d",
	þ: "th",
	ı: "i",
	"&": " and ",
};
const SPECIAL_PATTERN = new RegExp(
	`[${Object.keys(SPECIAL_LETTERS).join("")}]`,
	"g",
);

// 6 random base36 characters ≈ 2 billion combinations
const randomSuffix = () => {
	const alphabet = "abcdefghijklmnopqrstuvwxyz0123456789";
	const bytes = crypto.getRandomValues(new Uint8Array(SUFFIX_LENGTH));
	return Array.from(bytes, (byte) => alphabet[byte % alphabet.length]).join("");
};

// Shortens to `max` characters, cutting at the last dash so no word is split
const truncate = (slug: string, max: number) => {
	if (slug.length <= max) return slug;
	const cut = slug.slice(0, max);
	const lastDash = cut.lastIndexOf("-");
	// One very long word has no dash to cut at, so it is cut hard
	return lastDash > 0 ? cut.slice(0, lastDash) : cut;
};

export const toSlug = (name: string) => {
	const base = name
		.normalize("NFC") // "u" + "¨" becomes one "ü", so the map above matches
		.toLowerCase()
		.replace(SPECIAL_PATTERN, (letter) => SPECIAL_LETTERS[letter]!)
		.normalize("NFD") // "é" splits into "e" + accent
		.replace(/\p{M}/gu, "") // drop the accents (all combining marks)
		.replace(/[^a-z0-9]+/g, "-") // everything else (emoji, symbols, spaces) becomes a dash
		.replace(/^-+|-+$/g, "");

	// Room for "-" + suffix inside MAX_LENGTH
	const short = truncate(base, MAX_LENGTH - SUFFIX_LENGTH - 1).replace(
		/-+$/,
		"",
	);

	// Names with no usable letters (e.g. only symbols) still get a valid slug
	return `${short || FALLBACK}-${randomSuffix()}`;
};
