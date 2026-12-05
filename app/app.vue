<script setup lang="ts">
useHead({
  meta: [
    { name: 'viewport', content: 'width=device-width, initial-scale=1' }
  ],
  htmlAttrs: {
    lang: 'id'
  }
})

useSeoMeta({
  title: 'Murojaah',
  description: 'Belajar menghafal Al-Quran Juz 30 dengan cara bermain.'
})
</script>

<template>
  <UApp>
    <NuxtLayout>
      <NuxtPage />
    </NuxtLayout>
  </UApp>
</template>
