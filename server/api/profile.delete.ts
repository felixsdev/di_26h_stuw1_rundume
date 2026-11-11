// DELETE /api/profile → delete the logged-in user's account
// The profile and the activities go with the login (on delete cascade from
// auth.users), and the activities take their category links along
// (supabase/schema.sql). The page signs out in the browser afterwards
// Response: 204, no body

import { serverSupabaseServiceRole } from "#supabase/server";

export default defineEventHandler(async (event) => {
	const user = await requireUser(event);

	const supabase = serverSupabaseServiceRole(event);
	const { error } = await supabase.auth.admin.deleteUser(user.sub);
	if (error) throw dbError(error);

	return null;
});
