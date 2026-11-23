// Blob shape (app/assets/icons/dots/) and color behind each category icon, per
// category slug. Full class names, so Tailwind finds them.
// Used by CategoryIcon
const blobs: Record<string, { shape: string; color: string }> = {
	"sports-and-fitness": { shape: "mint", color: "text-mint" },
	"nightlife-and-parties": { shape: "sky-blue", color: "text-lavender" },
	creative: { shape: "pink-1", color: "text-lilac" },
	"food-and-drink": { shape: "coral", color: "text-coral" },
	"games-and-fun": { shape: "pink-2", color: "text-pink" },
	relaxation: { shape: "lavender", color: "text-sky-blue" },
	outdoor: { shape: "vanilla-1", color: "text-sage" },
	"live-events": { shape: "peach-2", color: "text-vanilla" },
	culture: { shape: "peach-3", color: "text-peach" },
	"classes-and-workshops": { shape: "vanilla-3", color: "text-coral" },
};

export const categoryBlob = (slug: string) =>
	blobs[slug] ?? { shape: "peach-1", color: "text-peach" };
