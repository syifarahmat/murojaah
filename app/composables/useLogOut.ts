/* Log Out, Clear The Shared Player State, And Go Back To The Login Page Without Reloading. */
export function useLogOut() {
  return async function logOut() {
    await $fetch('/api/auth/logout', { method: 'POST' })
    clearNuxtData('player')
    await navigateTo('/login')
  }
}
