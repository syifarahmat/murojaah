/* Guest Pages Are The Only Pages Open To Visitors, Every Other Page Needs A Logged In Player. */
const GUEST_PATH_LIST = ['/login', '/register']

export default defineNuxtRouteMiddleware(async (to) => {
  const { data: player } = await useFetch<PlayerSnapshot>('/api/player', { key: 'player' })
  const isGuestPath = GUEST_PATH_LIST.includes(to.path)
  if (!player.value && !isGuestPath) {
    return navigateTo('/login')
  }
  if (player.value && isGuestPath) {
    return navigateTo('/')
  }
})
