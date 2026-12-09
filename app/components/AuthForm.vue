<script setup lang="ts">
/* Shared Form Of The Login And Register Pages, The Route Decides Which Action Runs. */
const props = defineProps<{ isRegister: boolean }>()
const email = ref('')
const password = ref('')
const isSubmitting = ref(false)
const isPasswordVisible = ref(false)
const { applyPlayerSnapshot } = usePlayer()
const toast = useToast()

/* Mode Switch Choices, Each Is Its Own Route. */
const modeChoiceList = [
  { label: 'Masuk', path: '/login', isRegister: false },
  { label: 'Buat Akun', path: '/register', isRegister: true }
]

async function submitCredentials() {
  isSubmitting.value = true
  try {
    applyPlayerSnapshot(await $fetch<PlayerSnapshot>(props.isRegister ? '/api/auth/register' : '/api/auth/login', {
      method: 'POST',
      body: { email: email.value, password: password.value }
    }))
    toast.add({ title: props.isRegister ? 'Akun dibuat' : 'Berhasil masuk', color: 'success', icon: 'i-lucide-check' })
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
    <!-- Mode Switch, Login And Register Are Separate Routes. -->
    <div class="arena-tactile-tabbar mb-4" role="tablist" aria-label="Pilih Masuk atau Buat Akun">
      <UButton
        v-for="modeChoice in modeChoiceList"
        :key="modeChoice.path"
        :to="modeChoice.path"
        size="lg"
        :color="isRegister === modeChoice.isRegister ? 'primary' : 'neutral'"
        :variant="isRegister === modeChoice.isRegister ? 'solid' : 'ghost'"
        class="arena-tactile-tab min-w-0 flex-1 font-display"
        role="tab"
        :aria-selected="isRegister === modeChoice.isRegister"
      >
        <span class="truncate">{{ modeChoice.label }}</span>
      </UButton>
    </div>

    <UCard class="arena-tactile-card">
      <h1 class="font-display text-2xl font-semibold">
        {{ isRegister ? 'Buat Akun Baru' : 'Selamat Datang Kembali' }}
      </h1>
      <p class="mx-auto mt-1 max-w-xs text-sm font-semibold text-muted">
        {{ isRegister ? 'Buat akun supaya bintang, nyawa, dan streak kamu tersimpan.' : 'Masuk untuk melanjutkan bintang, nyawa, dan streak kamu.' }}
      </p>
      <UForm :state="{ email, password }" class="mt-5 space-y-4 text-left" @submit="submitCredentials">
        <UFormField label="Email" name="email">
          <UInput v-model="email" type="email" icon="i-lucide-mail" size="lg" variant="none" autocomplete="email" placeholder="nama@email.com" class="arena-tactile-input w-full" />
        </UFormField>
        <UFormField label="Kata Sandi" name="password" help="Minimal 8 karakter. Tanpa verifikasi email.">
          <UInput
            v-model="password"
            :type="isPasswordVisible ? 'text' : 'password'"
            icon="i-lucide-lock"
            size="lg"
            variant="none"
            :autocomplete="isRegister ? 'new-password' : 'current-password'"
            placeholder="Kata sandi kamu"
            class="arena-tactile-input w-full"
            :ui="{ trailing: 'pe-1.5' }"
          >
            <template #trailing>
              <UTooltip :text="isPasswordVisible ? 'Sembunyikan kata sandi' : 'Tampilkan kata sandi'">
                <UButton
                  type="button"
                  color="neutral"
                  variant="link"
                  size="md"
                  :icon="isPasswordVisible ? 'i-lucide-eye-off' : 'i-lucide-eye'"
                  :aria-label="isPasswordVisible ? 'Sembunyikan kata sandi' : 'Tampilkan kata sandi'"
                  :aria-pressed="isPasswordVisible"
                  @click="isPasswordVisible = !isPasswordVisible"
                />
              </UTooltip>
            </template>
          </UInput>
        </UFormField>
        <UButton type="submit" size="md" :loading="isSubmitting" class="arena-tactile-button arena-tactile-button-emerald w-full justify-center">
          {{ isRegister ? 'Buat' : 'Masuk' }}
        </UButton>
      </UForm>
    </UCard>
  </div>
</template>
