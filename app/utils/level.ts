/* Level Words Used In Arena URLs, One English Word Per Difficulty Level. */
export const LEVEL_WORD_BY_NUMBER: Record<number, string> = {
  1: 'beginner',
  2: 'intermediate',
  3: 'advanced'
}

/* Level Numbers By URL Word, Used To Parse The Level Query Parameter. */
export const LEVEL_NUMBER_BY_WORD: Record<string, number> = {
  beginner: 1,
  intermediate: 2,
  advanced: 3
}

/* Parse The Level Query Value, Only English Words Are Accepted. */
export function parseLevelQuery(levelQuery: string | (string | null)[] | null | undefined): number {
  if (typeof levelQuery !== 'string') {
    return 1
  }
  return LEVEL_NUMBER_BY_WORD[levelQuery.toLowerCase()] ?? 1
}
