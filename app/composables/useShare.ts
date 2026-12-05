// Share a page of the app (UiShareButton's popup).
// path: the page to share, e.g. "/users/anna"
// copy: copies the link, copied is true for two seconds.
// native: the phone's share sheet (only where canNative, checked after mount
// so SSR and the first render match). Cancelling it (AbortError) is no error.
// instagram: no web link opens a story, so it copies the link (to paste as a
// link sticker) and on touch screens opens the Instagram story camera.
// facebookUrl: Facebook's share page for the link.
// Docs: https://developer.mozilla.org/en-US/docs/Web/API/Navigator/share
export const useShare = (
	title: MaybeRefOrGetter<string>,
	path: MaybeRefOrGetter<string>,
) => {
	const origin = useRequestURL().origin;
	const url = computed(() => `${origin}${toValue(path)}`);
	// Shown in the link field: without https://
	const displayUrl = computed(() => url.value.replace(/^https?:\/\//, ""));
	const facebookUrl = computed(
		() =>
			`https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(url.value)}`,
	);

	const copied = ref(false);
	const canNative = ref(false);
	onMounted(() => (canNative.value = !!navigator.share));

	let timer: ReturnType<typeof setTimeout> | undefined;
	const copy = async () => {
		try {
			await navigator.clipboard.writeText(url.value);
			copied.value = true;
			clearTimeout(timer);
			timer = setTimeout(() => (copied.value = false), 2000);
			return true;
		} catch (error) {
			console.error(error);
			return false;
		}
	};

	const native = async () => {
		try {
			await navigator.share({ title: toValue(title), url: url.value });
		} catch (error) {
			if ((error as Error).name !== "AbortError") console.error(error);
		}
	};

	const instagram = async () => {
		const ok = await copy();
		if (ok && matchMedia("(pointer: coarse)").matches)
			window.location.href = "instagram://story-camera";
		return ok;
	};

	onBeforeUnmount(() => clearTimeout(timer));

	return {
		url,
		displayUrl,
		facebookUrl,
		copied,
		canNative,
		copy,
		native,
		instagram,
	};
};
