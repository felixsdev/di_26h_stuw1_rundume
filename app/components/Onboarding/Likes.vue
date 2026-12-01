<script setup lang="ts">
// Onboarding step 3: the likes, picked as chips
// (ProfileLikesPicker). Continue stays disabled until all LIKES_COUNT are
// picked. Saves, then emits next
const props = defineProps<{ profile: Profile }>();
const emit = defineEmits<{ next: [] }>();
const { updateProfile } = useProfileActions();

// Prefilled if already set, e.g. when coming back to this step. Likes saved
// without icons (before icons existed) start unpicked
const hasIcons = props.profile.like_icons.length === props.profile.likes.length;
const likes = ref(hasIcons ? [...props.profile.likes] : []);
const likeIcons = ref(hasIcons ? [...props.profile.like_icons] : []);
const { run, pending, error } = useAction();

// Continue only with all LIKES_COUNT picked
const complete = computed(() => likes.value.length === LIKES_COUNT);

const save = async () => {
	if (!complete.value) return;
	await run(async () => {
		await updateProfile({
			likes: likes.value,
			like_icons: likeIcons.value,
		});
		emit("next");
	});
};
</script>

<template>
	<form class="flex flex-1 flex-col gap-4" @submit.prevent="save">
		<NavSteps
			:step="3"
			:total="ONBOARDING_STEPS"
			back="/onboarding?step=profile"
		/>
		<h1 class="type-title">What do you enjoy?</h1>
		<p class="text-base text-muted">
			Pick {{ LIKES_COUNT }}, or add your own. They show on your profile.
		</p>
		<ProfileLikesPicker v-model="likes" v-model:icons="likeIcons" />
		<UiActionBar sticky class="mt-auto">
			<UiAlert v-if="error" type="error">{{ error }}</UiAlert>
			<UiButton
				variant="success"
				class="w-full"
				type="submit"
				:disabled="pending || !complete"
			>
				{{
					pending
						? "Saving..."
						: complete
							? "Continue"
							: `${likes.length} of ${LIKES_COUNT} picked`
				}}
			</UiButton>
		</UiActionBar>
	</form>
</template>
