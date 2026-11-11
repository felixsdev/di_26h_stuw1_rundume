// Allows `max` calls per `windowSeconds` for one key, otherwise throws a 429.
// Counts in Nitro storage, which is in memory by default: the count is per
// server instance and starts over after a restart. To share it between
// instances, mount a shared driver (e.g. Redis) as "rate-limit" under
// nitro.storage in nuxt.config.ts
// Usage: await rateLimit(`create-activity:${user.sub}`, 10, 60 * 60);

type Window = { count: number; resetAt: number };

export const rateLimit = async (
	key: string,
	max: number,
	windowSeconds: number,
) => {
	const storage = useStorage<Window>("rate-limit");
	const now = Date.now();
	const saved = await storage.getItem(key);
	const window =
		saved && saved.resetAt > now
			? saved
			: { count: 0, resetAt: now + windowSeconds * 1000 };

	if (window.count >= max) {
		throw httpError(429, "Too many changes, please try again later");
	}
	await storage.setItem(key, { ...window, count: window.count + 1 });
};
