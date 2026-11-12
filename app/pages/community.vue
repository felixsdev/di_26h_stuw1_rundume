<script setup lang="ts">
// Only for logged-in users, see app/middleware/auth.ts
definePageMeta({ middleware: "auth" });

useHead({
	title: "Community",
});

const { requests, error, refresh } = await useRequests();
const { accept, decline } = useRequestActions();

// The request being answered, so only its buttons show the loading state
const answering = ref<string | null>(null);
const actionError = ref("");

const answer = async (id: string, action: (id: string) => Promise<unknown>) => {
	answering.value = id;
	actionError.value = "";
	try {
		await action(id);
	} catch (error) {
		actionError.value = apiErrorMessage(error);
	} finally {
		// Also after an error, e.g. the activity filled up in the meantime
		await refresh();
		answering.value = null;
	}
};
</script>

<template>
	<div class="space-y-4">
		<NavHeader title="Community" />

		<UiAlert v-if="error" type="error">
			{{ apiErrorMessage(error) }}
		</UiAlert>

		<div v-else-if="requests" class="space-y-8">
			<section class="space-y-4">
				<h2 class="text-lg font-semibold">Requests</h2>
				<UiAlert v-if="actionError" type="error">{{ actionError }}</UiAlert>
				<p v-if="requests.incoming.length === 0" class="text-sm text-gray-500">
					No open requests for your activities.
				</p>
				<ul v-else class="space-y-2">
					<li
						v-for="request in requests.incoming"
						:key="request.id"
						class="space-y-4 border border-gray-200 p-4"
					>
						<p class="text-base">
							<span class="font-semibold">{{ request.username }}</span>
							wants to join
							<NuxtLink
								:to="`/activities/${request.activity.slug}`"
								class="underline"
							>
								{{ request.activity.name }}
							</NuxtLink>
						</p>
						<div class="grid grid-cols-2 gap-2">
							<UiButton
								color="red"
								:disabled="answering !== null"
								@click="answer(request.id, decline)"
							>
								Decline
							</UiButton>
							<UiButton
								color="green"
								:disabled="answering !== null"
								@click="answer(request.id, accept)"
							>
								{{ answering === request.id ? "Saving..." : "Accept" }}
							</UiButton>
						</div>
					</li>
				</ul>
			</section>

			<section class="space-y-4">
				<h2 class="text-lg font-semibold">Your requests</h2>
				<p v-if="requests.outgoing.length === 0" class="text-sm text-gray-500">
					You haven't asked to join any activity.
				</p>
				<ul v-else class="space-y-2">
					<li v-for="request in requests.outgoing" :key="request.id">
						<ActivityCard
							:name="request.activity.name"
							:slug="request.activity.slug"
							:status="request.status"
						/>
					</li>
				</ul>
			</section>
		</div>
	</div>
</template>
