<script setup lang="ts">
// The code from the signup email: SIGNUP_CODE_LENGTH paper boxes, one digit
// each. Underneath is one real input over all the boxes (invisible), so
// typing, pasting and the phone's "code from mail" suggestion
// (autocomplete="one-time-code") all just work. Only digits are kept.
// complete: emitted once all digits are in (the page submits then)
// Usage: <AuthCodeInput v-model="code" label="Code from the email" @complete="verify" />
defineProps<{ label: string }>();
const code = defineModel<string>({ required: true });
const emit = defineEmits<{ complete: [] }>();

const focused = ref(false);

const onInput = (event: Event) => {
	const input = event.target as HTMLInputElement;
	const digits = input.value.replace(/\D/g, "").slice(0, SIGNUP_CODE_LENGTH);
	// Shows the cleaned value at once, also when nothing changed (a letter)
	input.value = digits;
	code.value = digits;
	if (digits.length === SIGNUP_CODE_LENGTH) emit("complete");
};
</script>

<template>
	<label class="block space-y-2">
		<span class="block type-label">{{ label }}</span>
		<span class="relative flex gap-2">
			<span
				v-for="index in SIGNUP_CODE_LENGTH"
				:key="index"
				class="grid h-14 min-w-0 flex-1 place-items-center rounded-small bg-paper font-display text-[1.5rem] font-bold text-ink"
				:class="
					focused &&
					index - 1 === Math.min(code.length, SIGNUP_CODE_LENGTH - 1) &&
					'outline-2 outline-ink'
				"
				aria-hidden="true"
			>
				{{ code[index - 1] ?? "" }}
			</span>
			<input
				:value="code"
				type="text"
				inputmode="numeric"
				autocomplete="one-time-code"
				:maxlength="SIGNUP_CODE_LENGTH"
				:pattern="`\\d{${SIGNUP_CODE_LENGTH}}`"
				title="The code from the email"
				required
				class="absolute inset-0 size-full cursor-pointer text-transparent caret-transparent opacity-0"
				@input="onInput"
				@focus="focused = true"
				@blur="focused = false"
			/>
		</span>
	</label>
</template>
