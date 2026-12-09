<script setup lang="ts">
usePageMeta('Masuk', 'Masuk untuk melanjutkan bintang, nyawa, dan streak hafalan kamu.')
definePageMeta({ layout: 'auth' })
</script>

<template>
  <AuthForm :is-register="false" />
</template>
