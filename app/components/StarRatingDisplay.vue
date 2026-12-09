<script setup lang="ts">
/* Read Only Three Star Display, Filled Stars Are Solid Amber And Missing Stars Stay Muted Outlines. */
const props = withDefaults(defineProps<{
  stars: number
  sizeClass?: string
  label?: string
}>(), {
  sizeClass: 'size-4',
  label: undefined
})
const accessibleLabel = computed(() => props.label ?? `Bintang ${props.stars} dari 3`)
</script>

<template>
  <span class="inline-flex items-center gap-0.5" role="img" :aria-label="accessibleLabel">
    <!-- The Descendant Fill Selector Beats The Fill None Attribute Inside The Lucide Star Icon, A Plain Fill Class On The Icon Root Never Paints The Shape. -->
    <UIcon
      v-for="starIndex in 3"
      :key="starIndex"
      name="i-lucide-star"
      :class="[sizeClass, starIndex <= stars ? 'text-amber-500 [&_*]:fill-amber-500' : 'text-[#b7d2c6] dark:text-[#475569]']"
    />
  </span>
</template>
