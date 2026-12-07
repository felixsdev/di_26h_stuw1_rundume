<script setup lang="ts">
// A group's chat for members (/chats/groups/:slug): the messages
// (ChatMessages) with a note where you joined, and the composer. New ones
// come in live (useGroupChat). Its own component, so the chat only loads
// once the viewer is a member (also right after joining)
const props = defineProps<{ slug: string }>();

const { chat, error, send } = await useGroupChat(() => props.slug);

// Taken on the server and reused in the browser, so the times match
const now = useNow("group-chat");
</script>

<template>
	<UiAlert v-if="error" type="error">{{ apiErrorMessage(error) }}</UiAlert>
	<!-- One block, not a fragment: in the page's stack no space-y gap goes
	     between messages and composer (the page keeps it last, see there) -->
	<div v-else-if="chat">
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
	</div>
	<UiSkeleton v-else />
</template>
