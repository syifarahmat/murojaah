/* Browser Install Prompt Event Shape, Provided By The Before Install Prompt Event. */
export interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed' }>
}

/* Deferred Install Prompt Shared By The Startup Plugin And The Install Button. */
const deferredInstallPrompt = ref<BeforeInstallPromptEvent | null>(null)

/* Whether The Browser Has Offered Installation For This Visit. */
const installPromptOffered = ref(false)

/* Attach The Browser Install Listeners Once, Called By The App Install Plugin At Startup. */
export function setupAppInstallListeners(): void {
  window.addEventListener('beforeinstallprompt', (installEvent) => {
    installEvent.preventDefault()
    deferredInstallPrompt.value = installEvent as BeforeInstallPromptEvent
    installPromptOffered.value = true
  })
  window.addEventListener('appinstalled', () => {
    deferredInstallPrompt.value = null
    installPromptOffered.value = false
  })
}

/* App Install State And Actions For The Install Button And Dialog. */
export function useAppInstall() {
  /* The App Is Already Installed When Opened In Standalone Display Mode. */
  const isInstalled = computed(() => {
    if (!import.meta.client) {
      return false
    }
    return window.matchMedia('(display-mode: standalone)').matches || (navigator as Navigator & { standalone?: boolean }).standalone === true
  })
  /* The Install Button Appears Only When The Browser Offered Installation And The App Is Not Installed Yet. */
  const canInstall = computed(() => installPromptOffered.value && !isInstalled.value)
  /* Show The Browser Install Prompt And Clear The Deferred Event After The User Chooses. */
  async function promptInstall(): Promise<'accepted' | 'dismissed' | 'unavailable'> {
    const deferredPrompt = deferredInstallPrompt.value
    if (!deferredPrompt) {
      return 'unavailable'
    }
    await deferredPrompt.prompt()
    const choice = await deferredPrompt.userChoice
    deferredInstallPrompt.value = null
    installPromptOffered.value = false
    return choice.outcome
  }
  return { canInstall, isInstalled, promptInstall }
}
