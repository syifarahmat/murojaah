<script setup lang="ts">
/* Arena Shell Without The Global Hub Header, Theme Follows The Shared
   Colour Mode Preference, Light By Default And Dark When The User Picks It. */
</script>

<template>
  <div class="h-dvh overflow-hidden bg-[#ebf7f2] text-[#102a22] dark:bg-[#111827] dark:text-[#f8fafc]">
    <main class="mx-auto flex h-full min-h-0 w-full max-w-[1040px] flex-col px-3 py-0 sm:px-4 lg:max-w-[1280px]">
      <slot />
    </main>
  </div>
</template>
