/* Format Active Play Time Given In Seconds As Indonesian Text, Seconds Under A Minute, Minutes Under An Hour, Then Hours And Minutes. */
export function formatPlayDuration(totalSeconds: number): string {
  if (totalSeconds < 60) {
    return `${totalSeconds} detik`
  }
  const totalMinutes = Math.floor(totalSeconds / 60)
  if (totalMinutes < 60) {
    return `${totalMinutes} menit`
  }
  const minutesRemainder = totalMinutes % 60
  return minutesRemainder === 0 ? `${Math.floor(totalMinutes / 60)} jam` : `${Math.floor(totalMinutes / 60)} jam ${minutesRemainder} menit`
}
