// One step of a spring, for motion that runs per animation frame (MoodPill,
// useSpringyScroll). Moves x towards `to` and returns the new position and
// speed. stiffness: how hard it pulls (higher is faster). damping: 1 stops
// without overshoot, below 1 swings past and back (0.5 bouncy).
// dt: seconds since the last frame (keep it ≤ 0.032, a slow frame jumps)
// Usage: [x, speed] = spring(x, speed, 0, 400, 0.7, dt);
export const spring = (
	x: number,
	speed: number,
	to: number,
	stiffness: number,
	damping: number,
	dt: number,
): [number, number] => {
	const friction = 2 * Math.sqrt(stiffness) * damping;
	speed += (-stiffness * (x - to) - friction * speed) * dt;
	return [x + speed * dt, speed];
};
