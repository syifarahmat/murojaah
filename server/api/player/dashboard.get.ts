/* Return The Dashboard Figures Of The Current Player, Computed From Saved Sessions On The Server. */
export default defineEventHandler((event): PlayerDashboard => buildPlayerDashboard(getCurrentPlayer(event).id))
