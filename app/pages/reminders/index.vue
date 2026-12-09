<script setup lang="ts">
usePageMeta('Pengingat', 'Atur waktu pengingat murojaah harian setelah salat.')
/* Reminder Time Option With A Prayer Time Label And A Clock Time. */
interface ReminderOption {
  label: string
  time: string
}

/* Four Reminder Times From The Product Specification. */
const reminderOptions: ReminderOption[] = [
  { label: 'Ba\'da Subuh', time: '05:30' },
  { label: 'Ba\'da Dzuhur', time: '12:30' },
  { label: 'Ba\'da Ashar', time: '15:30' },
  { label: 'Ba\'da Maghrib', time: '18:30' }
]

/* Reminder Switches, Mirroring The Reference Where Maghrib Is Active. */
const reminderEnabledByTime = ref<Record<string, boolean>>({
  '05:30': false,
  '12:30': false,
  '15:30': false,
  '18:30': true
})

const toast = useToast()

/* Shared Player State, Reminder Choices Are Saved On The Server For This Device. */
const { player, applyPlayerSnapshot } = usePlayer()

/* Copy The Saved Reminder Switches Into The Form Once They Arrive. */
watch(player, (loadedPlayer) => {
  if (loadedPlayer) {
    reminderEnabledByTime.value = { ...loadedPlayer.reminders }
  }
}, { immediate: true })

/* Persist The Reminder Switches To The Server. */
async function saveReminders() {
  applyPlayerSnapshot(await $fetch<PlayerSnapshot>('/api/player', { method: 'PATCH', body: { reminders: reminderEnabledByTime.value } }))
}

/* Confirm That The Reminders Are Saved Locally, Without Claiming Notifications Work. */
async function confirmRemindersSaved() {
  await saveReminders()
  toast.add({
    title: 'Pengingat tersimpan',
    description: 'Pilihan waktu tersimpan di perangkat ini. Notifikasi sungguhan belum dibuat, jadi pengingat belum akan berbunyi.',
    color: 'success',
    icon: 'i-lucide-bell-check'
  })
}
</script>

<template>
  <div>
    <!-- Reminders Heading. -->
    <div class="mb-6">
      <h1 class="font-display text-3xl font-bold">
        Pengingat
      </h1>
      <p class="mt-1 text-sm font-semibold text-zinc-500 dark:text-zinc-400">
        Pilih waktu murojaah harianmu. Aktifkan waktu yang kamu mau, lalu simpan.
      </p>
    </div>

    <!-- Honest Note That Real Notifications Do Not Exist Yet. -->
    <UAlert
      color="warning"
      variant="subtle"
      icon="i-lucide-bell-off"
      title="Notifikasi belum dibuat"
      description="Pilihan waktu di bawah ini tersimpan di perangkat ini, tetapi notifikasi sungguhan belum dibuat, jadi pengingat belum akan berbunyi di waktu yang dipilih."
      class="mb-6"
    />

    <!-- One Card Per Reminder Time With Its Own Toggle. -->
    <div class="grid gap-4 sm:grid-cols-2">
      <UCard
        v-for="reminderOption in reminderOptions"
        :key="reminderOption.time"
        class="arena-tactile-card"
      >
        <div class="flex items-center justify-between gap-3">
          <div class="flex items-center gap-3">
            <span class="inline-flex h-11 w-11 items-center justify-center rounded-xl bg-emerald-100 text-emerald-700 dark:bg-emerald-900 dark:text-emerald-300">
              <UIcon name="i-lucide-bell" class="text-xl" />
            </span>
            <div>
              <p class="font-display text-lg font-bold">
                {{ reminderOption.label }}
              </p>
              <p class="font-mono text-sm font-bold text-zinc-500 tabular-nums dark:text-zinc-400">
                {{ reminderOption.time }}
              </p>
            </div>
          </div>
          <div class="flex h-8 items-center rounded-md bg-default px-2.5 ring ring-inset ring-accented">
            <USwitch
              v-model="reminderEnabledByTime[reminderOption.time]"
              size="sm"
              :aria-label="`Pengingat ${reminderOption.label} pukul ${reminderOption.time}`"
            />
          </div>
        </div>
        <p class="mt-3 text-sm font-semibold text-zinc-500 dark:text-zinc-400">
          {{ reminderEnabledByTime[reminderOption.time] ? 'Aktif. Pengingat ini tersimpan di perangkat ini.' : 'Tidak aktif.' }}
        </p>
      </UCard>
    </div>

    <!-- Save Button Confirms The Local Save. -->
    <div class="mt-6">
      <UButton icon="i-lucide-save" class="arena-tactile-button arena-tactile-button-emerald" @click="confirmRemindersSaved">
        Simpan Pengingat
      </UButton>
    </div>
  </div>
</template>
