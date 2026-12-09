<script setup lang="ts">
usePageMeta('Buat Akun', 'Buat akun Murojaah supaya bintang, nyawa, dan streak kamu tersimpan.')
definePageMeta({ layout: 'auth' })
</script>

<template>
  <AuthForm :is-register="true" />
</template>
