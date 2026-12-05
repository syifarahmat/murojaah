<script setup lang="ts">
/* Upsell Dialog State Is Controlled By The Parent Through The Model Value. */
const isUpsellOpen = defineModel<boolean>({ default: false })
</script>

<template>
  <UModal v-model:open="isUpsellOpen" title="Buka Seluruh 30 Juz">
    <template #body>
      <div class="space-y-4">
        <p class="text-sm text-muted">
          Buka Juz 1 sampai 29 dan mainkan seluruh 114 surat selamanya dengan sekali bayar.
        </p>
        <!-- Package Price, Taken From The Product Price List. -->
        <div class="arena-tactile-card flex items-center justify-between gap-3 p-4">
          <div>
            <p class="font-display text-base font-bold">
              Buka Seluruh 30 Juz
            </p>
            <p class="mt-0.5 text-sm text-muted">
              Juz 1 sampai 29 ~ Sekali bayar
            </p>
          </div>
          <p class="font-display text-lg font-bold text-highlighted">
            Rp50.000
          </p>
        </div>
        <p class="text-sm text-muted">
          Pembelian dibuka pada fase toko. Untuk sekarang, Juz 30 dan Iqro 1 sampai 6 tetap gratis dimainkan.
        </p>
      </div>
    </template>
    <template #footer>
      <UButton class="arena-tactile-button arena-tactile-button-emerald" @click="isUpsellOpen = false">
        Tutup
      </UButton>
    </template>
  </UModal>
</template>
