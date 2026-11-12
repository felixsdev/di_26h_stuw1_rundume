// The only file that knows how to connect to Supabase.
// It runs on the server, so the secret key never reaches the browser.
// Docs: https://supabase.com/docs/reference/javascript/initializing

import { createClient } from "@supabase/supabase-js";
import type { Database } from "#shared/types/database.types";

const config = useRuntimeConfig();

export const supabase = createClient<Database>(
	config.public.supabase.url,
	config.supabase.secretKey,
	// Make sure client never stores a login
	{ auth: { persistSession: false, autoRefreshToken: false } },
);
