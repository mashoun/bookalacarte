<script setup lang="ts">
/**
 * Google Fonts Material Symbols Rounded icon wrapper.
 * Decorative by default (aria-hidden="true"); provide `label` only when the
 * icon stands alone without adjacent visible text.
 */
const props = withDefaults(
  defineProps<{
    name: string
    sizeClass?: string
    label?: string
  }>(),
  {
    sizeClass: 'text-[18px]',
    label: undefined,
  },
)
</script>

<template>
  <span
    class="material-symbols-rounded shrink-0"
    :class="props.sizeClass"
    :aria-hidden="props.label ? undefined : 'true'"
    :aria-label="props.label"
    :role="props.label ? 'img' : undefined"
  >
    {{ props.name }}
  </span>
</template>
