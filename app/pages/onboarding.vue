<script setup lang="ts">
// Start and end of the signup in one place.
// Logged out: the welcome screen (Get started → /register, or log in). Pages
// that need a login (middleware/auth.ts) and the header's "Log in" pill lead
// here.
// Logged in: the first page after signing in, until the user has saved their
// likes (see needsOnboarding in useProfile.ts). Steps 2–5 of the signup
// (step 1 is /register), one per screen, the step in the URL (?step=), so the
// browser's back button goes back a step: profile (username, photo,
// birthday) → likes → permissions (can be skipped) → done ("Thanks").
// Each step saves when continuing, so an error shows where it belongs.
// Saving the likes ends the onboarding (the middleware lets go)
definePageMeta({ layout: "focus" });

useHead({
	title: "Welcome",
});

const STEPS = ["profile", "likes", "permissions", "done"] as const;
type Step = (typeof STEPS)[number];

const route = useRoute();
const { user } = useAuth();
// Only fetched when logged in (the API answers 401 otherwise)
const { profile, error: loadError } = user.value
	? await useProfile({ lazy: false })
	: { profile: ref<Profile | null>(null), error: ref(null) };
const { updateProfile, saveProfilePhoto } = useProfileActions();

// The step from the URL. A later step only opens once the ones it needs are
// saved (a typed URL, a reload after logging in again): the likes need a
// username, permissions and done the likes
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
		"permissions",
	);

// Location switch (step 4): turning it on makes the browser ask. Allowed,
// Discover's location filter starts at the user's place. A browser
// permission can't be taken back from a page, so once on it stays on (and
// off once blocked): the line below says where to change it
const { permission, locate } = useDeviceLocation();
const { filter } = useActivityFilter();
const locating = ref(false);
const locationError = ref("");
const locationOn = computed({
	get: () => permission.value === "granted" || locating.value,
	set: async (on) => {
		if (!on) return;
		locationError.value = "";
		locating.value = true;
		try {
			filter.value = { ...filter.value, place: await locate() };
		} catch (error) {
			locationError.value = (error as Error).message;
		} finally {
			locating.value = false;
		}
	},
});
const locationNote = computed(() => {
	if (locating.value) return "Asking your browser...";
	if (locationError.value) return locationError.value;
	if (permission.value === "granted")
		return "On. You can turn it off in your browser's settings.";
	if (permission.value === "denied")
		return "Blocked. You can allow it in your browser's settings.";
	if (permission.value === "unsupported")
		return "Your browser can't share its location.";
	return "";
});

