// For /api/direct/:username/...: the logged-in user, the person they chat
// with and the pair's direct chat (null until the first message). Anyone
// logged in can message anyone, just not themselves.
// Throws 401, 404 (no such user) or 400 (own username).
// The ids and the photo key never leave the server, photo is its URL
// Usage: const { user, partner, pair, chatId } = await requireDirectPartner(event);

import type { H3Event } from "h3";

export const requireDirectPartner = async (event: H3Event) => {
	const user = await requireUser(event);
	// The router only matches these routes with a username. Decoded, since
	// usernames can contain letters like "é" (like /api/users/:username)
	const username = getRouterParam(event, "username", { decode: true })!;

	// eq, not ilike: links use the stored name, and ilike treats "_" as a wildcard
	const { data: partner, error } = await supabase
		.from("profiles")
		.select("id, username, photo_path")
		.eq("username", username)
		.maybeSingle();

	if (error) throw dbError(error);
	if (!partner) throw createError({ status: 404, message: "User not found" });
	if (partner.id === user.sub) {
		throw createError({ status: 400, message: "You can't message yourself" });
	}

	// A pair is stored once, the smaller id first (check in the Supabase
	// project). Postgres compares uuids like their lowercase text
	const pair =
		user.sub < partner.id
			? { user_a: user.sub, user_b: partner.id }
			: { user_a: partner.id, user_b: user.sub };

	const { data: chat, error: chatError } = await supabase
		.from("direct_chats")
		.select("id")
		.match(pair)
		.maybeSingle();

	if (chatError) throw dbError(chatError);

	return {
		user,
		partner: {
			id: partner.id,
			username: partner.username,
			photo: photoUrl(partner.photo_path),
		},
		pair,
		chatId: chat?.id ?? null,
	};
};
