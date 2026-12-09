/* Only The Login Page Is Open To Visitors, Every Other Page Needs A Logged In Player. */
export default defineNuxtRouteMiddleware(async (to) => {
  const { data: player } = await useFetch<PlayerSnapshot>('/api/player', { key: 'player' })
  if (!player.value && to.path !== '/login') {
    return navigateTo('/login')
  }
  if (player.value && to.path === '/login') {
    return navigateTo('/')
  }
})
