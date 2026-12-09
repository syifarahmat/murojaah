/* Shared Player State For Header, Arena, Shop, And Profile, Already Loaded By The Auth Middleware Under The Same Key. */
export function usePlayer() {
  const { data: player, refresh: refreshPlayer } = useFetch<PlayerSnapshot>('/api/player', { key: 'player' })

  /* Replace The Shared State With A Snapshot Returned By A Write Endpoint, Avoiding An Extra Request. */
  function applyPlayerSnapshot(snapshot: PlayerSnapshot) {
    player.value = snapshot
  }

  return { player, refreshPlayer, applyPlayerSnapshot }
}
