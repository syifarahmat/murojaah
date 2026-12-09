<script setup lang="ts">
/* Install Dialog State Is Controlled By The Parent Through The Model Value. */
const isInstallDialogOpen = defineModel<boolean>({ default: false })
const { promptInstall } = useAppInstall()
const toast = useToast()

/* Installation Is In Progress While The Browser Prompt Is Shown. */
const isInstalling = ref(false)

/* Ask The Browser To Show The Install Prompt, Then Close The Dialog And Report The Outcome. */
async function installApplication(): Promise<void> {
  isInstalling.value = true
  const outcome = await promptInstall()
  isInstalling.value = false
  isInstallDialogOpen.value = false
  if (outcome === 'accepted') {
    toast.add({ title: 'Aplikasi sedang dipasang', description: 'Murojaah akan muncul di layar utama kamu.', color: 'success', icon: 'i-lucide-download' })
  }
  else if (outcome === 'dismissed') {
    toast.add({ title: 'Pemasangan dibatalkan', description: 'Kamu tetap bisa memasang nanti dari Profil.', color: 'warning', icon: 'i-lucide-info' })
  }
  else {
    toast.add({ title: 'Pemasangan belum tersedia', description: 'Buka menu browser lalu pilih Tambahkan ke Layar Utama.', color: 'warning', icon: 'i-lucide-info' })
  }
}
</script>

<template>
  <UModal v-model:open="isInstallDialogOpen" title="Install Aplikasi">
    <template #body>
      <div class="space-y-4">
        <p class="text-sm text-muted">
          Pasang Murojaah di layar utama supaya bisa dibuka seperti aplikasi, tanpa mengetik alamat lagi.
        </p>
        <div class="arena-tactile-card flex items-center gap-3 p-4">
          <UIcon name="i-lucide-smartphone" class="text-2xl text-emerald-600" />
          <div>
            <p class="font-display text-base font-bold">
              Dibuka Seperti Aplikasi
            </p>
            <p class="mt-0.5 text-sm text-muted">
              Ikon di layar utama ~ Tampilan layar penuh
            </p>
          </div>
        </div>
        <p class="text-sm text-muted">
          Pemasangan gratis dan tidak mengubah akun atau progres kamu.
        </p>
      </div>
    </template>
    <template #footer>
      <div class="flex w-full justify-end gap-2">
        <UButton class="arena-tactile-button arena-tactile-button-secondary w-28" @click="isInstallDialogOpen = false">
          Nanti Saja
        </UButton>
        <UButton :loading="isInstalling" icon="i-lucide-download" class="arena-tactile-button arena-tactile-button-emerald w-28" @click="installApplication">
          Install
        </UButton>
      </div>
    </template>
  </UModal>
</template>
