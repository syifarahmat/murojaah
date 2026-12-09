<script setup lang="ts">
usePageMeta('Profil', 'Atur karakter, suara, dan akun Murojaah kamu.')
/* Bot Color Option With A Display Name And A Hex Swatch Value. */
interface BotColorOption {
  label: string
  value: string
}

/* Headwear Option With A Display Name Used As Its Stored Value. */
interface HeadwearOption {
  label: string
  value: string
}

/* Eight Bot Colors From The Product Specification. */
const botColorOptions: BotColorOption[] = [
  { label: 'Zamrud', value: '#10b981' },
  { label: 'Biru Langit', value: '#38bdf8' },
  { label: 'Merah Muda', value: '#f472b6' },
  { label: 'Kuning Cerah', value: '#facc15' },
  { label: 'Ungu Muda', value: '#c084fc' },
  { label: 'Toska', value: '#2dd4bf' },
  { label: 'Merah Delima', value: '#dc2626' },
  { label: 'Oranye', value: '#fb923c' }
]

/* Seven Headwear Choices From The Product Specification. */
const headwearOptions: HeadwearOption[] = [
  { label: 'Tanpa', value: 'Tanpa' },
  { label: 'Peci Putih', value: 'Peci Putih' },
  { label: 'Kopyah', value: 'Kopyah' },
  { label: 'Hijab', value: 'Hijab' },
  { label: 'Topi Cap', value: 'Topi Cap' },
  { label: 'Koboi', value: 'Koboi' },
  { label: 'Bucket', value: 'Bucket' }
]

/* Bot Name Is Locked Behind Unlock, So A Generic Placeholder Name Is Shown. */
const botName = 'Bot Murojaah'

/* Selected Bot Color, Defaulting To The First Option. */
const selectedBotColor = ref(botColorOptions[0]?.value ?? '#10b981')

/* Selected Headwear, Defaulting To No Headwear. */
const selectedHeadwear = ref(headwearOptions[0]?.value ?? 'Tanpa')

/* Sound Effects And Word Audio Switches, Both On By Default. */
const soundEffectsEnabled = ref(true)
const wordAudioEnabled = ref(true)

/* Last Local Save Time Shown Under The Settings Card. */
const lastSavedAt = ref('')

/* Color Mode Controls The Light And Night Display Modes. */
const colorMode = useColorMode()
const toast = useToast()

/* Display Mode Derived From The Active Color Mode. */
const displayMode = computed(() => colorMode.value === 'dark' ? 'malam' : 'terang')

/* Shared Player State, Bot And Settings Are Saved On The Server So Every Page Shows The Same Bot. */
const { player, applyPlayerSnapshot } = usePlayer()

/* Shop Headwear The Player Owns Is Added After The Seven Base Choices. */
const ownedHeadwearLabelByItemKey: Record<string, string> = { goldencap: 'Peci Emas', coolglasses: 'Kacamata Keren' }
const availableHeadwearOptions = computed<HeadwearOption[]>(() => [
  ...headwearOptions,
  ...(player.value?.ownedItems ?? []).map((itemKey) => ownedHeadwearLabelByItemKey[itemKey]).filter((label): label is string => Boolean(label)).map((label) => ({ label, value: label }))
])

/* Copy The Saved Player Settings Into The Form Once They Arrive. */
watch(player, (loadedPlayer) => {
  if (!loadedPlayer) {
    return
  }
  selectedBotColor.value = loadedPlayer.botColor
  selectedHeadwear.value = loadedPlayer.headwear
  soundEffectsEnabled.value = loadedPlayer.isSoundEffectsEnabled
  wordAudioEnabled.value = loadedPlayer.isWordAudioEnabled
}, { immediate: true })

/* Save Only When A Form Value Differs From The Saved Player, So Loading Never Triggers A Write. */
async function saveSettings() {
  const savedPlayer = player.value
  if (!savedPlayer || (savedPlayer.botColor === selectedBotColor.value && savedPlayer.headwear === selectedHeadwear.value
    && savedPlayer.isSoundEffectsEnabled === soundEffectsEnabled.value && savedPlayer.isWordAudioEnabled === wordAudioEnabled.value)) {
    return
  }
  const updatedPlayer = await $fetch<PlayerSnapshot>('/api/player', {
    method: 'PATCH',
    body: { botColor: selectedBotColor.value, headwear: selectedHeadwear.value, isSoundEffectsEnabled: soundEffectsEnabled.value, isWordAudioEnabled: wordAudioEnabled.value }
  })
  applyPlayerSnapshot(updatedPlayer)
  lastSavedAt.value = new Date().toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' })
}

