<script setup lang="ts">
useHead({ title: 'Masuk ~ Murojaah' })
definePageMeta({ layout: 'auth' })

/* One Page For Both Actions, Register Creates A New Account, Login Opens A Saved One. */
const isRegisterMode = ref(false)
const email = ref('')
const password = ref('')
const isSubmitting = ref(false)
const { applyPlayerSnapshot } = usePlayer()
const toast = useToast()

async function submitCredentials() {
  isSubmitting.value = true
  try {
    applyPlayerSnapshot(await $fetch<PlayerSnapshot>(isRegisterMode.value ? '/api/auth/register' : '/api/auth/login', {
      method: 'POST',
      body: { email: email.value, password: password.value }
    }))
    toast.add({ title: isRegisterMode.value ? 'Akun dibuat' : 'Berhasil masuk', color: 'success', icon: 'i-lucide-check' })
    await navigateTo('/')
  } catch (error) {
    toast.add({ title: 'Gagal', description: (error as { statusMessage?: string }).statusMessage ?? 'Terjadi kesalahan', color: 'warning', icon: 'i-lucide-circle-alert' })
  } finally {
    isSubmitting.value = false
  }
}
</script>

<template>
  <div>
    <h1 class="font-display text-3xl font-semibold">
      {{ isRegisterMode ? 'Buat Akun' : 'Masuk' }}
    </h1>
    <p class="mt-1 text-zinc-500 dark:text-zinc-400">
      {{ isRegisterMode ? 'Buat akun supaya bintang, nyawa, dan streak kamu tersimpan.' : 'Masuk untuk melanjutkan bintang, nyawa, dan streak kamu.' }}
    </p>
    <UCard class="arena-tactile-card mt-6">
      <UForm :state="{ email, password }" class="space-y-4" @submit="submitCredentials">
        <UFormField label="Email" name="email">
          <UInput v-model="email" type="email" autocomplete="email" placeholder="nama@email.com" class="w-full" />
        </UFormField>
        <UFormField label="Kata Sandi" name="password" help="Minimal 8 karakter. Tanpa verifikasi email.">
          <UInput v-model="password" type="password" :autocomplete="isRegisterMode ? 'new-password' : 'current-password'" class="w-full" />
        </UFormField>
        <UButton type="submit" size="md" :loading="isSubmitting" class="arena-tactile-button arena-tactile-button-emerald w-full justify-center">
          {{ isRegisterMode ? 'Buat' : 'Masuk' }}
        </UButton>
        <UButton type="button" size="md" variant="ghost" color="neutral" class="w-full justify-center" @click="isRegisterMode = !isRegisterMode">
          {{ isRegisterMode ? 'Sudah punya akun? Masuk' : 'Belum punya akun? Buat Akun' }}
        </UButton>
      </UForm>
    </UCard>
  </div>
</template>
