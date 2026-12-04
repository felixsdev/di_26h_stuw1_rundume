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
			class="flex items-center gap-2"
			:class="rule.met ? 'text-ink' : 'text-muted'"
		>
			<Icon
				:name="rule.met ? 'nav:check' : 'nav:circle'"
				class="size-4 shrink-0"
			/>
			{{ $t(rule.label, { min: PASSWORD_MIN }) }}
		</li>
	</ul>
</template>
