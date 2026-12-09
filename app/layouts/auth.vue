<template>
  <!-- Bare Layout For Login And Register, No Navigation Or Player Stats Before Logging In. -->
  <div class="page-canvas flex min-h-screen flex-col items-center justify-center px-4 text-[#102a22] dark:text-[#f8fafc]">
    <span class="font-display mb-6 text-4xl font-semibold text-[#157a4b] dark:text-[#10b981]">Murojaah</span>
    <div class="w-full max-w-md">
      <slot />
    </div>
  </div>
</template>
