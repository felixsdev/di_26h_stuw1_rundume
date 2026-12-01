<script setup lang="ts">
// Round paper share button in the header (activities, profiles). Native share sheet or copied
// link, see useShare; shows a check while copied. The share icon is nudged
// 1px left: its two circles on the right make it look off-center otherwise
// (optical centering).
// path: the page to share, e.g. "/activities/hike"
const props = defineProps<{ title: string; path: string }>();

const { copied, share: sharePage } = useShare();
const share = () => sharePage(props.title, props.path);
</script>

<template>
	<button
		type="button"
		:aria-label="copied ? 'Link copied' : 'Share'"
		class="inline-flex size-11 hover-grow cursor-pointer items-center justify-center rounded-pill bg-paper text-ink focus-visible:outline-2 focus-visible:outline-ink"
		@click="share"
	>
		<Icon
			:name="copied ? 'nav:check' : 'nav:share'"
			class="size-6"
			:class="!copied && '-translate-x-px'"
		/>
	</button>
</template>
