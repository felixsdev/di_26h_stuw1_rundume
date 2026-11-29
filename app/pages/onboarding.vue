<script setup lang="ts">
// First page after signing in, until the user has saved their likes (see
// needsOnboarding in useProfile.ts). Only for logged-in users.
// Steps 2–4 of the signup (step 1 is /register), one per screen, the step in
// the URL (?step=), so the browser's back button goes back a step:
// profile (username, photo, birthday) → likes → done ("Thanks", no bar) →
// permissions. Each step saves when continuing, so an error shows where it
// belongs. Saving the likes ends the onboarding (the middleware lets go)
definePageMeta({ middleware: "auth", layout: "focus" });

useHead({
	title: "Welcome",
});

const STEPS = ["profile", "likes", "done", "permissions"] as const;
type Step = (typeof STEPS)[number];

const route = useRoute();
const { profile, error: loadError } = await useProfile({ lazy: false });
const { updateProfile, saveProfilePhoto } = useProfileActions();
const { signOut } = useAuth();

// The step from the URL. A later step only opens once the ones it needs are
// saved (a typed URL, a reload after logging in again): the likes need a
// username, done and permissions the likes
const step = computed<Step>(() => {
	const wanted = STEPS.find((name) => name === route.query.step) ?? "profile";
	if (!profile.value?.username) return "profile";
	if (wanted !== "likes" && wanted !== "profile" && !profile.value.likes.length)
		return "likes";
	return wanted;
});
const goTo = (next: Step) =>
	navigateTo({ path: "/onboarding", query: { step: next } });

const username = ref(profile.value?.username ?? "");
const birthDate = ref(profile.value?.birth_date ?? "");
// Optional, can be added later on /profile/edit
const photo = ref<PhotoChange>();
// Prefilled if the likes are already set, e.g. when opening the page again
const likes = ref(likesToEdit(profile.value));
const likeIcons = ref(likeIconsToEdit(profile.value));
const errorMessage = ref("");
const loading = ref(false);

// "Only your age (29) shows on your profile", once a valid date is picked
const age = computed(() =>
	/^\d{4}-\d{2}-\d{2}$/.test(birthDate.value)
		? ageFromBirthDate(birthDate.value)
		: null,
);

// Runs a step's save, shows its error, or goes on to the next step
const save = async (action: () => Promise<unknown>, next: Step) => {
	errorMessage.value = "";
	loading.value = true;
	try {
		await action();
		await goTo(next);
	} catch (error) {
		errorMessage.value = apiErrorMessage(error);
	} finally {
		loading.value = false;
	}
};

const saveProfile = () =>
	save(async () => {
		await updateProfile({
			username: username.value,
			birth_date: birthDate.value,
		});
		await saveProfilePhoto(photo.value);
		// Saved now: going back to this step shouldn't upload it again
		photo.value = undefined;
	}, "likes");

const saveLikes = () =>
	save(
		() => updateProfile({ likes: likes.value, like_icons: likeIcons.value }),
		"done",
	);

// The last step and its Skip both end here
const finish = () => navigateTo("/", { replace: true });

// Every other page leads back here until the likes are saved, so logging out
// has to be possible. signOut never throws (useAuth.ts)
const loggingOut = ref(false);
const onLogout = async () => {
	loggingOut.value = true;
	await signOut();
	loggingOut.value = false;
	return navigateTo("/welcome");
};

// A step changed: its error doesn't belong to the next one
watch(step, () => {
	errorMessage.value = "";
	window.scrollTo({ top: 0 });
});
</script>

