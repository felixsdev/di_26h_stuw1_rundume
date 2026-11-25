<script setup lang="ts">
// Round white share button for the header (profiles and activities). Opens the
// native share sheet where there is one (phones), otherwise copies the link
// and shows a check for two seconds. Cancelling the share sheet (AbortError)
// is no error. The share icon is nudged 1px left: its two circles on the right
// make it look off-center otherwise (optical centering).
// path: the page to share, e.g. "/users/anna"
// Docs: https://developer.mozilla.org/en-US/docs/Web/API/Navigator/share
const props = defineProps<{ title: string; path: string }>();

const origin = useRequestURL().origin;
const copied = ref(false);
const share = async () => {
	const url = `${origin}${props.path}`;
	try {
		if (navigator.share) {
			await navigator.share({ title: props.title, url });
		} else {
			await navigator.clipboard.writeText(url);
			copied.value = true;
			setTimeout(() => (copied.value = false), 2000);
		}
	} catch (error) {
		if ((error as Error).name !== "AbortError") console.error(error);
	}
};
</script>

<template>
	<button
		type="button"
		:aria-label="copied ? 'Link copied' : 'Share'"
		class="group inline-flex size-11 cursor-pointer items-center justify-center rounded-full border border-line bg-white text-ink transition-transform duration-300 ease-out focus-visible:outline-2 focus-visible:outline-ink active:scale-105 motion-reduce:transition-none"
		@click="share"
	>
		<Icon
			:name="copied ? 'lucide:check' : 'lucide:share-2'"
			class="size-6 transition-transform duration-300 ease-out group-hover:scale-110 motion-reduce:transition-none"
			:class="!copied && '-translate-x-px'"
		/>
	</button>
</template>
