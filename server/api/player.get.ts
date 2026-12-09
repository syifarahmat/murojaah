/* Return The Current Device Player, The Single Source Of Truth For Stars, Lives, And Streak. */
export default defineEventHandler((event): PlayerSnapshot => buildPlayerSnapshot(getCurrentPlayer(event)))
