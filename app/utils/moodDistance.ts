// How far an activity's moods are from the mood filter on Discover: the steps
// between the picked level and the activity's, summed over the moods that are
// set (0 = any level, not counted). 0 = exact match
//   moodDistance({ mood_energy: 3, ... }, { mood_energy: 2, ... })  // 1
export const moodDistance = (
	moods: Record<MoodKey, number>,
	filter: MoodFilter,
) =>
	MOODS.reduce((sum, { key }) => {
		const level = filter[key];
		return level ? sum + Math.abs(moods[key] - level) : sum;
	}, 0);

// Up to this distance an activity still shows, as a faded pin
export const MOOD_CLOSE = 1;
