<script setup lang="ts">
// Share button: a soft button in the fixed action bar of activities and
// profiles (icon: round, icon only). Opens a
// popup: the link with a Copy button, then Instagram story, Facebook and,
// where the phone has a share sheet, More apps (see useShare). The share
// icon is nudged 1px left: its two circles on the right make it look
// off-center otherwise (optical centering).
// kind: what is shared, for the popup's title
// path: the page to share, e.g. "/activities/hike"
const props = defineProps<{
	title: string;
	path: string;
	kind: "activity" | "profile" | "group";
	icon?: boolean;
}>();
// Two roots (button and popup): classes like flex-1 go to the button
defineOptions({ inheritAttrs: false });

const open = ref(false);
const instagramHint = ref(false);
const { displayUrl, facebookUrl, copied, canNative, copy, native, instagram } =
	useShare(
		() => props.title,
		() => props.path,
	);

const { t } = useI18n();
const heading = computed(
	() =>
		({
			activity: t("share.activity"),
			profile: t("share.profile"),
			group: t("share.group"),
		})[props.kind],
);

const onInstagram = async () => {
	instagramHint.value = await instagram();
};

// Hint off again for the next time
watch(open, (value) => {
	if (!value) instagramHint.value = false;
});

const tile =
	"flex hover-grow cursor-pointer flex-col items-center gap-2 rounded-small text-sm font-bold text-ink focus-visible:outline-2 focus-visible:outline-ink";
const blob = "grid size-12 place-items-center rounded-small";
</script>

<template>
	<UiButton
		variant="soft"
		:icon="icon"
		:aria-label="icon ? $t('share.share') : undefined"
		aria-haspopup="dialog"
		v-bind="$attrs"
		@click="open = true"
	>
		<Icon name="nav:share" class="size-5 -translate-x-px" aria-hidden="true" />
		<template v-if="!icon">{{ $t("share.share") }}</template>
	</UiButton>

	<UiDialog v-model:open="open" :title="heading">
		<p class="-mt-2 text-base text-muted">
			{{ $t("share.intro") }}
		</p>
		<div class="space-y-4 rounded-card bg-paper p-4">
			<div class="flex items-center gap-2">
				<div class="min-w-0 flex-1 rounded-small bg-cream px-4 py-2">
					<span class="block type-label">{{ $t("share.yourLink") }}</span>
					<span class="block truncate text-base font-bold">{{
						displayUrl
					}}</span>
				</div>
				<UiButton variant="primary" @click="copy">
					{{ copied ? $t("share.copied") : $t("share.copy") }}
				</UiButton>
			</div>
			<div
				class="grid gap-2"
				:class="canNative ? 'grid-cols-3' : 'grid-cols-2'"
			>
				<button type="button" :class="tile" @click="onInstagram">
					<span :class="[blob, 'bg-peach']">
						<Icon name="nav:instagram" class="size-6" aria-hidden="true" />
					</span>
					{{ $t("share.instaStory") }}
				</button>
				<a
					:href="facebookUrl"
					target="_blank"
					rel="noopener noreferrer"
					:class="tile"
				>
					<span :class="[blob, 'bg-sky-blue']">
						<Icon name="nav:facebook" class="size-6" aria-hidden="true" />
					</span>
					{{ $t("share.facebook") }}
				</a>
				<button v-if="canNative" type="button" :class="tile" @click="native">
					<span :class="[blob, 'bg-mint']">
						<Icon
							name="nav:share"
							class="size-6 -translate-x-px"
							aria-hidden="true"
						/>
					</span>
					{{ $t("share.moreApps") }}
				</button>
			</div>
		</div>
		<p v-if="instagramHint" role="status" class="text-sm text-muted">
			{{ $t("share.instagramHint") }}
		</p>
	</UiDialog>
</template>
