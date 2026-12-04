<script setup lang="ts">
// A group's chat for members (/chats/groups/:slug): the messages
// (ChatMessages) with a note where you joined, and the composer. New ones
// come in live (useGroupChat). Its own component, so the chat only loads
// once the viewer is a member (also right after joining)
const props = defineProps<{ slug: string }>();

const { chat, error, send } = await useGroupChat(() => props.slug);

// Taken on the server and reused in the browser, so the times match
const now = useState("group-chat-now", () => new Date().toISOString());
</script>

<template>
	<UiAlert v-if="error" type="error">{{ apiErrorMessage(error) }}</UiAlert>
	<template v-else-if="chat">
		<ChatMessages
			:messages="chat.messages"
			:me="chat.me"
			:now="now"
			:note="{
				at: chat.joinedAt,
				text: chat.isOwner ? $t('group.createdNote') : $t('group.joinedNote'),
			}"
		/>
		<ChatComposer :send="send" />
	</template>
	<UiSkeleton v-else />
</template>
