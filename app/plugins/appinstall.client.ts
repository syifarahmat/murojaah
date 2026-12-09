/* Register The Service Worker And Capture The Browser Install Prompt At Startup. */
import { setupAppInstallListeners } from '~/composables/useAppInstall'

export default defineNuxtPlugin(() => {
  if ('serviceWorker' in navigator) {
    navigator.serviceWorker.register('/sw.js').catch(() => {
      /* Service Worker Registration Failure Leaves The App Working Normally Without Install Support. */
    })
  }
  setupAppInstallListeners()
})
