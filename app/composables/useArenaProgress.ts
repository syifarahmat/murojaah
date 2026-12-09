/* Keeps The Unfinished Arena Session On The Server So Closing And Reopening Resumes It, Nothing Is Kept In The Browser. */
export function useArenaProgress(surahNumber: Ref<number>, mode: 'arrangeayah' | 'arrangemeaning', level: Ref<number>) {
  const SAVE_DELAY_MILLISECONDS = 400
  let saveTimer: ReturnType<typeof setTimeout> | null = null
  let pendingSave: { query: { surah: number, mode: string, level: number }, events: string } | null = null

  /* Resume State Of This Surah Mode And Level, Null When Nothing Is Saved Or The Request Fails. */
  async function fetchProgress(): Promise<ArenaProgress | null> {
    try {
      return await $fetch<ArenaProgress | null>('/api/sessions/progress', { query: { surah: surahNumber.value, mode, level: level.value } }) ?? null
    } catch {
      return null
    }
  }

  /* Send The Latest Tap Log Now, A Failure Is Ignored Because The Next Tap Sends A Longer Log. */
  async function flushProgress() {
    if (saveTimer) {
      clearTimeout(saveTimer)
      saveTimer = null
    }
    const save = pendingSave
    pendingSave = null
    if (!save) {
      return
    }
    try {
      await $fetch('/api/sessions/progress', { method: 'PUT', body: { ...save.query, events: save.events }, keepalive: true })
    } catch {
      /* The Log Is Append Only, So A Later Save Covers This One. */
    }
  }

  /* Save After A Short Pause So Rapid Taps Send One Request. */
  function scheduleProgressSave(events: string) {
    pendingSave = { query: { surah: surahNumber.value, mode, level: level.value }, events }
    if (saveTimer) {
      clearTimeout(saveTimer)
    }
    saveTimer = setTimeout(flushProgress, SAVE_DELAY_MILLISECONDS)
  }

  /* Forget Any Unsent Log, Used When The Session Ends Or Restarts. */
  function cancelProgressSave() {
    pendingSave = null
    if (saveTimer) {
      clearTimeout(saveTimer)
      saveTimer = null
    }
  }

  /* Delete The Saved Session On The Server So The Surah Starts Over. */
  async function discardProgress() {
    cancelProgressSave()
    await $fetch('/api/sessions/progress', { method: 'DELETE', query: { surah: surahNumber.value, mode, level: level.value } })
  }

  onMounted(() => window.addEventListener('pagehide', flushProgress))
  onBeforeUnmount(() => {
    window.removeEventListener('pagehide', flushProgress)
    flushProgress()
  })

  return { fetchProgress, scheduleProgressSave, cancelProgressSave, flushProgress, discardProgress }
}
