/* Save The Tap Log Of A Session That Is Still Being Played. */
export default defineEventHandler(async (event): Promise<{ saved: true }> => {
  await saveArenaProgress(getCurrentPlayer(event), validateSaveSessionRequest(await readBody<Record<string, unknown>>(event)))
  return { saved: true }
})
