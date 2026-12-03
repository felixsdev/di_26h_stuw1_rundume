<script setup lang="ts">
// A group as non-members see it (/chats/groups/:slug, public or invited to a
// private one), laid out like an activity: the hero (cover, name,
// Public/Private, who invited them, description), and Join on the action bar.
// Joining accepts an open invite. After joining the page shows the chat (the
// group reloads)
const props = defineProps<{
	group: GroupView & { isMember: false };
}>();

const { joinGroup } = useGroupActions();
const { run, pending, error } = useAction();
const onJoin = () => run(() => joinGroup(props.group.slug));
</script>

<template>
	<!-- Hero, like an activity or a profile. -mt-17 undoes the page padding
	     and the header row (transparent for non-members), so it starts at
	     the top of the screen -->
	<UiHero
		:title="group.name"
		:photo="group.photo"
		:icon="group.icon"
		class="-mt-17 motion-safe:animate-fade-in"
	>
		<template #aside>
			<p class="flex flex-wrap gap-2">
				<UiTag>
					<Icon
						:name="group.isPublic ? 'nav:globe' : 'nav:lock'"
						class="size-3.5"
						aria-hidden="true"
					/>
					{{ group.isPublic ? "Public" : "Private" }}
				</UiTag>
			</p>
		</template>
		<p v-if="group.invitedBy" class="pt-2 text-base text-ink">
			<NuxtLink
				:to="userUrl(group.invitedBy.username)"
				class="font-bold hover:underline active:underline"
				>{{ group.invitedBy.username }}</NuxtLink
			>
			invited you
		</p>
		<p
			v-if="group.description"
			class="pt-2 text-intro font-medium whitespace-pre-line text-ink"
		>
			{{ group.description }}
		</p>
	</UiHero>

	<!-- Join on the bar at the bottom, like on an activity -->
	<UiActionBar fixed>
		<UiAlert v-if="error" type="error">{{ error }}</UiAlert>
		<UiButton
			variant="primary"
			class="w-full"
			:disabled="pending"
			@click="onJoin"
		>
			<Icon name="nav:users" class="size-5" aria-hidden="true" />
			{{ pending ? "Joining..." : "Join group" }}
		</UiButton>
	</UiActionBar>
</template>
