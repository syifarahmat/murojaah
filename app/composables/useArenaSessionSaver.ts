/* Saves A Finished Arena Session On The Server And Keeps The Server Result, Which Is The Only Trusted Score And Star Count. */
export function useArenaSessionSaver() {
  const { refreshPlayer } = usePlayer()
  const toast = useToast()
  const serverSessionResult = ref<SaveSessionResult | null>(null)

  async function saveSession(payload: { surah: number, mode: 'arrangeayah' | 'arrangemeaning', level: number, events: string }) {
    try {
      serverSessionResult.value = await $fetch<SaveSessionResult>('/api/sessions', { method: 'POST', body: payload })
      if (serverSessionResult.value.newCardKeys.length > 0) {
        toast.add({ title: 'Kartu hadiah baru terbuka', description: 'Lihat kartumu di halaman Koleksi Kartu Hadiah.', color: 'success', icon: 'i-lucide-gift' })
      }
    } catch (error) {
      toast.add({ title: 'Sesi belum tersimpan', description: (error as { statusMessage?: string }).statusMessage ?? 'Terjadi kesalahan saat menyimpan sesi', color: 'warning', icon: 'i-lucide-circle-alert' })
    } finally {
      await refreshPlayer()
    }
  }

  return { serverSessionResult, saveSession }
}