// The last step ends here
const finish = () => navigateTo("/", { replace: true });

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
		<!-- Logged out: the welcome screen -->
		<template v-if="!user">
			<!-- Back to where the user came from (Discover without history), top
			     left like on every page -->
			<NavBackButton to="/" class="self-start" />
			<!-- Placeholder illustration: one blob with an activity icon on it -->
			<div
				class="relative mx-auto grid h-80 w-64 place-items-center"
				aria-hidden="true"
			>
				<Icon
					name="dot:peach-1"
					class="absolute inset-0 size-full text-peach"
				/>
				<Icon name="activity:hiking" class="relative size-32 text-ink" />
			</div>
			<h1 class="type-title">Meet new people – by doing things.</h1>
			<p class="text-base text-muted">
				Hiking, cycling, game nights: join events in Lucerne or start your own.
			</p>
			<UiActionBar class="mt-auto">
				<UiButton to="/register" variant="primary" class="w-full">
					Get started
				</UiButton>
				<NuxtLink
					to="/login"
					class="flex min-h-12 items-center justify-center text-base font-bold text-ink hover:underline active:underline"
				>
					I already have an account
				</NuxtLink>
			</UiActionBar>
		</template>

		<UiAlert v-else-if="loadError" type="error">
			{{ apiErrorMessage(loadError) }}
		</UiAlert>

		<!-- Step 2: who you are -->
		<form
			v-else-if="step === 'profile'"
			class="flex flex-1 flex-col gap-4"
			@submit.prevent="saveProfile"
		>
			<NavSteps :step="2" :total="ONBOARDING_STEPS" />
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

		<!-- Step 4: permissions (notifications not built yet). Can be skipped -->
		<template v-else-if="step === 'permissions'">
			<NavSteps
				:step="4"
				:total="ONBOARDING_STEPS"
				back="/onboarding?step=likes"
			/>
			<h1 class="type-title">Almost done!</h1>
			<p class="text-base text-muted">
				Two permissions so the app works better for you. Notifications are
				coming soon.
			</p>
			<ul class="space-y-4">
				<li class="flex items-center gap-4 rounded-card bg-paper p-4">
					<span class="relative size-11 shrink-0" aria-hidden="true">
						<Icon
							name="dot:vanilla-1"
							class="absolute inset-0 size-full text-vanilla"
						/>
						<Icon name="nav:map-pin" class="relative m-2.5 size-6" />
					</span>
					<span class="min-w-0 flex-1">
						<span class="block text-base font-bold">Location</span>
						<span class="block text-sm text-muted">
							Shows events near you. Others never see where you are.
						</span>
						<span
							v-if="locationNote"
							class="mt-1 block text-sm font-bold"
							:class="locationError ? 'text-red-700' : 'text-ink'"
							aria-live="polite"
						>
							{{ locationNote }}
						</span>
					</span>
					<UiSwitch
						v-model="locationOn"
						label="Location"
						:disabled="locating || permission !== 'prompt'"
					/>
				</li>
				<li class="flex items-center gap-4 rounded-card bg-paper p-4">
					<span class="relative size-11 shrink-0" aria-hidden="true">
						<Icon
							name="dot:peach-2"
							class="absolute inset-0 size-full text-peach"
						/>
						<Icon name="nav:bell" class="relative m-2.5 size-6" />
					</span>
					<span class="min-w-0 flex-1">
						<span class="block text-base font-bold">Notifications</span>
						<span class="block text-sm text-muted">
							When someone joins, writes to you or an event starts soon.
						</span>
					</span>
					<UiTag type="faded" class="shrink-0">Coming soon</UiTag>
				</li>
			</ul>
			<UiActionBar class="mt-auto">
				<button
					type="button"
					class="flex min-h-12 w-full cursor-pointer items-center justify-center text-base font-bold text-ink hover:underline active:underline"
					@click="goTo('done')"
				>
					Skip
				</button>
				<UiButton variant="primary" class="w-full" @click="goTo('done')">
					Continue
				</UiButton>
			</UiActionBar>
		</template>

		<!-- Step 5: what's done -->
		<template v-else>
			<NavSteps
				:step="5"
				:total="ONBOARDING_STEPS"
				back="/onboarding?step=permissions"
			/>
			<UiAvatar
				v-if="profile"
				:name="profile.username"
				:photo="profile.photo"
				class="mx-auto size-32 font-display text-[4rem] motion-safe:animate-pop-in"
			/>
			<h1 class="text-center type-title">Thanks, {{ profile?.username }}!</h1>
			<p class="text-center text-base text-muted">
				Your profile is ready. You can start right away.
			</p>
			<ul class="divide-y divide-line rounded-card bg-paper px-4">
				<li
					v-for="item in [
						'Email confirmed',
						'Profile created',
						'Likes added',
						...(permission === 'granted' ? ['Location on'] : []),
					]"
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
				<!-- Not on: the badge and notifications (not built yet), location while
				     not allowed (step 4) -->
				<li
					v-for="item in [
						{
							label: 'Verified badge',
							icon: 'nav:user-check',
							bg: 'bg-sky-blue',
							tag: 'Coming soon',
						},
						...(permission === 'granted'
							? []
							: [
									{
										label: 'Location',
										icon: 'nav:map-pin',
										bg: 'bg-vanilla',
										tag: 'Off',
									},
								]),
						{
							label: 'Notifications',
							icon: 'nav:bell',
							bg: 'bg-peach',
							tag: 'Coming soon',
						},
					]"
					:key="item.label"
					class="flex min-h-14 items-center gap-4 py-2 text-base font-bold"
				>
					<span
						class="grid size-8 shrink-0 place-items-center rounded-pill"
						:class="item.bg"
						aria-hidden="true"
					>
						<Icon :name="item.icon" class="size-5" />
					</span>
					<span class="min-w-0 flex-1">{{ item.label }}</span>
					<UiTag type="faded">{{ item.tag }}</UiTag>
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
