<script setup lang="ts">
// Checklist under a new-password field, ticks each rule as it is met
const props = defineProps<{ password: string }>();

const rules = computed(() =>
	PASSWORD_RULES.map((rule) => ({
		label: rule.label,
		met: rule.test(props.password),
	})),
);
</script>

<template>
	<ul class="space-y-1 text-sm">
		<li
			v-for="rule in rules"
			:key="rule.label"
			class="flex items-center gap-1.5"
			:class="rule.met ? 'text-gray-950' : 'text-gray-500'"
		>
			<Icon
				:name="rule.met ? 'lucide:check' : 'lucide:circle'"
				class="size-4 shrink-0"
			/>
			{{ rule.label }}
		</li>
	</ul>
</template>
