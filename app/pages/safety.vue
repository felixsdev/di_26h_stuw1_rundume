<script setup lang="ts">
// Tips for safe meetups. Public (no auth middleware), linked from every
// activity page (ActivitySafetyNote) and from /settings
const { t } = useI18n();
useHead({
	title: () => t("activity.safety.title"),
});

// Titles and tips are translation keys
const SECTIONS = [
	{
		title: "safety.before.title",
		icon: "nav:user-search",
		tips: ["safety.before.profile", "safety.before.chat", "safety.before.tell"],
	},
	{
		title: "safety.at.title",
		icon: "nav:map-pin",
		tips: [
			"safety.at.public",
			"safety.at.own",
			"safety.at.phone",
			"safety.at.alcohol",
		],
	},
	{
		title: "safety.gut.title",
		icon: "nav:shield",
		tips: ["safety.gut.leave", "safety.gut.private", "safety.gut.emergency"],
	},
];
</script>

<template>
	<div class="space-y-4">
		<NavHeader back="/" :title="$t('activity.safety.title')" :profile="false" />
		<p class="text-base text-muted">
			{{ $t("safety.intro") }}
		</p>
		<div class="space-y-8">
			<section
				v-for="section in SECTIONS"
				:key="section.title"
				class="space-y-3"
			>
				<h2 class="flex items-center gap-2 type-section">
					<Icon :name="section.icon" class="size-6" aria-hidden="true" />
					{{ $t(section.title) }}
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
						{{ $t(tip) }}
					</li>
				</ul>
			</section>
		</div>
	</div>
</template>
