// Profile types shared by the API (server/api) and the pages

import type { Tables } from "#shared/types/database.types";

// What GET and PATCH /api/profile send back
export type Profile = Pick<Tables<"profiles">, "username" | "likes">;
