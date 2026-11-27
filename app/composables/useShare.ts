// Shares a page of the app: the native share sheet where there is one
// (phones), otherwise copies the link and sets copied for two seconds.
// Cancelling the share sheet (AbortError) is no error.
// path: the page to share, e.g. "/users/anna"
// Docs: https://developer.mozilla.org/en-US/docs/Web/API/Navigator/share
export const useShare = () => {
	const origin = useRequestURL().origin;
	const copied = ref(false);

	const share = async (title: string, path: string) => {
		const url = `${origin}${path}`;
		try {
			if (navigator.share) {
				await navigator.share({ title, url });
			} else {
				await navigator.clipboard.writeText(url);
				copied.value = true;
				setTimeout(() => (copied.value = false), 2000);
			}
		} catch (error) {
			if ((error as Error).name !== "AbortError") console.error(error);
		}
	};

	return { copied, share };
};
