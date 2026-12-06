<script setup lang="ts">
// Checklist under a new-password field, ticks each rule as it is met
// (screen readers hear whether it is met before each rule)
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
				aria-hidden="true"
			/>
			<span>
				<!-- The tick only shows it: read out as "Done:" / "Not yet:" -->
				<span class="sr-only">{{
					rule.met ? $t("password.ruleMet") : $t("password.ruleNotMet")
				}}</span>
				{{ $t(rule.label, { min: PASSWORD_MIN }) }}
			</span>
		</li>
	</ul>
</template>
