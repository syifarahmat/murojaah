/* Resume State Of The Unfinished Session For One Surah Mode And Level, Null When Nothing Is Saved. */
export default defineEventHandler(async (event): Promise<ArenaProgress | null> => {
  return await loadArenaProgress(getCurrentPlayer(event), validateProgressQuery(getQuery(event)))
})
