<script setup lang="ts">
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

/* Local Storage Keys For The Bot And Sound Settings. */
const storageKeyBotColor = 'murojaah.bot.warna'
const storageKeyHeadwear = 'murojaah.bot.penutup'
const storageKeySoundEffects = 'murojaah.pengaturan.sfx'
const storageKeyWordAudio = 'murojaah.pengaturan.audioPerKata'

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

/* Read A Stored Value Only When It Matches One Of The Allowed Options. */
function readStoredOption(storageKey: string, allowedValues: string[], fallbackValue: string): string {
  const storedValue = window.localStorage.getItem(storageKey)
  if (storedValue !== null && allowedValues.includes(storedValue)) {
    return storedValue
  }
  return fallbackValue
}

/* Load The Locally Stored Settings After Mount, Server Rendering Has No Local Storage. */
onMounted(() => {
  selectedBotColor.value = readStoredOption(storageKeyBotColor, botColorOptions.map((botColorOption) => botColorOption.value), selectedBotColor.value)
  selectedHeadwear.value = readStoredOption(storageKeyHeadwear, headwearOptions.map((headwearOption) => headwearOption.value), selectedHeadwear.value)
  soundEffectsEnabled.value = window.localStorage.getItem(storageKeySoundEffects) !== 'false'
  wordAudioEnabled.value = window.localStorage.getItem(storageKeyWordAudio) !== 'false'
})

/* Persist Every Setting Locally And Stamp The Save Time. */
function saveSettingsLocally() {
  window.localStorage.setItem(storageKeyBotColor, selectedBotColor.value)
  window.localStorage.setItem(storageKeyHeadwear, selectedHeadwear.value)
  window.localStorage.setItem(storageKeySoundEffects, String(soundEffectsEnabled.value))
  window.localStorage.setItem(storageKeyWordAudio, String(wordAudioEnabled.value))
  lastSavedAt.value = new Date().toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' })
}

/* Save Automatically Whenever Any Setting Changes. */
watch([selectedBotColor, selectedHeadwear, soundEffectsEnabled, wordAudioEnabled], saveSettingsLocally)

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

/* Explain Honestly That Sync Needs An Account, Which Does Not Exist Yet. */
function explainSyncUnavailable() {
  toast.add({
    title: 'Sinkronisasi belum tersedia',
    description: 'Sinkronisasi butuh akun, dan akun belum ada. Progres hanya tersimpan di perangkat ini.',
    color: 'warning',
    icon: 'i-lucide-cloud-off'
  })
}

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
            v-for="headwearOption in headwearOptions"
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
          <UButton icon="i-lucide-refresh-cw" class="arena-tactile-button arena-tactile-button-secondary" @click="explainSyncUnavailable">
            Sinkron Sekarang
          </UButton>
          <UButton icon="i-lucide-download" class="arena-tactile-button arena-tactile-button-secondary" @click="explainOfflineDownloadsUnavailable">
            Kelola Unduhan Offline
          </UButton>
        </div>
        <p class="mt-3 text-xs font-semibold text-zinc-500 dark:text-zinc-400">
          Pengaturan tersimpan otomatis di perangkat ini<span v-if="lastSavedAt"> ~ terakhir disimpan {{ lastSavedAt }}</span>.
        </p>
      </UCard>
    </div>
  </div>
</template>
