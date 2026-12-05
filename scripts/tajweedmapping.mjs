// Shared Tajweed Mapping For Murojaah Quran Data.
//
// Source: Quran.com API v4, endpoint
// `quran/verses/uthmani_tajweed?chapter_number={n}&per_page=300`,
// field `text_uthmani_tajweed`. The markup wraps letter runs in
// `<tajweed class={rule}>...</tajweed>` tags and ends each ayah with
// `<span class=end>{ayah_number}</span>` (the ayah number, dropped).
// Tags may nest: a silent letter tag may sit inside a madda tag, so
// the markup is parsed with a class stack, never with one regex.
//
// The tajweed endpoint and the words endpoint (`verses/by_chapter`)
// spell the same Uthmani text with different conventions for a few
// marks and letters. The differences below are proven upstream
// variants, not data errors, and the alignment below treats them as
// equal so the stored word text stays canonical:
//   - Small meem marks (U+06ED, U+06E2, iqlab) exist in the words
//     text but not in the tajweed text.
//   - The silent alef mark is a sukun (U+0652) in the tajweed text
//     and a small high mark (U+06DF, U+06E0) in the words text.
//   - Superscript alef is U+0672 in the tajweed text and U+0670 in
//     the words text; dotless beh (U+066E) stands for alef maksura.
//   - Tatweel plus hamza above plus alef spells the same hamza on
//     alef that the words text writes precomposed (U+0623), and
//     tatweel plus superscript alef spells alef maksura plus
//     superscript alef.
//   - A pause mark is glued with ZWNJ (U+200C) in the tajweed text
//     and with a space in the words text; rub el hizb (U+06DE) and
//     the sajdah mark (U+06E9) are separate tokens in the tajweed
//     text and glued to a word in the words text.
//
// Mapping strategy: split the tajweed text into word tokens, then
// greedily merge tokens until their canonical form equals the
// stored word, then transfer each tajweed letter class onto the
// matching stored letter. A word that cannot be aligned stays
// plain (no `tajweed` field) and is reported, never stored wrong.

/* Tajweed Rule Class Names Seen In The Quran.com Markup. */
export const TAJWEED_CLASS_NAMES = new Set([
  'ham_wasl',
  'laam_shamsiyah',
  'slnt',
  'madda_normal',
  'madda_permissible',
  'madda_obligatory',
  'madda_necessary',
  'qalaqah',
  'ikhafa',
  'ikhafa_shafawi',
  'idgham_shafawi',
  'idgham_ghunnah',
  'idgham_wo_ghunnah',
  'idgham_mutajanisayn',
  'idgham_mutaqaribayn',
  'iqlab',
  'ghunnah'
])

