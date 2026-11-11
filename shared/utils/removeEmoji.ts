// Strips emoji from text: "Run 🏃‍♂️ 🇨🇭!" → "Run !"
// The spaces around a removed emoji collapse into one
// Shared so every form field and the API filter the same way
// (the API runs it again because requests can skip the frontend)

const EMOJI = new RegExp(
	[
		"\\p{Extended_Pictographic}", // the emoji themselves (also © ® ™)
		"[\\u{1F3FB}-\\u{1F3FF}]", // skin tones
		"[\\u{1F1E6}-\\u{1F1FF}]", // the letter pairs that form flags
		"[\\u{E0020}-\\u{E007F}]", // tags used in some flags (e.g. Scotland)
		"[\\u200D\\uFE0F\\u20E3]", // joiners, emoji style, keycap
	].join("|"),
	"gu",
);

export const removeEmoji = (text: string) =>
	text.replace(EMOJI, "").replace(/ {2,}/g, " ");
