/* Save One Finished Or Failed Arena Session, Score, Stars, And Lives Are Computed Here, Never Trusted From The Client. */
export default defineEventHandler(async (event): Promise<SaveSessionResult> => {
  const request = validateSaveSessionRequest(await readBody<Record<string, unknown>>(event))
  return await saveArenaSession(getCurrentPlayer(event), request)
})
