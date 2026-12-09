<template>
  <!-- Bare Layout For Login And Register, Everything Centered, No Navigation Or Player Stats Before Logging In. -->
  <div class="page-canvas flex min-h-screen flex-col items-center justify-center px-4 py-10 text-center text-[#102a22] dark:text-[#f8fafc]">
    <div class="mb-6 flex flex-col items-center gap-2">
      <span class="arena-tactile-card inline-flex size-16 items-center justify-center rounded-2xl">
        <UIcon name="i-lucide-book-open-check" class="size-9 text-[#157a4b] dark:text-[#10b981]" />
      </span>
      <span class="font-display text-4xl font-semibold text-[#157a4b] dark:text-[#10b981]">Murojaah</span>
      <span class="text-sm font-semibold text-muted">Hafalan Juz 30 sambil bermain</span>
    </div>
    <div class="w-full max-w-sm">
      <slot />
    </div>
  </div>
</template>