const TAJWEED_OPEN_TAG_PATTERN = /^<tajweed class=["']?([a-z_]+)["']?>/
const TAJWEED_CLOSE_TAG_PATTERN = /^<\/tajweed>/
const END_SPAN_OPEN_TAG_PATTERN = /^<span class=end>/
const ANY_TAG_PATTERN = /^<[^>]*>/
const OPENING_ANGLE_CHARACTER = '<'
const CLOSING_ANGLE_CHARACTER = '>'
const SPACE_CHARACTER = ' '
const ZERO_WIDTH_NON_JOINER = '\u200C'
const TATWEEL_CHARACTER = 'ـ'
const HAMZA_ABOVE_CHARACTER = 'ٔ'
const ALEF_CHARACTER = 'ا'
const ALEF_WITH_HAMZA_ABOVE_CHARACTER = 'أ'
const SUPERSCRIPT_ALEF_CHARACTER = 'ٰ'
const SUPERSCRIPT_ALEF_VARIANT_CHARACTER = 'ٲ'
const DOTLESS_BEH_CHARACTER = 'ٮ'
const ALEF_MAKSURA_CHARACTER = 'ى'
const SUKUN_CHARACTER = 'ْ'
const SMALL_HIGH_SILENT_ALEF_CHARACTER = '۟'
const SMALL_HIGH_SILENT_ALEF_VARIANT_CHARACTER = '۠'
const SMALL_LOW_MEEM_CHARACTER = 'ۭ'
const SMALL_HIGH_MEEM_CHARACTER = 'ۢ'
const SMALL_HIGH_ROUNDED_ZERO_CHARACTER = '۬'
const PAUSE_MARK_CODE_POINTS = new Set([
  0x06d6, 0x06d7, 0x06d8, 0x06d9, 0x06da, 0x06db, 0x06dc, 0x06dd, 0x06de, 0x06e9
])
const FORMATTING_MARK_CODE_POINTS = new Set([0x061c, 0x200e, 0x200f])
const SHADDA_CHARACTER = 'ّ'
const FATHATAN_CHARACTER = 'ً'
const DAMMATAN_CHARACTER = 'ٌ'
const KASRATAN_CHARACTER = 'ٍ'
const FATHA_CHARACTER = 'َ'
const DAMMA_CHARACTER = 'ُ'
const KASRA_CHARACTER = 'ِ'

/* Canonical Order Of Arabic Combining Marks, Taken From The NFC
   Ordering Of One Base Letter Followed By Every Mark. Both Quran.com
   Endpoints Write The Same Word With Different Mark Orders Inside
   One Letter (Shadda Before Or After The Vowel), So The Canonical
   Form Sorts Each Run Of Marks By This Rank And Both Sides Converge. */
const TAJWEED_MARK_RANK_BY_CODE_POINT = new Map([
  [0x6ed, 0], [0x6ea, 1], [0x6ec, 2], [0x6eb, 3], [0x6e9, 4], [0x6e8, 5],
  [0x6e7, 6], [0x6e6, 7], [0x6e5, 8], [0x6e3, 9], [0x6e4, 10], [0x6e2, 11],
  [0x6e1, 12], [0x6e0, 13], [0x6df, 14], [0x6de, 15], [0x6dd, 16],
  [0x64b, 17], [0x64c, 18], [0x64d, 19], [0x64e, 20], [0x64f, 21],
  [0x650, 22], [0x651, 23], [0x652, 24], [0x670, 25], [0x655, 26],
  [0x6dc, 27], [0x6db, 28], [0x6da, 29], [0x6d9, 30], [0x6d8, 31],
  [0x6d7, 32], [0x6d6, 33], [0x654, 34], [0x653, 35]
])
const DEFAULT_TAJWEED_MARK_RANK = 100
const WAW_CHARACTER = 'و'
const YEH_CHARACTER = 'ي'
const ALEF_WITH_MADDA_ABOVE_CHARACTER = 'آ'
const ALEF_WITH_HAMZA_BELOW_CHARACTER = 'إ'
const WAW_WITH_HAMZA_ABOVE_CHARACTER = 'ؤ'
const YEH_WITH_HAMZA_ABOVE_CHARACTER = 'ئ'
const HAMZA_BELOW_CHARACTER = 'ٕ'
const MADDAH_ABOVE_CHARACTER = 'ٓ'

/* Parse Tajweed Markup Into Ordered Segments, Nested Tags Resolved By A Class Stack. */
export function parseTajweedMarkup(markup) {
  const segments = []
  const unknownTags = []
  const classStack = []
  let cursor = 0
  const pushSegmentText = (text) => {
    /* Upstream Markup Sometimes Carries A Stray Angle Bracket Inside A Word, Which Is Never A Real Letter. */
    const cleanedText = text.replaceAll(OPENING_ANGLE_CHARACTER, '').replaceAll(CLOSING_ANGLE_CHARACTER, '')
    if (cleanedText.length === 0) {
      return
    }
    const cleanedTextValue = cleanedText
    const currentClass = classStack.length > 0 ? classStack[classStack.length - 1] : null
    const lastSegment = segments[segments.length - 1]
    if (lastSegment && lastSegment.tajweedClass === currentClass) {
      lastSegment.text += cleanedTextValue
      return
    }
    segments.push({ text: cleanedTextValue, tajweedClass: currentClass })
  }
  while (cursor < markup.length) {
    const rest = markup.slice(cursor)
    const openMatch = rest.match(TAJWEED_OPEN_TAG_PATTERN)
    if (openMatch) {
      classStack.push(openMatch[1])
      cursor += openMatch[0].length
      continue
    }
    if (TAJWEED_CLOSE_TAG_PATTERN.test(rest)) {
      if (classStack.length === 0) {
        unknownTags.push('stray </tajweed>')
      } else {
        classStack.pop()
      }
      cursor += '</tajweed>'.length
      continue
    }
    if (END_SPAN_OPEN_TAG_PATTERN.test(rest)) {
      const closeIndex = rest.indexOf('</span>')
      if (closeIndex === -1) {
        unknownTags.push('unclosed <span class=end>')
        break
      }
      cursor += closeIndex + '</span>'.length
      continue
    }
    const anyTagMatch = rest.match(ANY_TAG_PATTERN)
    if (anyTagMatch) {
      unknownTags.push(anyTagMatch[0])
      cursor += anyTagMatch[0].length
      continue
    }
    const nextTagIndex = rest.indexOf('<')
    const textEnd = nextTagIndex === -1 ? rest.length : nextTagIndex
    pushSegmentText(rest.slice(0, textEnd))
    cursor += textEnd
  }
  return { segments, unknownTags }
}

/* Split Parsed Segments Into Word Tokens At Spaces And Zero Width Non Joiners. */
export function splitTajweedSegmentsIntoTokens(segments) {
  const tokens = []
  let currentToken = []
  const flushToken = () => {
    if (currentToken.length > 0) {
      tokens.push(currentToken)
      currentToken = []
    }
  }
  for (const segment of segments) {
    const parts = segment.text.split(new RegExp(`[${SPACE_CHARACTER}${ZERO_WIDTH_NON_JOINER}]`))
    for (let partIndex = 0; partIndex < parts.length; partIndex++) {
      if (partIndex > 0) {
        flushToken()
      }
      const part = parts[partIndex]
      if (part.length > 0) {
        currentToken.push({ text: part, tajweedClass: segment.tajweedClass })
      }
    }
  }
  flushToken()
  return tokens
}

/* Canonical Form Of One Character List, With Multi Character Spellings Unified. */
function canonicalizeCharacterList(characterList) {
  const canonicalEntries = []
  const droppedSourceIndexes = []
  let characterIndex = 0
  const pushCanonical = (canonical, sourceIndexes) => {
    canonicalEntries.push({ canonical, sourceIndexes })
  }
  const pushPendingMarksWithoutMeem = (markIndexes) => {
    let highMeemPresent = false
    let lowMeemPresent = false
    for (const markIndex of markIndexes) {
      const markCharacter = characterList[markIndex].character
      if (markCharacter === SMALL_HIGH_MEEM_CHARACTER) {
        highMeemPresent = true
      }
      if (markCharacter === SMALL_LOW_MEEM_CHARACTER) {
        lowMeemPresent = true
      }
    }
    for (const markIndex of markIndexes) {
      const markCharacter = characterList[markIndex].character
      if (markCharacter === SMALL_LOW_MEEM_CHARACTER || markCharacter === SMALL_HIGH_MEEM_CHARACTER) {
        droppedSourceIndexes.push(markIndex)
        continue
      }
      if (
        markCharacter === FATHATAN_CHARACTER ||
        markCharacter === DAMMATAN_CHARACTER ||
        markCharacter === KASRATAN_CHARACTER
      ) {
        /* A Tanwin Before A Small Meem On The Same Side Is Written As A Single Vowel. */
        const convertPendingTanwin =
          (highMeemPresent && markCharacter !== KASRATAN_CHARACTER) ||
          (lowMeemPresent && markCharacter === KASRATAN_CHARACTER)
        const pendingVowelCharacter = convertPendingTanwin
          ? markCharacter === FATHATAN_CHARACTER
            ? FATHA_CHARACTER
            : markCharacter === DAMMATAN_CHARACTER
              ? DAMMA_CHARACTER
              : KASRA_CHARACTER
          : markCharacter
        pushCanonical(pendingVowelCharacter, [markIndex])
        continue
      }
      pushCanonical(markCharacter, [markIndex])
    }
  }
  while (characterIndex < characterList.length) {
    const currentCharacter = characterList[characterIndex].character
    const nextCharacter = characterList[characterIndex + 1]?.character ?? null
    if (currentCharacter === SPACE_CHARACTER || currentCharacter === ZERO_WIDTH_NON_JOINER) {
      droppedSourceIndexes.push(characterIndex)
      characterIndex += 1
      continue
    }
    if (currentCharacter === TATWEEL_CHARACTER && nextCharacter === TATWEEL_CHARACTER) {
      /* A Run Of Tatweel Is Only A Longer Kashida, So Keep One Of Them. */
      droppedSourceIndexes.push(characterIndex)
      characterIndex += 1
      continue
    }
    if (currentCharacter === TATWEEL_CHARACTER && nextCharacter === ALEF_CHARACTER) {
      /* A Tatweel Directly Before An Alef Is Only A Presentational Extender. */
      droppedSourceIndexes.push(characterIndex)
      characterIndex += 1
      continue
    }
    if (
      currentCharacter === FATHA_CHARACTER ||
      currentCharacter === DAMMA_CHARACTER ||
      currentCharacter === KASRA_CHARACTER
    ) {
      /* One Endpoint Writes A Vowel Before The Alef And The Other After
         It, And The Shadda Sits On Either Side Of The Vowel, So Both
         Spellings Share One Canonical Form. */
      let vowelLookaheadIndex = characterIndex + 1
      const skippedShaddaIndexes = []
      while (
        vowelLookaheadIndex < characterList.length &&
        (characterList[vowelLookaheadIndex].character === SMALL_LOW_MEEM_CHARACTER ||
          characterList[vowelLookaheadIndex].character === SMALL_HIGH_MEEM_CHARACTER ||
          characterList[vowelLookaheadIndex].character === SHADDA_CHARACTER)
      ) {
        if (characterList[vowelLookaheadIndex].character === SHADDA_CHARACTER) {
          skippedShaddaIndexes.push(vowelLookaheadIndex)
        }
        vowelLookaheadIndex += 1
      }
      const alefCandidateCharacter = characterList[vowelLookaheadIndex]?.character ?? null
      const characterAfterAlefCandidate = characterList[vowelLookaheadIndex + 1]?.character ?? null
      let alefFormCharacter = null
      let alefFormSourceIndexes = [vowelLookaheadIndex]
      let alefFormEndIndex = vowelLookaheadIndex
      if (alefCandidateCharacter === ALEF_WITH_MADDA_ABOVE_CHARACTER) {
        alefFormCharacter = ALEF_WITH_MADDA_ABOVE_CHARACTER
      } else if (
        alefCandidateCharacter === ALEF_CHARACTER &&
        characterAfterAlefCandidate !== HAMZA_ABOVE_CHARACTER &&
        characterAfterAlefCandidate !== HAMZA_BELOW_CHARACTER
      ) {
        if (characterAfterAlefCandidate === MADDAH_ABOVE_CHARACTER) {
          alefFormCharacter = ALEF_WITH_MADDA_ABOVE_CHARACTER
          alefFormSourceIndexes = [vowelLookaheadIndex, vowelLookaheadIndex + 1]
          alefFormEndIndex = vowelLookaheadIndex + 1
        } else {
          alefFormCharacter = ALEF_CHARACTER
        }
      }
      if (alefFormCharacter !== null) {
        const lastEntryBeforeAlef = canonicalEntries[canonicalEntries.length - 1]
        const shaddaBeforeVowel =
          lastEntryBeforeAlef && lastEntryBeforeAlef.canonical === SHADDA_CHARACTER
            ? canonicalEntries.pop()
            : null
        pushCanonical(alefFormCharacter, alefFormSourceIndexes)
        if (shaddaBeforeVowel) {
          canonicalEntries.push(shaddaBeforeVowel)
        }
        for (const skippedShaddaIndex of skippedShaddaIndexes) {
          pushCanonical(SHADDA_CHARACTER, [skippedShaddaIndex])
        }
        pushCanonical(currentCharacter, [characterIndex])
        for (let skippedIndex = characterIndex + 1; skippedIndex < vowelLookaheadIndex; skippedIndex++) {
          if (!skippedShaddaIndexes.includes(skippedIndex)) {
            droppedSourceIndexes.push(skippedIndex)
          }
        }
        characterIndex = alefFormEndIndex + 1
        continue
      }
    }
    if (
      currentCharacter === FATHATAN_CHARACTER ||
      currentCharacter === DAMMATAN_CHARACTER ||
      currentCharacter === KASRATAN_CHARACTER
    ) {
      /* One Endpoint Writes Tanwin Before The Alef And The Other After It,
         And A Tanwin Before A Small Meem Is Written As A Single Vowel
         Only When The Meem Sits On The Same Side As The Tanwin: A High
         Meem After Fathatan Or Dammatan, Or A Low Meem After Kasratan. */
      let lookaheadIndex = characterIndex + 1
      let highMeemFound = false
      let lowMeemFound = false
      while (
        lookaheadIndex < characterList.length &&
        (characterList[lookaheadIndex].character === SMALL_LOW_MEEM_CHARACTER ||
          characterList[lookaheadIndex].character === SMALL_HIGH_MEEM_CHARACTER)
      ) {
        if (characterList[lookaheadIndex].character === SMALL_HIGH_MEEM_CHARACTER) {
          highMeemFound = true
        } else {
          lowMeemFound = true
        }
        lookaheadIndex += 1
      }
      const nextNonMeemCharacter = characterList[lookaheadIndex]?.character ?? null
      const singleVowelCharacter =
        currentCharacter === FATHATAN_CHARACTER
          ? FATHA_CHARACTER
          : currentCharacter === DAMMATAN_CHARACTER
            ? DAMMA_CHARACTER
            : KASRA_CHARACTER
      const convertToSingleVowel =
        (highMeemFound && currentCharacter !== KASRATAN_CHARACTER) ||
        (lowMeemFound && currentCharacter === KASRATAN_CHARACTER)
      if (nextNonMeemCharacter === ALEF_CHARACTER) {
        if (convertToSingleVowel) {
          const lastEntryBeforeConvert = canonicalEntries[canonicalEntries.length - 1]
          const shaddaBeforeConvert =
            lastEntryBeforeConvert && lastEntryBeforeConvert.canonical === SHADDA_CHARACTER
              ? canonicalEntries.pop()
              : null
          pushCanonical(ALEF_CHARACTER, [lookaheadIndex])
          if (shaddaBeforeConvert) {
            canonicalEntries.push(shaddaBeforeConvert)
          }
          pushCanonical(singleVowelCharacter, [characterIndex])
        } else {
          const lastEntry = canonicalEntries[canonicalEntries.length - 1]
          const shaddaEntry = lastEntry && lastEntry.canonical === SHADDA_CHARACTER
            ? canonicalEntries.pop()
            : null
          pushCanonical(ALEF_CHARACTER, [lookaheadIndex])
          if (shaddaEntry) {
            canonicalEntries.push(shaddaEntry)
          }
          pushCanonical(currentCharacter, [characterIndex])
        }
        for (let skippedIndex = characterIndex + 1; skippedIndex < lookaheadIndex; skippedIndex++) {
          droppedSourceIndexes.push(skippedIndex)
        }
        characterIndex = lookaheadIndex + 1
        continue
      }
      if (convertToSingleVowel) {
        pushCanonical(singleVowelCharacter, [characterIndex])
        for (let skippedIndex = characterIndex + 1; skippedIndex < lookaheadIndex; skippedIndex++) {
          droppedSourceIndexes.push(skippedIndex)
        }
        characterIndex = lookaheadIndex
        continue
      }
    }
    if (currentCharacter === SMALL_HIGH_ROUNDED_ZERO_CHARACTER) {
      /* A Small High Rounded Zero After A Tanwin Is A Nasalisation
         Marker And Falls Away, Elsewhere It Marks A Silent Alef. */
      const previousCharacter = characterList[characterIndex - 1]?.character ?? null
      if (
        previousCharacter === FATHATAN_CHARACTER ||
        previousCharacter === DAMMATAN_CHARACTER ||
        previousCharacter === KASRATAN_CHARACTER
      ) {
        droppedSourceIndexes.push(characterIndex)
      } else {
        pushCanonical(SUKUN_CHARACTER, [characterIndex])
      }
      characterIndex += 1
      continue
    }
    if (
      currentCharacter === SMALL_LOW_MEEM_CHARACTER ||
      currentCharacter === SMALL_HIGH_MEEM_CHARACTER ||
      PAUSE_MARK_CODE_POINTS.has(currentCharacter.codePointAt(0)) ||
      FORMATTING_MARK_CODE_POINTS.has(currentCharacter.codePointAt(0))
    ) {
      droppedSourceIndexes.push(characterIndex)
      characterIndex += 1
      continue
    }
    if (currentCharacter === TATWEEL_CHARACTER && nextCharacter === HAMZA_ABOVE_CHARACTER) {
      /* Tatweel Plus Hamza Above Spells A Hamza Whose Seat Is The Next
         Base Letter: An Alef Seat Is Written Out And Merges Into The
         Precomposed Alef, While A Waw Or Yeh Seat Is Only Implied By
         The Tatweel And The Following Letter Is A Separate Long Vowel. */
      let lookaheadIndex = characterIndex + 2
      const pendingMarkIndexes = []
      const skippedTatweelIndexes = []
      while (lookaheadIndex < characterList.length) {
        const lookaheadCharacter = characterList[lookaheadIndex].character
        if (isCombiningMarkCharacter(lookaheadCharacter)) {
          pendingMarkIndexes.push(lookaheadIndex)
          lookaheadIndex += 1
          continue
        }
        if (
          lookaheadCharacter === TATWEEL_CHARACTER &&
          characterList[lookaheadIndex + 1]?.character !== SUPERSCRIPT_ALEF_CHARACTER
        ) {
          skippedTatweelIndexes.push(lookaheadIndex)
          lookaheadIndex += 1
          continue
        }
        break
      }
      const seatCharacter = characterList[lookaheadIndex]?.character ?? null
      if (seatCharacter === ALEF_CHARACTER) {
        pushCanonical(ALEF_WITH_HAMZA_ABOVE_CHARACTER, [characterIndex, characterIndex + 1, lookaheadIndex])
        pushPendingMarksWithoutMeem(pendingMarkIndexes)
        droppedSourceIndexes.push(...skippedTatweelIndexes)
        characterIndex = lookaheadIndex + 1
        continue
      }
      if (seatCharacter === WAW_CHARACTER || seatCharacter === YEH_CHARACTER) {
        const seatCanonical = seatCharacter === WAW_CHARACTER
          ? WAW_WITH_HAMZA_ABOVE_CHARACTER
          : YEH_WITH_HAMZA_ABOVE_CHARACTER
        pushCanonical(seatCanonical, [characterIndex, characterIndex + 1])
        pushPendingMarksWithoutMeem(pendingMarkIndexes)
        droppedSourceIndexes.push(...skippedTatweelIndexes)
        characterIndex = lookaheadIndex
        continue
      }
    }
    if (currentCharacter === TATWEEL_CHARACTER && nextCharacter === SUPERSCRIPT_ALEF_CHARACTER) {
      pushCanonical(ALEF_MAKSURA_CHARACTER, [characterIndex])
      pushCanonical(SUPERSCRIPT_ALEF_CHARACTER, [characterIndex + 1])
      characterIndex += 2
      continue
    }
    if (currentCharacter === ALEF_CHARACTER && nextCharacter === HAMZA_ABOVE_CHARACTER) {
      pushCanonical(ALEF_WITH_HAMZA_ABOVE_CHARACTER, [characterIndex, characterIndex + 1])
      characterIndex += 2
      continue
    }
    if (currentCharacter === ALEF_CHARACTER && nextCharacter === MADDAH_ABOVE_CHARACTER) {
      pushCanonical(ALEF_WITH_MADDA_ABOVE_CHARACTER, [characterIndex, characterIndex + 1])
      characterIndex += 2
      continue
    }
    if (currentCharacter === ALEF_CHARACTER && nextCharacter === HAMZA_BELOW_CHARACTER) {
      pushCanonical(ALEF_WITH_HAMZA_BELOW_CHARACTER, [characterIndex, characterIndex + 1])
      characterIndex += 2
      continue
    }
    if (currentCharacter === WAW_CHARACTER && nextCharacter === HAMZA_ABOVE_CHARACTER) {
      pushCanonical(WAW_WITH_HAMZA_ABOVE_CHARACTER, [characterIndex, characterIndex + 1])
      characterIndex += 2
      continue
    }
    if (currentCharacter === YEH_CHARACTER && nextCharacter === HAMZA_ABOVE_CHARACTER) {
      pushCanonical(YEH_WITH_HAMZA_ABOVE_CHARACTER, [characterIndex, characterIndex + 1])
      characterIndex += 2
      continue
    }
    if (currentCharacter === SUPERSCRIPT_ALEF_VARIANT_CHARACTER) {
      pushCanonical(SUPERSCRIPT_ALEF_CHARACTER, [characterIndex])
      characterIndex += 1
      continue
    }
    if (currentCharacter === ALEF_MAKSURA_CHARACTER && nextCharacter === HAMZA_ABOVE_CHARACTER) {
      pushCanonical(YEH_WITH_HAMZA_ABOVE_CHARACTER, [characterIndex, characterIndex + 1])
      characterIndex += 2
      continue
    }
    /* A Hamza Below A Seat Letter With Kasra Is The Same Letter As The Precomposed Seat Form. */
    if (currentCharacter === ALEF_MAKSURA_CHARACTER && nextCharacter === HAMZA_BELOW_CHARACTER) {
      pushCanonical(YEH_WITH_HAMZA_ABOVE_CHARACTER, [characterIndex, characterIndex + 1])
      characterIndex += 2
      continue
    }
    if (currentCharacter === WAW_CHARACTER && nextCharacter === HAMZA_BELOW_CHARACTER) {
      pushCanonical(WAW_WITH_HAMZA_ABOVE_CHARACTER, [characterIndex, characterIndex + 1])
      characterIndex += 2
      continue
    }
    if (currentCharacter === YEH_CHARACTER && nextCharacter === HAMZA_BELOW_CHARACTER) {
      pushCanonical(YEH_WITH_HAMZA_ABOVE_CHARACTER, [characterIndex, characterIndex + 1])
      characterIndex += 2
      continue
    }
    if (currentCharacter === DOTLESS_BEH_CHARACTER) {
      pushCanonical(ALEF_MAKSURA_CHARACTER, [characterIndex])
      characterIndex += 1
      continue
    }
    if (
      currentCharacter === SMALL_HIGH_SILENT_ALEF_CHARACTER ||
      currentCharacter === SMALL_HIGH_SILENT_ALEF_VARIANT_CHARACTER
    ) {
      pushCanonical(SUKUN_CHARACTER, [characterIndex])
      characterIndex += 1
      continue
    }
    pushCanonical(currentCharacter, [characterIndex])
    characterIndex += 1
  }
  sortCombiningMarkRuns(canonicalEntries)
  return { canonicalEntries, droppedSourceIndexes }
}

/* Check Whether One Canonical Character Is A Combining Mark. */
function isCombiningMarkCharacter(character) {
  const codePoint = character.codePointAt(0)
  return (
    (codePoint >= 0x064b && codePoint <= 0x0655) ||
    codePoint === 0x0670 ||
    (codePoint >= 0x06d6 && codePoint <= 0x06ed)
  )
}

/* Sort Each Run Of Combining Marks By Canonical Rank, So Both Endpoints Converge. */
function sortCombiningMarkRuns(canonicalEntries) {
  let runStart = 0
  const flushRun = (runEnd) => {
    if (runEnd - runStart < 2) {
      return
    }
    const run = canonicalEntries.slice(runStart, runEnd)
    run.sort((firstEntry, secondEntry) => {
      const firstRank = TAJWEED_MARK_RANK_BY_CODE_POINT.get(firstEntry.canonical.codePointAt(0)) ?? DEFAULT_TAJWEED_MARK_RANK
      const secondRank = TAJWEED_MARK_RANK_BY_CODE_POINT.get(secondEntry.canonical.codePointAt(0)) ?? DEFAULT_TAJWEED_MARK_RANK
      return firstRank - secondRank
    })
    canonicalEntries.splice(runStart, runEnd - runStart, ...run)
  }
  for (let entryIndex = 0; entryIndex <= canonicalEntries.length; entryIndex++) {
    const entry = canonicalEntries[entryIndex]
    if (entry && isCombiningMarkCharacter(entry.canonical)) {
      continue
    }
    flushRun(entryIndex)
    runStart = entryIndex + 1
  }
}

/* Canonical String Of One Text, Spaces And Small Meem Marks Removed. */
function canonicalStringOfText(text) {
  const characterList = [...text].map((character) => ({ character }))
  const canonicalized = canonicalizeCharacterList(characterList)
  return canonicalized.canonicalEntries.map((entry) => entry.canonical).join('')
}

/* Align Tajweed Letter Classes Onto Stored Word Letters, Null When The Spellings Differ. */
function alignTajweedPartsToStoredWord(tajweedParts, storedWordText) {
  const tajweedCharacterList = []
  for (const part of tajweedParts) {
    for (const character of [...part.text]) {
      tajweedCharacterList.push({ character, tajweedClass: part.tajweedClass })
    }
  }
  const storedCharacterList = [...storedWordText].map((character) => ({ character }))
  const canonicalTajweed = canonicalizeCharacterList(tajweedCharacterList)
  const canonicalStored = canonicalizeCharacterList(storedCharacterList)
  const tajweedCanonicalText = canonicalTajweed.canonicalEntries.map((entry) => entry.canonical).join('')
  const storedCanonicalText = canonicalStored.canonicalEntries.map((entry) => entry.canonical).join('')
  if (tajweedCanonicalText !== storedCanonicalText) {
    return null
  }
  const classByStoredCharacterIndex = new Array(storedCharacterList.length).fill(null)
  for (let canonicalIndex = 0; canonicalIndex < canonicalStored.canonicalEntries.length; canonicalIndex++) {
    const storedEntry = canonicalStored.canonicalEntries[canonicalIndex]
    const tajweedEntry = canonicalTajweed.canonicalEntries[canonicalIndex]
    let resolvedClass = null
    for (const tajweedSourceIndex of tajweedEntry.sourceIndexes) {
      const candidateClass = tajweedCharacterList[tajweedSourceIndex].tajweedClass
      if (candidateClass !== null) {
        resolvedClass = candidateClass
        break
      }
    }
    for (const storedSourceIndex of storedEntry.sourceIndexes) {
      classByStoredCharacterIndex[storedSourceIndex] = resolvedClass
    }
  }
  const segments = []
  for (let storedIndex = 0; storedIndex < storedCharacterList.length; storedIndex++) {
    const storedCharacter = storedCharacterList[storedIndex].character
    const storedClass = classByStoredCharacterIndex[storedIndex]
    const lastSegment = segments[segments.length - 1]
    if (lastSegment && lastSegment.tajweedClass === storedClass) {
      lastSegment.text += storedCharacter
      continue
    }
    segments.push({ text: storedCharacter, tajweedClass: storedClass })
  }
  return segments
}

/* Map One Ayah Tajweed Markup Onto Its Stored Words, Unaligned Words Stay Null. */
export function mapTajweedMarkupToAyahWords(markup, storedWords) {
  const parsedMarkup = parseTajweedMarkup(markup)
  const tokens = splitTajweedSegmentsIntoTokens(parsedMarkup.segments)
  const tokenCount = tokens.length
  const wordCount = storedWords.length
  const maximumTokensPerWord = 3
  const skipCost = 10
  const tokenTextByIndex = tokens.map((token) => token.map((part) => part.text).join(''))
  const canonicalWordByIndex = storedWords.map((storedWord) => canonicalStringOfText(storedWord.text_uthmani))
  const canonicalJoinedTokens = (startIndex, tokenLength) => {
    const joinedText = tokenTextByIndex.slice(startIndex, startIndex + tokenLength).join(SPACE_CHARACTER)
    return canonicalStringOfText(joinedText)
  }
  const unreachableCost = Number.POSITIVE_INFINITY
  const alignmentCost = Array.from({ length: tokenCount + 1 }, () => new Array(wordCount + 1).fill(unreachableCost))
  const alignmentChoice = Array.from({ length: tokenCount + 1 }, () => new Array(wordCount + 1).fill(null))
  alignmentCost[0][0] = 0
  for (let tokenIndex = 0; tokenIndex <= tokenCount; tokenIndex++) {
    for (let wordIndex = 0; wordIndex <= wordCount; wordIndex++) {
      const currentCost = alignmentCost[tokenIndex][wordIndex]
      if (currentCost === unreachableCost) {
        continue
      }
      if (wordIndex < wordCount) {
        for (let tokenLength = 1; tokenLength <= maximumTokensPerWord; tokenLength++) {
          if (tokenIndex + tokenLength > tokenCount) {
            break
          }
          if (canonicalJoinedTokens(tokenIndex, tokenLength) !== canonicalWordByIndex[wordIndex]) {
            continue
          }
          const nextCost = currentCost
          if (nextCost < alignmentCost[tokenIndex + tokenLength][wordIndex + 1]) {
            alignmentCost[tokenIndex + tokenLength][wordIndex + 1] = nextCost
            alignmentChoice[tokenIndex + tokenLength][wordIndex + 1] = { kind: 'match', tokenLength }
          }
        }
        const skipWordCost = currentCost + skipCost
        if (skipWordCost < alignmentCost[tokenIndex][wordIndex + 1]) {
          alignmentCost[tokenIndex][wordIndex + 1] = skipWordCost
          alignmentChoice[tokenIndex][wordIndex + 1] = { kind: 'skipWord', tokenLength: 0 }
        }
      }
      if (tokenIndex < tokenCount) {
        const skipTokenCost = currentCost + skipCost
        if (skipTokenCost < alignmentCost[tokenIndex + 1][wordIndex]) {
          alignmentCost[tokenIndex + 1][wordIndex] = skipTokenCost
          alignmentChoice[tokenIndex + 1][wordIndex] = { kind: 'skipToken', tokenLength: 0 }
        }
      }
    }
  }
  const wordSegments = new Array(wordCount).fill(null)
  const unmappedWordPositions = []
  let leftoverTokenCount = 0
  let tokenIndex = tokenCount
  let wordIndex = wordCount
  while (tokenIndex > 0 || wordIndex > 0) {
    const choice = alignmentChoice[tokenIndex][wordIndex]
    if (!choice) {
      break
    }
    if (choice.kind === 'match') {
      const matchedTokenStart = tokenIndex - choice.tokenLength
      const matchedParts = []
      for (let matchedIndex = matchedTokenStart; matchedIndex < tokenIndex; matchedIndex++) {
        if (matchedParts.length > 0) {
          matchedParts.push({ text: SPACE_CHARACTER, tajweedClass: null })
        }
        matchedParts.push(...tokens[matchedIndex])
      }
      wordSegments[wordIndex - 1] = alignTajweedPartsToStoredWord(matchedParts, storedWords[wordIndex - 1].text_uthmani)
      tokenIndex = matchedTokenStart
      wordIndex -= 1
      continue
    }
    if (choice.kind === 'skipWord') {
      unmappedWordPositions.push(storedWords[wordIndex - 1].position)
      wordIndex -= 1
      continue
    }
    leftoverTokenCount += 1
    tokenIndex -= 1
  }
  unmappedWordPositions.reverse()
  return {
    wordSegments,
    unmappedWordPositions,
    unknownTags: parsedMarkup.unknownTags,
    leftoverTokenCount
  }
}