/* Save Automatically Whenever Any Setting Changes. */
watch([selectedBotColor, selectedHeadwear, soundEffectsEnabled, wordAudioEnabled], saveSettings)

/* Switch The Display Mode Between Light And Night. */
function setDisplayMode(mode: string) {
  colorMode.preference = mode === 'malam' ? 'dark' : 'light'
}

/* Explain Honestly That The Bot Name Is Locked And Its Unlock Rule Is Undecided. */
function explainLockedBotName() {
  toast.add({
    title: 'Nama bot terkunci',
    description: 'Cara membuka kunci nama bot belum diputuskan, jadi nama belum bisa diganti.',
    color: 'warning',
    icon: 'i-lucide-lock'
  })
}

/* Progress Is Saved On The Server Per Account, So Sync Is Simply A Fresh Reload Of The Player. */
const { refreshPlayer } = usePlayer()
async function syncNow() {
  await refreshPlayer()
  toast.add({ title: 'Progres sudah terbaru', description: 'Semua data tersimpan di akun kamu.', color: 'success', icon: 'i-lucide-cloud-check' })
}

const logOut = useLogOut()

/* App Install Button State, Shown Only When The Browser Offers Installation. */
const { canInstall } = useAppInstall()
const isInstallDialogOpen = ref(false)

/* Explain Honestly That Offline Download Management Needs An Account Too. */
function explainOfflineDownloadsUnavailable() {
  toast.add({
    title: 'Kelola unduhan belum tersedia',
    description: 'Pengelolaan unduhan offline butuh akun, dan akun belum ada. Juz 30 sudah tersimpan lokal di perangkat ini.',
    color: 'warning',
    icon: 'i-lucide-cloud-off'
  })
}
</script>

