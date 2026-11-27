<script setup lang="ts" generic="T extends string | number | boolean">
// Pick one of a few options: rows with an icon on a round sand tile, a bold
// title, a muted line below and a radio ring on the right (the chosen one
// thick ink). Native radios inside labels, so arrow keys and screen readers
// work.
//
//   <UiRadioList v-model="limited" label="Spots" :options="[
//     { value: false, icon: "nav:infinity", title: "No limit", description: "…" },
//   ]" />
defineProps<{
	label: string;
	options: { value: T; icon: string; title: string; description: string }[];
}>();
const model = defineModel<T>({ required: true });

// Groups the radios (one name per list)
const name = useId();
</script>

<template>
	<div role="radiogroup" :aria-label="label" class="space-y-2">
		<label
			v-for="option in options"
			:key="String(option.value)"
			class="flex min-h-16 cursor-pointer items-center gap-4 rounded-card press-card has-focus-visible:outline-2 has-focus-visible:outline-ink"
		>
			<input
				v-model="model"
				type="radio"
				:name="name"
				:value="option.value"
				class="peer sr-only"
			/>
			<span
				class="grid size-12 shrink-0 place-items-center rounded-pill bg-sand"
				aria-hidden="true"
			>
				<Icon :name="option.icon" class="size-6" />
			</span>
			<span class="min-w-0 flex-1">
				<span class="block text-base font-bold text-ink">
					{{ option.title }}
				</span>
				<span class="block text-sm text-muted">{{ option.description }}</span>
			</span>
			<!-- Ring: thin muted when free, thick ink when chosen -->
			<span
				class="size-7 shrink-0 rounded-pill border-2 border-muted transition-[border] duration-300 peer-checked:border-8 peer-checked:border-ink motion-reduce:transition-none"
				aria-hidden="true"
			/>
		</label>
	</div>
</template>
