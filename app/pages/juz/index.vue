<script setup lang="ts">
/* Juz List Page, Thirty Juz Cards Shared With The Hub Juz Tab. */
const juzListDescription = 'Juz 30 gratis dimainkan, Juz 1 sampai 29 dibuka dengan paket Buka Seluruh 30 Juz.'
useSeoMeta({
  title: 'Daftar 30 Juz ~ Murojaah',
  description: juzListDescription
})
</script>

<template>
  <div>
    <!-- Juz List Heading. -->
    <div class="mb-4">
      <h1 class="font-display text-3xl font-bold">
        Daftar 30 Juz
      </h1>
    </div>

    <!-- Thirty Juz Cards, Every Juz Is Open While The Development Unlock Flag Is On. -->
    <JuzCardGrid />
  </div>
</template>