<template>
  <div>
    <!-- Profile Heading. -->
    <div class="mb-6">
      <h1 class="font-display text-3xl font-bold">
        Profil &amp; Pengaturan
      </h1>
      <p class="mt-1 text-sm font-semibold text-zinc-500 dark:text-zinc-400">
        Atur bot teman belajarmu dan tampilan aplikasi.
      </p>
    </div>

    <!-- Honest Note That Everything Here Is Stored Only On This Device. -->
    <UAlert
      color="info"
      variant="subtle"
      icon="i-lucide-info"
      title="Tersimpan di perangkat ini"
      description="Belum ada akun, jadi semua pengaturan di halaman ini tersimpan lokal saja dan tidak ikut pindah ke perangkat lain."
      class="mb-6"
    />

    <div class="grid gap-6 lg:grid-cols-5">
      <!-- Bot Preview And Name Card. -->
      <UCard class="arena-tactile-card lg:col-span-2">
        <template #header>
          <h2 class="font-display text-lg font-bold">
            Teman Bot
          </h2>
        </template>
        <div class="flex flex-col items-center">
          <div class="w-48">
            <BotPreview :bot-color="selectedBotColor" :headwear="selectedHeadwear" />
          </div>
          <p class="mt-2 font-display text-xl font-bold">
            {{ botName }}
          </p>
          <p class="text-sm font-semibold text-zinc-500 dark:text-zinc-400">
            Warna: {{ botColorOptions.find((botColorOption) => botColorOption.value === selectedBotColor)?.label }} ~ Penutup kepala: {{ selectedHeadwear }}
          </p>
          <UButton
            icon="i-lucide-lock"
            class="arena-tactile-button arena-tactile-button-secondary mt-4"
            @click="explainLockedBotName"
          >
            Buka Kunci
          </UButton>
          <p class="mt-2 text-center text-xs font-semibold text-zinc-500 dark:text-zinc-400">
            Nama bot terkunci. Cara membukanya belum diputuskan.
          </p>
        </div>
      </UCard>

      <!-- Bot Customization And Display Settings Card. -->
      <UCard class="arena-tactile-card lg:col-span-3">
        <template #header>
          <h2 class="font-display text-lg font-bold">
            Kustomisasi Bot
          </h2>
        </template>

        <!-- Bot Color Visual Picker. -->
        <p class="font-display text-base font-bold">
          Pilih warna bot
        </p>
        <div class="mt-3 grid grid-cols-2 gap-3 sm:grid-cols-4">
          <button
            v-for="botColorOption in botColorOptions"
            :key="botColorOption.value"
            type="button"
            class="arena-button-hover flex flex-col items-center gap-2 rounded-xl border-2 p-3 transition"
            :class="selectedBotColor === botColorOption.value ? 'border-emerald-600 ring-2 ring-emerald-500' : 'border-zinc-200 dark:border-zinc-700'"
            @click="selectedBotColor = botColorOption.value"
          >
            <span class="inline-block h-10 w-10 rounded-full border-2 border-zinc-300 dark:border-zinc-600" :style="{ backgroundColor: botColorOption.value }" />
            <span class="text-sm font-bold">{{ botColorOption.label }}</span>
          </button>
        </div>

        <!-- Headwear Visual Picker With A Small Bot Preview Per Option. -->
        <p class="mt-6 font-display text-base font-bold">
          Pilih penutup kepala
        </p>
        <div class="mt-3 grid grid-cols-2 gap-3 sm:grid-cols-4">
          <button
            v-for="headwearOption in availableHeadwearOptions"
            :key="headwearOption.value"
            type="button"
            class="arena-button-hover flex flex-col items-center gap-1 rounded-xl border-2 p-2 transition"
            :class="selectedHeadwear === headwearOption.value ? 'border-emerald-600 ring-2 ring-emerald-500' : 'border-zinc-200 dark:border-zinc-700'"
            @click="selectedHeadwear = headwearOption.value"
          >
            <span class="block w-14">
              <BotPreview :bot-color="selectedBotColor" :headwear="headwearOption.value" />
            </span>
            <span class="text-sm font-bold">{{ headwearOption.label }}</span>
          </button>
        </div>

        <!-- Display Mode Picker Wired To The Real Color Mode. -->
        <p class="mt-6 font-display text-base font-bold">
          Mode tampilan
        </p>
        <div class="mt-3 grid gap-3 sm:grid-cols-2">
          <UButton
            icon="i-lucide-sun"
            :class="displayMode === 'terang' ? 'arena-tactile-button arena-tactile-button-emerald w-full' : 'arena-tactile-button arena-tactile-button-secondary w-full'"
            @click="setDisplayMode('terang')"
          >
            Mode Terang (Taman Cahaya)
          </UButton>
          <UButton
            icon="i-lucide-moon"
            :class="displayMode === 'malam' ? 'arena-tactile-button arena-tactile-button-emerald w-full' : 'arena-tactile-button arena-tactile-button-secondary w-full'"
            @click="setDisplayMode('malam')"
          >
            Mode Malam (Tenang di Mata)
          </UButton>
        </div>

        <!-- Sound Switches. -->
        <div class="mt-6 space-y-3">
          <UFormField label="Efek Suara" help="Bunyi ketukan benar, ketukan salah, dan hadiah.">
            <div class="flex h-8 items-center rounded-md bg-default px-2.5 ring ring-inset ring-accented">
              <USwitch v-model="soundEffectsEnabled" size="sm" aria-label="Efek suara" />
            </div>
          </UFormField>
          <UFormField label="Audio Per Kata" help="Di referensi, audio per kata butuh internet. Di Murojaah audio sudah tersimpan lokal, jadi tetap bisa diputar offline.">
            <div class="flex h-8 items-center rounded-md bg-default px-2.5 ring ring-inset ring-accented">
              <USwitch v-model="wordAudioEnabled" size="sm" aria-label="Audio per kata" />
            </div>
          </UFormField>
        </div>

        <!-- Sync And Offline Download Actions With Honest Availability. -->
        <div class="mt-6 flex flex-wrap gap-3">
          <UButton icon="i-lucide-refresh-cw" class="arena-tactile-button arena-tactile-button-secondary" @click="syncNow">
            Sinkron Sekarang
          </UButton>
          <UButton icon="i-lucide-download" class="arena-tactile-button arena-tactile-button-secondary" @click="explainOfflineDownloadsUnavailable">
            Kelola Unduhan Offline
          </UButton>
        </div>
        <!-- App Install Button, Shown Only When The Browser Offers Installation. -->
        <div v-if="canInstall" class="mt-6">
          <UButton size="md" icon="i-lucide-download" class="arena-tactile-button arena-tactile-button-emerald w-full" @click="isInstallDialogOpen = true">
            Install Aplikasi
          </UButton>
        </div>
        <AppInstallDialog v-model="isInstallDialogOpen" />
        <div class="mt-4 flex flex-wrap items-center gap-3">
          <p class="text-sm font-semibold">
            Akun ~ {{ player?.email }}
          </p>
          <UButton size="md" icon="i-lucide-log-out" class="arena-tactile-button arena-tactile-button-secondary" @click="logOut">
            Keluar
          </UButton>
        </div>
        <p class="mt-3 text-xs font-semibold text-zinc-500 dark:text-zinc-400">
          Pengaturan tersimpan otomatis di server<span v-if="lastSavedAt"> ~ terakhir disimpan {{ lastSavedAt }}</span>.
        </p>
      </UCard>
    </div>
  </div>
</template>
