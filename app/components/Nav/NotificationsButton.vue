<script setup lang="ts">
// Bell in the header, left of the profile button: links to /notifications.
// An ink badge with the unread count (friend and join requests, answers to
// own requests) pops in on its corner. Only when signed in, hidden on
// /settings (and /notifications itself has no bell, NavHeader profile: false)
const { user } = useAuth();
const route = useRoute();
const hidden = computed(() => route.path === "/settings");

// Only fetched when signed in (the API answers 401 otherwise)
const { unread } = user.value
	? await useNotificationCount()
	: { unread: computed(() => 0) };

// 9+ keeps the badge small
const badge = computed(() => (unread.value > 9 ? "9+" : String(unread.value)));
const { t } = useI18n();
const label = computed(() =>
	unread.value
		? t("nav.notificationsNew", { count: unread.value })
		: t("nav.notifications"),
);
</script>

<template>
	<NuxtLink
		v-if="user && !hidden"
		to="/notifications"
		:aria-label="label"
		class="relative grid size-11 hover-grow place-items-center rounded-pill bg-paper text-ink focus-visible:outline-2 focus-visible:outline-ink"
	>
		<Icon name="nav:bell" class="size-6" aria-hidden="true" />
		<span
			v-if="unread"
			class="absolute -top-1 -right-1 grid h-5 min-w-5 place-items-center rounded-pill bg-ink px-1 text-xs leading-none font-bold text-cream motion-safe:animate-pop-in"
			aria-hidden="true"
		>
			{{ badge }}
		</span>
	</NuxtLink>
</template>
