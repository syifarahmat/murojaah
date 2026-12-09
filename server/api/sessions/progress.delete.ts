/* Discard The Unfinished Session, Used When The Player Starts Over. */
export default defineEventHandler((event): { discarded: true } => {
  discardArenaProgress(getCurrentPlayer(event).id, validateProgressQuery(getQuery(event)))
  return { discarded: true }
})
