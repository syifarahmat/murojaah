/* Star Exchange Product Served By The Shop, Priced In Stars Only. */
export interface StarExchangeProduct {
  key: string
  name: string
  starCost: number
}

export const starExchangeProducts: StarExchangeProduct[] = [
  { key: 'fulllives', name: 'Isi Penuh Nyawa', starCost: 150 },
  { key: 'streakfreeze', name: 'Bekukan Istiqomah', starCost: 250 },
  { key: 'hintpack', name: 'Paket 5x Petunjuk Kata', starCost: 80 },
  { key: 'goldencap', name: 'Peci Emas', starCost: 100 },
  { key: 'coolglasses', name: 'Kacamata Keren', starCost: 120 }
]

/* Extra Hints Granted By One Hint Pack. */
export const HINTS_PER_HINT_PACK = 5
