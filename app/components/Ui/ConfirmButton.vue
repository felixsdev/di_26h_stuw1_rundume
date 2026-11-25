<script setup lang="ts">
// Red button for something that can't be undone. The first tap asks inside the
// page, the confirm button runs `action`; anything it throws is shown under the question
const props = defineProps<{
	label: string;
	question: string;
	cancelLabel: string;
	confirmLabel: string;
	loadingLabel: string;
	action: () => Promise<unknown>;
}>();

const asking = ref(false);
const loading = ref(false);
const errorMessage = ref("");

const confirm = async () => {
	loading.value = true;
	errorMessage.value = "";
	try {
		await props.action();
	} catch (error) {
		errorMessage.value = apiErrorMessage(error);
	} finally {
		loading.value = false;
	}
};
</script>

<template>
	<UiButton
		v-if="!asking"
		variant="danger"
		class="w-full"
		@click="asking = true"
	>
		{{ label }}
	</UiButton>
	<div v-else class="space-y-4 rounded-card border border-line bg-white p-4">
		<p class="text-base font-medium">{{ question }}</p>
		<UiAlert v-if="errorMessage" type="error">{{ errorMessage }}</UiAlert>
		<div class="grid grid-cols-2 gap-2">
			<UiButton :disabled="loading" @click="asking = false">
				{{ cancelLabel }}
			</UiButton>
			<UiButton variant="danger-solid" :disabled="loading" @click="confirm">
				{{ loading ? loadingLabel : confirmLabel }}
			</UiButton>
		</div>
	</div>
</template>
