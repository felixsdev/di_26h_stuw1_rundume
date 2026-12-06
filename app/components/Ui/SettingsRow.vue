<script setup lang="ts">
// One row in a settings card (UiSettingsGroup): an ink icon on a colored blob,
// the label, then a chevron (link), nothing (button) or a "Coming soon" tag.
// to: a link · soon: not clickable yet · neither: a button (@click).
// value: the current setting, muted before the chevron ("Deutsch")
// Usage: <UiSettingsRow icon="nav:mail" blob="dot:sky-blue" color="text-sky-blue" to="/email/change">Change email</UiSettingsRow>
defineProps<{
	icon: string;
	blob: string;
	color: string;
	to?: string;
	soon?: boolean;
	disabled?: boolean;
	value?: string;
}>();
defineEmits<{ click: [] }>();

const NuxtLink = resolveComponent("NuxtLink");
</script>

<template>
	<li>
		<component
			:is="soon ? 'div' : to ? NuxtLink : 'button'"
			:to="soon ? undefined : to"
			:type="!soon && !to ? 'button' : undefined"
			:disabled="!soon && !to ? disabled : undefined"
			class="group flex min-h-16 w-full items-center gap-4 py-2 text-left text-base font-bold text-ink"
			:class="
				!soon &&
				'press-card cursor-pointer focus-visible:outline-2 focus-visible:outline-ink'
			"
			@click="!soon && !to && $emit('click')"
		>
			<span
				class="relative grid size-11 shrink-0 place-items-center"
				aria-hidden="true"
			>
				<Icon :name="blob" class="absolute inset-0 size-full" :class="color" />
				<Icon :name="icon" class="relative size-6" />
			</span>
			<span class="min-w-0 flex-1"><slot /></span>
			<span v-if="value" class="shrink-0 text-sm text-muted">{{ value }}</span>
			<UiTag v-if="soon" type="faded">{{ $t("common.comingSoon") }}</UiTag>
			<Icon
				v-else-if="to"
				name="nav:chevron-right"
				class="size-5 shrink-0 text-muted transition-transform duration-300 group-hover:translate-x-1 motion-reduce:transition-none"
				aria-hidden="true"
			/>
		</component>
	</li>
</template>
