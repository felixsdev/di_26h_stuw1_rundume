// Server messages (API errors) in the language of the request: the "lang"
// cookie, else Accept-Language, else German (i18n/localeDetector.ts). The
// texts are the app's own (i18n/locales/, errors.*)
// Docs: https://i18n.nuxtjs.org/docs/guide/server-side-translations
//
// Usage:
//   const t = await serverT(event);          // in a route, passed to validators
//   throw await apiError(event, 404, "errors.categoryNotFound");
import type { H3Event } from "h3";

export type Translate = (
	key: string,
	params?: Record<string, string | number>,
) => string;

export const serverT = async (event: H3Event): Promise<Translate> => {
	const t = await useTranslation(event);
	return (key, params) => t(key, params ?? {});
};

// An error with the message in the request's language. Only translates when
// it's thrown, so helpers can use it without slowing down the normal path
export const apiError = async (
	event: H3Event,
	status: number,
	key: string,
	params?: Record<string, string | number>,
) => createError({ status, message: (await serverT(event))(key, params) });
