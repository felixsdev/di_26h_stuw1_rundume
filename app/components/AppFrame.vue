<script setup lang="ts">
// Wider than a phone (phone: variant, main.css): the app inside an iPhone on
// cream. In the layouts, so also on the error page. Drawn over the page,
// which still scrolls the window underneath:
// - the frame: an ink bezel with rounded corners and side buttons; its huge
//   cream shadow hides the page above and below the screen
// - a cover over everything but the screen (clip-path with a hole), so a
//   click on the cream never reaches the hidden page
// - the status bar above the app's top: the device's time on the left, the
//   Dynamic Island in the middle, signal and a full battery on the right, all
//   centered top to bottom (the island in the row, not absolute), and the
//   home indicator over its bottom edge
// - top left on the cream, from 864 px: the logo (AppLogo, links home) and
//   a paper card with a note that the site is made for phones and a link
//   row to the landing page (rundume.ch), as wide as the room left of the
//   phone allows (18rem at most, 2rem from the phone)
// All decoration, hidden from screen readers except the logo, note and link.
// z-50: above the app's bars and the splash (z-40)
const cover = `polygon(evenodd, 0 0, 100% 0, 100% 100%, 0 100%, 0 0,
	var(--app-inset) var(--app-top),
	calc(100% - var(--app-inset)) var(--app-top),
	calc(100% - var(--app-inset)) calc(100% - var(--app-bottom)),
	var(--app-inset) calc(100% - var(--app-bottom)),
	var(--app-inset) var(--app-top))`;

// The device's time, always 24 h (14:05, 9:41). Only in
// the browser (empty on the server), updated at the start of every minute
const time = ref("");
let timer: ReturnType<typeof setTimeout> | undefined;
const tick = () => {
	const now = new Date();
	time.value = `${now.getHours()}:${String(now.getMinutes()).padStart(2, "0")}`;
	timer = setTimeout(tick, 60_000 - (now.getTime() % 60_000));
};
onMounted(tick);
onBeforeUnmount(() => clearTimeout(timer));
</script>

<template>
	<div class="hidden phone:contents">
		<div
			class="fixed inset-0 z-50"
			:style="{ clipPath: cover }"
			aria-hidden="true"
		/>
		<div
			class="pointer-events-none fixed inset-x-[calc(var(--app-inset)-var(--phone-bezel))] top-[calc(var(--phone-top)-var(--phone-bezel))] bottom-[calc(var(--phone-top)-var(--phone-bezel))] z-50 rounded-[3.5rem] border-(length:--phone-bezel) border-ink shadow-[0_4px_12px_rgb(0_0_0/0.12),0_0_0_100vmax_var(--color-cream)]"
			aria-hidden="true"
		>
			<!-- Side buttons: action and volume on the left, power on the right -->
			<span
				class="absolute top-28 -left-[calc(var(--phone-bezel)+3px)] h-8 w-1 rounded-pill bg-ink"
			/>
			<span
				class="absolute top-44 -left-[calc(var(--phone-bezel)+3px)] h-16 w-1 rounded-pill bg-ink"
			/>
			<span
				class="absolute top-64 -left-[calc(var(--phone-bezel)+3px)] h-16 w-1 rounded-pill bg-ink"
			/>
			<span
				class="absolute top-48 -right-[calc(var(--phone-bezel)+3px)] h-24 w-1 rounded-pill bg-ink"
			/>
		</div>
		<div
			class="pointer-events-none fixed inset-x-(--app-inset) top-(--phone-top) z-40 flex h-(--phone-status) items-center justify-between bg-(--page-bg) px-9 text-ink"
			aria-hidden="true"
		>
			<span class="w-12 text-base font-bold">{{ time }}</span>
			<span class="h-8 w-28 rounded-pill bg-ink" />
			<span class="flex w-12 items-center justify-end gap-1.5">
				<svg viewBox="0 0 17 11" class="h-2.75 fill-current">
					<rect x="0" y="7" width="3" height="4" rx="1" />
					<rect x="4.5" y="5" width="3" height="6" rx="1" />
					<rect x="9" y="2.5" width="3" height="8.5" rx="1" />
					<rect x="13.5" y="0" width="3" height="11" rx="1" />
				</svg>
				<svg viewBox="0 0 26 12" class="h-3">
					<rect
						x="0.5"
						y="0.5"
						width="22"
						height="11"
						rx="3.5"
						class="fill-none stroke-muted"
					/>
					<rect x="2" y="2" width="19" height="8" rx="2" class="fill-current" />
					<rect
						x="24"
						y="4"
						width="1.5"
						height="4"
						rx="0.75"
						class="fill-muted"
					/>
				</svg>
			</span>
		</div>
		<span
			class="pointer-events-none fixed bottom-[calc(var(--app-bottom)+--spacing(1.5))] left-1/2 z-50 h-1.25 w-32 -translate-x-1/2 rounded-pill bg-ink"
			aria-hidden="true"
		/>
		<div
			class="fixed top-6 left-8 z-50 hidden w-[min(18rem,var(--app-inset)-var(--phone-bezel)-4rem)] space-y-4 min-[54rem]:block"
		>
			<NuxtLink
				to="/"
				class="block w-fit hover-grow rounded-small type-title focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-ink"
			>
				<AppLogo />
			</NuxtLink>
			<div class="divide-y divide-line rounded-card bg-paper px-4">
				<div class="py-4">
					<p class="text-base font-bold">{{ $t("nav.mobileOnly") }}</p>
					<p class="text-sm text-muted">{{ $t("nav.mobileHint") }}</p>
				</div>
				<a
					href="https://rundume.ch"
					class="group flex min-h-12 items-center justify-between gap-4 py-3 text-base font-bold text-ink focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink"
				>
					{{ $t("nav.aboutRundume") }}
					<Icon
						name="nav:chevron-right"
						class="size-5 shrink-0 text-muted transition-transform duration-300 group-hover:translate-x-1 motion-reduce:transition-none"
						aria-hidden="true"
					/>
				</a>
			</div>
		</div>
	</div>
</template>
