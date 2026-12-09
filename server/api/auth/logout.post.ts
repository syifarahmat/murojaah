/* Log Out By Dropping The Cookie, The Account Keeps Its Progress. */
export default defineEventHandler((event): { loggedOut: true } => {
  deleteCookie(event, PLAYER_COOKIE_NAME, { path: '/' })
  return { loggedOut: true }
})
