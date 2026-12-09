/* Return Every Reward Card With Its Own Collected State, Taken From Saved Progress Only. */
export default defineEventHandler((event) => {
  const collectedKeys = new Set(buildPlayerSnapshot(getCurrentPlayer(event)).collectedCardKeys)
  return rewardCardDefinitions.map((cardDefinition) => ({ ...cardDefinition, isCollected: collectedKeys.has(cardDefinition.key) }))
})
