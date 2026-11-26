<script setup lang="ts">
// A direct chat with one person (opened from their profile or the Direct
// tab). Header: their avatar and name (taps lead to the profile). Then the
// messages (ChatMessages); the first one sent starts the chat. New ones come
// in live (useDirectChat).
// No bottom nav (focus layout): the composer sits at the bottom instead
definePageMeta({ middleware: "auth", layout: "focus" });

const route = useRoute();

// [username] matches a single route segment, so it is always a string
const username = () => route.params.username as string;

const { chat, error, send } = await useDirectChat(username);

throwIfNotFound(error, "User not found");

useHead({
	title: () => chat.value?.partner.username ?? "Chat",
});

// Taken on the server and reused in the browser, so the times match
const now = useState("direct-now", () => new Date().toISOString());
</script>

<template>
	<div class="space-y-4">
		<NavHeader back="/chats?tab=direct" :profile="false">
			<template #title>
				<NuxtLink
					v-if="chat"
					:to="`/users/${chat.partner.username}`"
					class="group flex min-w-0 items-center gap-2 rounded-small focus-visible:outline-2 focus-visible:outline-ink"
				>
					<UiAvatar
						:name="chat.partner.username"
						:photo="chat.partner.photo"
						class="size-11 text-base transition-transform duration-300 ease-out group-hover:scale-105 motion-reduce:transition-none"
					/>
					<span class="min-w-0">
						<h1 class="truncate text-base font-bold text-ink">
							{{ chat.partner.username }}
						</h1>
						<span class="block truncate text-sm text-muted">
							Show profile
						</span>
					</span>
				</NuxtLink>
			</template>
		</NavHeader>

		<!-- 400 (own username) and other errors; 404 shows the error page -->
		<UiAlert v-if="error" type="error">{{ apiErrorMessage(error) }}</UiAlert>

		<template v-else-if="chat">
			<ChatMessages
				:messages="chat.messages"
				:me="chat.me"
				:now="now"
				:empty="`No messages yet. Say hi to ${chat.partner.username}!`"
			/>
			<ChatComposer :send="send" />
		</template>
		<UiSkeleton v-else />
	</div>
</template>