<template>
	<div class="flex min-h-[calc(100dvh-3rem)] flex-col gap-4">
		<!-- Full screen height (minus the layout's py-6), so the button sits at the
		     bottom of every step -->
		<UiAlert v-if="loadError" type="error">
			{{ apiErrorMessage(loadError) }}
		</UiAlert>

		<!-- Step 2: who you are -->
		<form
			v-else-if="step === 'profile'"
			class="flex flex-1 flex-col gap-4"
			@submit.prevent="saveProfile"
		>
			<NavSteps :step="2" :total="ONBOARDING_STEPS">
				<button
					type="button"
					class="min-h-11 cursor-pointer text-sm font-bold text-ink hover:underline active:underline disabled:cursor-default"
					:disabled="loggingOut"
					@click="onLogout"
				>
					{{ loggingOut ? "Logging out..." : "Log out" }}
				</button>
			</NavSteps>
			<h1 class="type-title">Tell us about you</h1>
			<p class="text-base text-muted">
				A photo, a username and your birthday. That's all, and you can change it
				later.
			</p>
			<UiPhotoInput v-model="photo" :current="profile?.photo" />
			<ProfileUsernameInput v-model="username" />
			<div class="space-y-2">
				<UiInput
					v-model="birthDate"
					label="Birthday · optional"
					type="date"
					min="1900-01-01"
					:max="latestBirthDate()"
				/>
				<p class="text-sm text-muted">
					Only your age{{ age === null ? "" : ` (${age})` }} shows on your
					profile.
				</p>
			</div>
			<UiActionBar class="mt-auto">
				<UiAlert v-if="errorMessage" type="error">{{ errorMessage }}</UiAlert>
				<UiButton
					variant="success"
					class="w-full"
					type="submit"
					:disabled="loading"
				>
					{{ loading ? "Saving..." : "Continue" }}
				</UiButton>
			</UiActionBar>
		</form>

		<!-- Step 3: the likes -->
		<form
			v-else-if="step === 'likes'"
			class="flex flex-1 flex-col gap-4"
			@submit.prevent="saveLikes"
		>
			<NavSteps
				:step="3"
				:total="ONBOARDING_STEPS"
				back="/onboarding?step=profile"
			/>
			<h1 class="type-title">What do you enjoy?</h1>
			<p class="text-base text-muted">
				Three words, each with an icon. They show on your profile, so others see
				what you're into.
			</p>
			<ProfileLikesInputs
				v-model="likes"
				v-model:icons="likeIcons"
				:heading="false"
			/>
			<UiActionBar class="mt-auto">
				<UiAlert v-if="errorMessage" type="error">{{ errorMessage }}</UiAlert>
				<UiButton
					variant="success"
					class="w-full"
					type="submit"
					:disabled="loading"
				>
					{{ loading ? "Saving..." : "Continue" }}
				</UiButton>
			</UiActionBar>
		</form>

		<!-- Between the steps, no bar: what's done -->
		<template v-else-if="step === 'done'">
			<UiAvatar
				v-if="profile"
				:name="profile.username"
				:photo="profile.photo"
				class="mx-auto mt-12 size-32 font-display text-[4rem] motion-safe:animate-pop-in"
			/>
			<h1 class="text-center type-title">Thanks, {{ profile?.username }}!</h1>
			<p class="text-center text-base text-muted">
				Your profile is ready. You can start right away.
			</p>
			<ul class="divide-y divide-line rounded-card bg-paper px-4">
				<li
					v-for="item in ['Email confirmed', 'Profile created', 'Likes added']"
					:key="item"
					class="flex min-h-14 items-center gap-4 py-2 text-base font-bold"
				>
					<span
						class="grid size-8 shrink-0 place-items-center rounded-pill bg-green-100 text-green-700"
						aria-hidden="true"
					>
						<Icon name="nav:check" class="size-5" />
					</span>
					{{ item }}
				</li>
				<li class="flex min-h-14 items-center gap-4 py-2 text-base font-bold">
					<span
						class="size-8 shrink-0 rounded-pill bg-vanilla"
						aria-hidden="true"
					/>
					<span class="flex-1">"Verified" badge</span>
					<UiTag type="faded">Coming soon</UiTag>
				</li>
			</ul>
			<UiActionBar class="mt-auto">
				<UiButton variant="primary" class="w-full" @click="goTo('permissions')">
					Continue
				</UiButton>
			</UiActionBar>
		</template>

		<!-- Step 4: permissions, none built yet -->
		<template v-else>
			<NavSteps
				:step="4"
				:total="ONBOARDING_STEPS"
				back="/onboarding?step=done"
			>
				<button
					type="button"
					class="min-h-11 cursor-pointer text-sm font-bold text-ink hover:underline active:underline"
					@click="finish"
				>
					Skip
				</button>
			</NavSteps>
			<h1 class="type-title">Almost done!</h1>
			<p class="text-base text-muted">
				Two permissions so the app works better for you. Both are coming soon,
				nothing to do here yet.
			</p>
			<ul class="space-y-4">
				<li
					v-for="item in [
						{
							title: 'Location',
							text: 'Shows events near you. Others never see where you are.',
							icon: 'nav:map-pin',
							blob: 'dot:vanilla-1',
							color: 'text-vanilla',
						},
						{
							title: 'Notifications',
							text: 'When someone joins, writes to you or an event starts soon.',
							icon: 'nav:bell',
							blob: 'dot:peach-2',
							color: 'text-peach',
						},
					]"
					:key="item.title"
					class="flex items-center gap-4 rounded-card bg-paper p-4"
				>
					<span class="relative size-11 shrink-0" aria-hidden="true">
						<Icon
							:name="item.blob"
							class="absolute inset-0 size-full"
							:class="item.color"
						/>
						<Icon :name="item.icon" class="relative m-2.5 size-6" />
					</span>
					<span class="min-w-0 flex-1">
						<span class="block text-base font-bold">{{ item.title }}</span>
						<span class="block text-sm text-muted">{{ item.text }}</span>
					</span>
					<UiTag type="faded" class="shrink-0">Coming soon</UiTag>
				</li>
			</ul>
			<UiActionBar class="mt-auto">
				<UiButton variant="primary" class="w-full" @click="finish">
					Let's go
				</UiButton>
			</UiActionBar>
		</template>
	</div>
</template>
