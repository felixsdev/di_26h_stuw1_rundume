<script setup lang="ts">
// Tips for safe meetups. Public (no auth middleware), linked from every
// activity page (ActivitySafetyNote) and from /settings
useHead({
	title: "Safety tips",
});

const SECTIONS = [
	{
		title: "Before you go",
		icon: "nav:user-search",
		tips: [
			"Look at the organizer's profile and the activity details first.",
			"Use the in-app chat to ask questions before you meet.",
			"Tell a friend or family member where you're going and when you'll be back.",
		],
	},
	{
		title: "At the meetup",
		icon: "nav:map-pin",
		tips: [
			"Meet in a public, busy place, especially the first time.",
			"Get there and home on your own, so you can leave whenever you want.",
			"Keep your phone charged and your belongings with you.",
			"Know your limits with alcohol and never leave your drink alone.",
		],
	},
	{
		title: "Trust your gut",
		icon: "nav:shield",
		tips: [
			"If something feels wrong, leave. You don't owe anyone an explanation.",
			"Don't share your address, money or private details with people you just met.",
			"In an emergency call 112 (police 117, ambulance 144 in Switzerland).",
		],
	},
];
</script>

<template>
	<div class="space-y-4">
		<NavHeader back="/" title="Safety tips" :profile="false" />
		<p class="text-base text-muted">
			Meeting new people should be fun. A few simple habits help keep it safe.
		</p>
		<div class="space-y-8">
			<section
				v-for="section in SECTIONS"
				:key="section.title"
				class="space-y-3"
			>
				<h2 class="flex items-center gap-2 type-section">
					<Icon :name="section.icon" class="size-6" aria-hidden="true" />
					{{ section.title }}
				</h2>
				<ul class="space-y-3 rounded-card bg-paper p-4">
					<li
						v-for="tip in section.tips"
						:key="tip"
						class="flex gap-3 text-base"
					>
						<Icon
							name="nav:check"
							class="mt-0.5 size-5 shrink-0 text-ink"
							aria-hidden="true"
						/>
						{{ tip }}
					</li>
				</ul>
			</section>
		</div>
	</div>
</template>
