// Blob shape (app/assets/icons/dots/) and color behind an activity icon, always
// the same per icon name (textHash in avatar.ts). Full class names, so
// Tailwind finds them. Used by ProfileLikeIcon (likes); background is the same
// color as a fill, for an activity's icon cover (ActivityCover, UiHero)
const SHAPES = [
	"coral",
	"lavender",
	"lilac",
	"mint",
	"peach-1",
	"peach-2",
	"peach-3",
	"pink-1",
	"pink-2",
	"pink-3",
	"sage",
	"sky-blue",
	"vanilla-1",
	"vanilla-2",
	"vanilla-3",
];
const COLORS = [
	"text-coral",
	"text-lavender",
	"text-lilac",
	"text-mint",
	"text-peach",
	"text-pink",
	"text-sage",
	"text-sky-blue",
	"text-vanilla",
];
const BACKGROUNDS = [
	"bg-coral",
	"bg-lavender",
	"bg-lilac",
	"bg-mint",
	"bg-peach",
	"bg-pink",
	"bg-sage",
	"bg-sky-blue",
	"bg-vanilla",
];

export const iconBlob = (icon: string) => {
	const hash = textHash(icon);
	const color = Math.floor(hash / SHAPES.length) % COLORS.length;
	return {
		shape: SHAPES[hash % SHAPES.length]!,
		// Divided first, so shape and color don't always pair up the same way
		color: COLORS[color]!,
		background: BACKGROUNDS[color]!,
	};
};
