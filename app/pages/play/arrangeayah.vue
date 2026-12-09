<script setup lang="ts">
usePageMeta('Susun Ayat', 'Susun kata-kata ayat Al-Quran sesuai urutannya sambil bermain.')
import { parseLevelQuery } from '~/utils/level'

definePageMeta({ layout: 'arena' })

/* Chip Word Shape, One Word From The Shuffled Surah Chip Pool. */
interface ArenaChipWord {
  ayahIndex: number
  word: SurahWord
}

/* Guide Step Shape For The Introductory Arena Guide. */
interface ArenaGuideStep {
  title: string
  text: string
}

/* Game Phase Values For The Arena Session State Machine. */
type ArenaGamePhase = 'playing' | 'ayahCompleted' | 'failed' | 'finished'

const AYAH_TRANSITION_DELAY_MILLISECONDS = 1400
const WRONG_CHIP_SHAKE_DURATION_MILLISECONDS = 600
const MAXIMUM_VISIBLE_CHIP_COUNT = 6
const FLYING_CHIP_ANIMATION_DURATION_MILLISECONDS = 450
const FLYING_CHIP_TARGET_SCALE = 0.9
const FLYING_REWARD_ANIMATION_DURATION_MILLISECONDS = 500
const FLYING_REWARD_TARGET_SCALE = 0.9
const REWARD_PULSE_DURATION_MILLISECONDS = 600
const TARGET_SLOT_WRONG_DURATION_MILLISECONDS = 2000
const GUIDE_STEP_COUNT = 3
const FIRST_AYAH_INDEX = 0
const WORD_SLICE_SAFETY_NET_TOLERANCE_SECONDS = 0.25

/* Dark Chip Border Colors Cycle By Shuffled Chip Order, Reference Palette. */
const arenaChipClassByOrder: string[] = [
  'arena-word-chip-sky',
  'arena-word-chip-rose',
  'arena-word-chip-aqua',
  'arena-word-chip-honey',
  'arena-word-chip-sand',
  'arena-word-chip-mint'
]

/* Introductory Guide Steps, First Two Steps Are Authored For This Prototype. */
const arenaGuideStepList: ArenaGuideStep[] = [
  { title: 'Lihat papan Mushaf', text: 'Kata yang sudah kamu susun muncul di papan, kata yang belum tersusun masih samar.' },
  { title: 'Ketuk chip kata', text: 'Chip kata di bawah sudah diacak, ketuk kata yang benar sesuai urutan ayat.' },
  { title: 'Susun kata pertamamu', text: 'Ketuk kata di bagian bawah yang cocok dengan kotak emas di papan Mushaf.' }
]

/* Route Query Parameters Drive Surah And Level, The Mode Is Part Of The Path. */
const route = useRoute()
const selectedSurahNumber = computed(() => {
  const parsedSurahNumber = Number(route.query.surah)
  return Number.isNaN(parsedSurahNumber) ? 114 : parsedSurahNumber
})
const selectedLevel = computed(() => parseLevelQuery(route.query.level))

/* Fetch The Selected Surah From The Server Endpoint. */
const { data: surahDetail, pending: isSurahLoading, error: surahError } = await useFetch<SurahDetail>(() => `/api/quran/surah/${selectedSurahNumber.value}`)

/* Session State Lives Only In Component Memory For This Prototype. */
const currentAyahIndex = ref(0)
const placedWordCount = ref(0)
const completedWordCount = ref(0)
const sessionProgressWordCount = ref(0)
const shuffledChipList = ref<ArenaChipWord[]>([])

/* Visible Word Chips In Stable Slot Order, Empty Slots Stay Null So Other Chips Never Move. */
const remainingChipList = ref<(ArenaChipWord | null)[]>([])
const gamePhase = ref<ArenaGamePhase>('playing')
const remainingLives = ref(MAXIMUM_LIVES)

/* Tap Log Sent To The Server, One Character Per Tap, The Server Replays It To Compute Score, Stars, And Lives. */
const sessionEvents = ref('')
const { player } = usePlayer()
const { serverSessionResult, saveSession } = useArenaSessionSaver()
const { fetchProgress, scheduleProgressSave, cancelProgressSave, discardProgress } = useArenaProgress(selectedSurahNumber, 'arrangeayah', selectedLevel)
const isRestoringProgress = ref(false)
const toast = useToast()
const sessionScore = ref(0)
const perfectFireCount = ref(0)
const ayahWrongTapCount = ref(0)
const currentComboStreak = ref(0)
const maximumComboStreak = ref(0)
const remainingHints = ref(MAXIMUM_HINTS_PER_SESSION)
const correctTapCount = ref(0)
const wrongTapCount = ref(0)
const totalTapCount = ref(0)
const wrongChipKey = ref<string | null>(null)
const isTargetSlotWrong = ref(false)
const targetSlotWrongTimer = ref<ReturnType<typeof setTimeout> | null>(null)
const audioSourceUrl = ref('')
const audioFallbackToRemoteSourceActive = ref(false)
const sliceEndTimeSeconds = ref<number | null>(null)
const pendingWordSlice = ref<SurahWord | null>(null)
const pendingWordWbw = ref<SurahWord | null>(null)
const wordWbwTriedRemote = ref(false)
const ayahTransitionTimer = ref<ReturnType<typeof setTimeout> | null>(null)
const wrongChipTimer = ref<ReturnType<typeof setTimeout> | null>(null)
const wordSliceStopTimer = ref<ReturnType<typeof setTimeout> | null>(null)
const audioElement = ref<HTMLAudioElement | null>(null)
const isGuideVisible = ref(true)
const guideStepIndex = ref(0)
const isTranslationToggleActive = ref(true)
const isTajweedEnabled = ref(true)
const isSoundEnabled = ref(false)

/* Theme Switch, Shared Colour Mode Preference With The Painted Transition. */
const { isDarkModeActive, toggleThemePainted } = useThemeTransition()

/* Current Ayah Derived From The Loaded Surah And The Ayah Index. */
const currentAyah = computed(() => surahDetail.value?.ayahs[currentAyahIndex.value] ?? null)

/* Basmalah Is Shown For Every Juz 30 Surah Except At Taubah. */
const showBasmalah = computed(() => selectedSurahNumber.value !== 9)

/* Translation Follows The Arti Toggle, Hidden On Level Three. */
const isTranslationVisible = computed(() => selectedLevel.value !== 3 && isTranslationToggleActive.value)

/* Current Guide Step, Clamped To The Guide Step List. */
const currentGuideStep = computed(() => {
  const selectedGuideStep = arenaGuideStepList[guideStepIndex.value] ?? arenaGuideStepList[GUIDE_STEP_COUNT - 1]
  return selectedGuideStep as ArenaGuideStep
})

/* Word Start Index Of Each Ayah Inside The Whole Surah. */
const ayahStartWordIndexList = computed(() => {
  const startIndexList: number[] = []
  let runningWordCount = 0
  for (const targetAyah of surahDetail.value?.ayahs ?? []) {
    startIndexList.push(runningWordCount)
    runningWordCount += targetAyah.words.length
  }
  return startIndexList
})

/* Placed Words Across The Whole Session, Board Display Counter Only. */
const sessionPlacedWordCount = computed(() => completedWordCount.value + placedWordCount.value)

/* Session Progress As Placed Words Over Total Surah Words, Never Decreasing. */
const surahProgressPercentage = computed(() => {
  const totalWordCount = surahDetail.value?.wordCount ?? 0
  if (totalWordCount === 0) {
    return 0
  }
  return Math.min(100, Math.round((sessionProgressWordCount.value / totalWordCount) * 100))
})

/* Earliest Unplaced Occurrence Of Each Distinct Word Text, In Surah Order. */
function getEarliestUnplacedChipByWordText(): Map<string, ArenaChipWord> {
  const targetSurah = surahDetail.value
  const earliestChipByWordText = new Map<string, ArenaChipWord>()
  if (!targetSurah) {
    return earliestChipByWordText
  }
  for (let targetAyahIndex = 0; targetAyahIndex < targetSurah.ayahs.length; targetAyahIndex++) {
    const targetAyah = targetSurah.ayahs[targetAyahIndex] as SurahAyah
    for (const targetWord of targetAyah.words) {
      if (getGlobalWordIndex(targetAyahIndex, targetWord.position) < sessionPlacedWordCount.value) {
        continue
      }
      if (!earliestChipByWordText.has(targetWord.textUthmani)) {
        earliestChipByWordText.set(targetWord.textUthmani, { ayahIndex: targetAyahIndex, word: targetWord })
      }
    }
  }
  return earliestChipByWordText
}

/* Fill The Visible Chips At Session Start, Six Earliest Distinct Texts In Shuffled Pool Order. */
function fillVisibleChipList() {
  const earliestChipByWordText = getEarliestUnplacedChipByWordText()
  const candidateChipList = [...earliestChipByWordText.values()].slice(0, MAXIMUM_VISIBLE_CHIP_COUNT)
  const poolOrderByChipKey = new Map<string, number>()
  shuffledChipList.value.forEach((chipWord, chipIndex) => {
    poolOrderByChipKey.set(`${chipWord.ayahIndex}-${chipWord.word.position}`, chipIndex)
  })
  remainingChipList.value = candidateChipList.sort((firstChipWord, secondChipWord) => {
    const firstChipOrder = poolOrderByChipKey.get(`${firstChipWord.ayahIndex}-${firstChipWord.word.position}`) ?? Number.MAX_SAFE_INTEGER
    const secondChipOrder = poolOrderByChipKey.get(`${secondChipWord.ayahIndex}-${secondChipWord.word.position}`) ?? Number.MAX_SAFE_INTEGER
    return firstChipOrder - secondChipOrder
  })
}

/* Refresh Only The Placed Word Chip Slot, Other Visible Chips Keep Their Positions. */
function refreshVisibleChipAfterPlacement(placedAyahIndex: number, placedWord: SurahWord) {
  const placedChipIndex = remainingChipList.value.findIndex((chipWord) => {
    return chipWord !== null && chipWord.ayahIndex === placedAyahIndex && chipWord.word.position === placedWord.position
  })
  if (placedChipIndex === -1) {
    return
  }
  const earliestChipByWordText = getEarliestUnplacedChipByWordText()
  const earliestSixWordTextList = [...earliestChipByWordText.keys()].slice(0, MAXIMUM_VISIBLE_CHIP_COUNT)
  /* The Same Word Text Still Belongs To The Six Earliest Distinct Texts, Keep The Chip In Its Slot And Point It At The Next Occurrence. */
  const nextOccurrenceChip = earliestChipByWordText.get(placedWord.textUthmani)
  if (nextOccurrenceChip && earliestSixWordTextList.includes(placedWord.textUthmani)) {
    remainingChipList.value[placedChipIndex] = nextOccurrenceChip
    return
  }
  /* The Word Text Is Used Up, Fill Only The Empty Slot With The Next Distinct Upcoming Word Text. */
  const visibleWordTextSet = new Set(remainingChipList.value.map((chipWord) => chipWord?.word.textUthmani))
  for (const candidateWordText of earliestSixWordTextList) {
    if (!visibleWordTextSet.has(candidateWordText)) {
      const candidateChip = earliestChipByWordText.get(candidateWordText) as ArenaChipWord
      remainingChipList.value[placedChipIndex] = candidateChip
      return
    }
  }
  /* No Upcoming Word Left, Keep The Slot Empty So Other Chips Never Shift. */
  remainingChipList.value[placedChipIndex] = null
}

/* No Word Chips Are Visible, Every Slot Is Empty. */
const hasNoVisibleChips = computed(() => remainingChipList.value.every((chipWord) => chipWord === null))

/* Accuracy Counts Only Player Taps, Hint Placements Are Excluded. */
const sessionAccuracyPercentage = computed(() => {
  const totalPlayerTaps = correctTapCount.value + wrongTapCount.value
  return totalPlayerTaps === 0 ? 100 : Math.round((correctTapCount.value / totalPlayerTaps) * 100)
})

/* Stars Are Awarded By Mistakes And Remaining Lives At Session End. */
const earnedStars = computed(() => {
  if (serverSessionResult.value) {
    return serverSessionResult.value.starsEarned
  }
  if (wrongTapCount.value === 0) {
    return 3
  }
  return remainingLives.value >= 3 ? 2 : 1
})

/* Convert A Latin Number To Arabic Indic Numerals For Ayah Circles. */
function toArabicIndicNumerals(value: number): string {
  return String(value).split('').map((digit) => ARABIC_INDIC_DIGITS[Number(digit)] ?? digit).join('')
}

/* Global Word Index Of One Board Word Inside The Whole Surah. */
function getGlobalWordIndex(ayahIndex: number, wordPosition: number): number {
  return (ayahStartWordIndexList.value[ayahIndex] ?? 0) + wordPosition - 1
}

/* Check Whether One Board Word Is Already Placed On The Board. */
function isBoardWordPlaced(ayahIndex: number, wordPosition: number): boolean {
  return getGlobalWordIndex(ayahIndex, wordPosition) < sessionPlacedWordCount.value
}

/* Check Whether One Board Word Is The Next Expected Word. */
function isBoardWordNext(ayahIndex: number, wordPosition: number): boolean {
  return getGlobalWordIndex(ayahIndex, wordPosition) === sessionPlacedWordCount.value
}

/* Board Word Display Class By Placed, Next, Ghost, Or Empty Slot State. */
function getBoardWordClass(ayahIndex: number, boardWord: SurahWord): string {
  if (isBoardWordPlaced(ayahIndex, boardWord.position)) {
    return 'arena-board-word font-quran text-3xl sm:text-4xl'
  }
  if (isBoardWordNext(ayahIndex, boardWord.position)) {
    return isTargetSlotWrong.value
      ? 'arena-board-word arena-word-slot arena-word-slot-next arena-word-slot-next-wrong font-quran text-3xl sm:text-4xl'
      : 'arena-board-word arena-word-slot arena-word-slot-next font-quran text-3xl sm:text-4xl'
  }
  return selectedLevel.value === 1 ? 'arena-board-word arena-word-slot-ghost font-quran text-3xl sm:text-4xl' : 'arena-board-word arena-word-slot font-quran text-3xl sm:text-4xl'
}

/* Board Word Display Text, Ghost Words Show On Level One Only. */
function getBoardWordText(ayahIndex: number, boardWord: SurahWord): string {
  if (isBoardWordPlaced(ayahIndex, boardWord.position)) {
    return boardWord.textUthmani
  }
  if (selectedLevel.value === 1) {
    return boardWord.textUthmani
  }
  return ''
}

/* Check Whether One Word Carries Any Coloured Tajweed Segment. */
function hasColouredTajweedSegments(word: SurahWord): boolean {
  return Array.isArray(word.tajweed) && word.tajweed.some((segment) => segment.tajweedClass !== null)
}

/* Tajweed Segment Colour Class, Plain Segments Inherit The Parent Colour. */
function getTajweedSegmentClass(tajweedClass: string | null): string {
  return tajweedClass ? `tajweed-${tajweedClass}` : 'tajweed-plain'
}

/* Check Whether One Board Word Shows Tajweed Colours, Placed Words Only. */
function shouldShowBoardWordTajweed(ayahIndex: number, boardWord: SurahWord): boolean {
  return isTajweedEnabled.value && isBoardWordPlaced(ayahIndex, boardWord.position) && hasColouredTajweedSegments(boardWord)
}

/* Chip Border Color Cycles By Shuffled Chip Order, Reference Palette. */
function getArenaChipClass(chipIndex: number): string {
  return arenaChipClassByOrder[chipIndex % arenaChipClassByOrder.length] as string
}

/* Shuffle One Item List With Fisher Yates Without Mutating The Source. */
function shuffleWordList<WordItem>(wordList: WordItem[]): WordItem[] {
  const shuffledWordList = [...wordList]
  for (let wordIndex = shuffledWordList.length - 1; wordIndex > 0; wordIndex--) {
    const randomIndex = Math.floor(Math.random() * (wordIndex + 1))
    const wordAtIndex = shuffledWordList[wordIndex] as WordItem
    const wordAtRandomIndex = shuffledWordList[randomIndex] as WordItem
    shuffledWordList[wordIndex] = wordAtRandomIndex
    shuffledWordList[randomIndex] = wordAtIndex
  }
  return shuffledWordList
}

/* Build The Shuffled Chip Pool Once Per Session, From The Whole Surah. */
function buildChipPool() {
  const targetSurah = surahDetail.value
  if (!targetSurah) {
    shuffledChipList.value = []
    return
  }
  const poolChipList: ArenaChipWord[] = []
  for (let targetAyahIndex = 0; targetAyahIndex < targetSurah.ayahs.length; targetAyahIndex++) {
    const targetAyah = targetSurah.ayahs[targetAyahIndex] as SurahAyah
    for (const targetWord of targetAyah.words) {
      poolChipList.push({ ayahIndex: targetAyahIndex, word: targetWord })
    }
  }
  shuffledChipList.value = shuffleWordList(poolChipList)
}

/* Stop Any Playing Audio And Clear The Active Slice Boundary. */
function stopAyahAudio() {
  clearWordSliceStopTimer()
  audioElement.value?.pause()
  sliceEndTimeSeconds.value = null
  pendingWordSlice.value = null
  pendingWordWbw.value = null
  wordWbwTriedRemote.value = false
}

/* Clear The Pending Word Slice Stop Timer Without Touching Playback. */
function clearWordSliceStopTimer() {
  if (wordSliceStopTimer.value) {
    clearTimeout(wordSliceStopTimer.value)
    wordSliceStopTimer.value = null
  }
}

/* Pause Playback Exactly When The Active Word Slice Ends. */
function scheduleWordSliceStop(selectedWord: SurahWord) {
  clearWordSliceStopTimer()
  const sliceDurationMilliseconds = selectedWord.audioToMs - selectedWord.audioFromMs
  wordSliceStopTimer.value = setTimeout(() => {
    audioElement.value?.pause()
    sliceEndTimeSeconds.value = null
    pendingWordSlice.value = null
    wordSliceStopTimer.value = null
  }, sliceDurationMilliseconds)
}

/* Prepare One Ayah For Play And Reset The Board, Visible Chips Keep Their Slots. */
function setupCurrentAyah(ayahIndex: number) {
  const targetAyah = surahDetail.value?.ayahs[ayahIndex] ?? null
  if (!targetAyah) {
    return
  }
  stopAyahAudio()
  currentAyahIndex.value = ayahIndex
  placedWordCount.value = 0
  ayahWrongTapCount.value = 0
  wrongChipKey.value = null
  gamePhase.value = 'playing'
  audioFallbackToRemoteSourceActive.value = false
  audioSourceUrl.value = targetAyah.audioLocalPath ?? targetAyah.audioUrl
}

/* Reset The Whole Session And Start Again From The First Ayah. */
function startNewSession() {
  if (!surahDetail.value) {
    return
  }
  if (ayahTransitionTimer.value) {
    clearTimeout(ayahTransitionTimer.value)
  }
  if (wrongChipTimer.value) {
    clearTimeout(wrongChipTimer.value)
  }
  remainingLives.value = player.value?.lives ?? MAXIMUM_LIVES
  sessionEvents.value = ''
  serverSessionResult.value = null
  sessionScore.value = 0
  perfectFireCount.value = 0
  ayahWrongTapCount.value = 0
  currentComboStreak.value = 0
  maximumComboStreak.value = 0
  remainingHints.value = player.value?.hintAllowance ?? MAXIMUM_HINTS_PER_SESSION
  correctTapCount.value = 0
  wrongTapCount.value = 0
  totalTapCount.value = 0
  completedWordCount.value = 0
  sessionProgressWordCount.value = 0
  clearTargetSlotWrongState()
  isGuideVisible.value = true
  guideStepIndex.value = 0
  setupCurrentAyah(0)
  /* The Chip Pool Is Shuffled Once Per Session, Never Again On Ayah Change. */
  buildChipPool()
  fillVisibleChipList()
}

/* Award One Fire And One Life For A Perfect Ayah, Lives Capped At Five. */
function awardPerfectAyah() {
  if (ayahWrongTapCount.value !== 0) {
    return
  }
  perfectFireCount.value += 1
  remainingLives.value = Math.min(MAXIMUM_LIVES, remainingLives.value + 1)
  animateFlyingFire()
}

/* Advance To The Next Ayah Or Finish The Session After The Last Ayah. */
function completeCurrentAyah() {
  const targetSurah = surahDetail.value
  const targetAyah = currentAyah.value
  if (!targetSurah || !targetAyah) {
    return
  }
  awardPerfectAyah()
  /* Hide The Introductory Guide Once The First Ayah Is Complete. */
  if (currentAyahIndex.value === FIRST_AYAH_INDEX && isGuideVisible.value) {
    isGuideVisible.value = false
    nextTick(() => scrollBoardToTargetWord())
  }
  completedWordCount.value += targetAyah.words.length
  /* Reset Placed Words Now So The Board Never Double Counts During The Transition. */
  placedWordCount.value = 0
  if (currentAyahIndex.value >= targetSurah.ayahs.length - 1) {
    gamePhase.value = 'finished'
    stopAyahAudio()
    return
  }
  gamePhase.value = 'ayahCompleted'
  ayahTransitionTimer.value = setTimeout(() => {
    setupCurrentAyah(currentAyahIndex.value + 1)
  }, AYAH_TRANSITION_DELAY_MILLISECONDS)
}

/* Wait Until Audio Metadata Is Ready Before Seeking To A Slice Start. */
function waitForAudioMetadata() {
  return new Promise<void>((resolveMetadata) => {
    const targetAudioElement = audioElement.value
    if (!targetAudioElement || targetAudioElement.readyState > 0) {
      resolveMetadata()
      return
    }
    targetAudioElement.addEventListener('loadedmetadata', () => resolveMetadata(), { once: true })
    targetAudioElement.addEventListener('error', () => resolveMetadata(), { once: true })
  })
}

/* Play Audio From One Second Offset, Falling Back To The Remote Source On Local Failure. */
async function playAudioFromSeconds(startSeconds: number, isForced = false) {
  const targetAudioElement = audioElement.value
  const targetAyah = currentAyah.value
  if (!targetAudioElement || !targetAyah || !(isSoundEnabled.value || isForced)) {
    return
  }
  try {
    await waitForAudioMetadata()
    targetAudioElement.currentTime = startSeconds
    await targetAudioElement.play()
  }
  catch (audioPlaybackError) {
    if (audioFallbackToRemoteSourceActive.value) {
      return
    }
    audioFallbackToRemoteSourceActive.value = true
    audioSourceUrl.value = targetAyah.audioUrl
    await nextTick()
    targetAudioElement.load()
    await waitForAudioMetadata()
    targetAudioElement.currentTime = startSeconds
    await targetAudioElement.play().catch(() => undefined)
  }
}

/* Point The Audio Element At One Source URL, Reloading When It Changes. */
async function pointAudioAtSource(sourceUrl: string) {
  if (audioSourceUrl.value === sourceUrl) {
    return
  }
  audioSourceUrl.value = sourceUrl
  await nextTick()
  audioElement.value?.load()
}

/* Play One Word As A Slice Of The Ayah Audio, Local File First. */
async function playWordAudioSlice(selectedWord: SurahWord) {
  clearWordSliceStopTimer()
  pendingWordWbw.value = null
  wordWbwTriedRemote.value = false
  pendingWordSlice.value = selectedWord
  sliceEndTimeSeconds.value = selectedWord.audioToMs / 1000
  /* The Audio Element May Still Point At A wbw Word File From The
     Previous Tap — Point It Back At The Ayah Audio Before Slicing. */
  const targetAyah = currentAyah.value
  if (targetAyah) {
    await pointAudioAtSource(audioFallbackToRemoteSourceActive.value ? targetAyah.audioUrl : (targetAyah.audioLocalPath ?? targetAyah.audioUrl))
  }
  playAudioFromSeconds(selectedWord.audioFromMs / 1000).then(() => {
    if (pendingWordSlice.value === selectedWord) {
      scheduleWordSliceStop(selectedWord)
    }
  })
}

/* Play One wbw Word File From The Start, Falling Back To The CDN Copy Then To The Alafasy Slice. */
async function playWbwFromStart(selectedWord: SurahWord) {
  const targetAudioElement = audioElement.value
  if (!targetAudioElement || !isSoundEnabled.value) {
    return
  }
  await waitForAudioMetadata()
  /* The Error Event Already Moved Playback Along The wbw Fallback
     Chain (See handleAudioError) — Do Not Play The Failed File. */
  if (pendingWordWbw.value !== selectedWord || targetAudioElement.error) {
    return
  }
  try {
    targetAudioElement.currentTime = 0
    await targetAudioElement.play()
  }
  catch (audioPlaybackError) {
    handleWordWbwFailure(selectedWord)
  }
}

/* Move One Failed wbw Playback To The Next Source: Local File, Then CDN Copy, Then Alafasy Slice. */
async function handleWordWbwFailure(selectedWord: SurahWord) {
  if (pendingWordWbw.value !== selectedWord) {
    return
  }
  if (!wordWbwTriedRemote.value && selectedWord.audioUrlFull) {
    wordWbwTriedRemote.value = true
    await pointAudioAtSource(selectedWord.audioUrlFull)
    await playWbwFromStart(selectedWord)
    return
  }
  pendingWordWbw.value = null
  wordWbwTriedRemote.value = false
  playWordAudioSlice(selectedWord)
}

/* Play One Word: Its Own wbw File First, Alafasy Slice Only As Fallback. */
async function playWordAudio(selectedWord: SurahWord) {
  if (!isSoundEnabled.value) {
    return
  }
  if (selectedWord.audioUrl && !selectedWord.wbwMissing) {
    clearWordSliceStopTimer()
    sliceEndTimeSeconds.value = null
    pendingWordSlice.value = null
    pendingWordWbw.value = selectedWord
    wordWbwTriedRemote.value = false
    /* Local wbw File First (public/audio/wbw/); The CDN Copy Is
       Tried Only If The Local File Fails (See handleWordWbwFailure).
       In The Dev Server On The VM The Local wbw Files Are Absent, So
       Playback Falls Back To The CDN Copy Automatically. */
    await pointAudioAtSource(`/audio/${selectedWord.audioUrl}`)
    await playWbwFromStart(selectedWord)
    return
  }
  playWordAudioSlice(selectedWord)
}

/* Play The Whole Current Ayah Audio From The Beginning. */
async function playFullAyahAudio(isForced = false) {
  clearWordSliceStopTimer()
  sliceEndTimeSeconds.value = null
  pendingWordSlice.value = null
  pendingWordWbw.value = null
  wordWbwTriedRemote.value = false
  /* The Audio Element May Still Point At A wbw Word File From A
     Previous Tap — Point It Back At The Ayah Audio. */
  const targetAyah = currentAyah.value
  if (targetAyah) {
    await pointAudioAtSource(audioFallbackToRemoteSourceActive.value ? targetAyah.audioUrl : (targetAyah.audioLocalPath ?? targetAyah.audioUrl))
  }
  playAudioFromSeconds(0, isForced)
}

/* Pause Playback Only If The Word Slice Timer Missed Its End. */
function handleAudioTimeUpdate() {
  const targetAudioElement = audioElement.value
  if (!targetAudioElement || sliceEndTimeSeconds.value === null) {
    return
  }
  if (targetAudioElement.currentTime >= sliceEndTimeSeconds.value + WORD_SLICE_SAFETY_NET_TOLERANCE_SECONDS) {
    clearWordSliceStopTimer()
    targetAudioElement.pause()
    sliceEndTimeSeconds.value = null
    pendingWordSlice.value = null
  }
}

/* Switch To The Remote Audio Source When The Local File Fails To Load. */
function handleAudioError() {
  /* A wbw Word File Just Failed: Move Along Its Own Fallback Chain
     (Local File, Then CDN Copy, Then Alafasy Slice) Instead Of The
     Ayah Audio Fallback Below. */
  const pendingWbwWord = pendingWordWbw.value
  if (pendingWbwWord) {
    handleWordWbwFailure(pendingWbwWord)
    return
  }
  const targetAyah = currentAyah.value
  if (audioFallbackToRemoteSourceActive.value || !targetAyah || !audioSourceUrl.value.startsWith('/audio/')) {
    return
  }
  audioFallbackToRemoteSourceActive.value = true
  audioSourceUrl.value = targetAyah.audioUrl
  const pendingSlice = pendingWordSlice.value
  if (pendingSlice) {
    clearWordSliceStopTimer()
    playAudioFromSeconds(pendingSlice.audioFromMs / 1000).then(() => {
      if (pendingWordSlice.value === pendingSlice) {
        scheduleWordSliceStop(pendingSlice)
      }
    })
  }
}

/* Place The Next Correct Word On The Board And Award Points. */
function placeCorrectWord(selectedWord: SurahWord) {
  clearTargetSlotWrongState()
  placedWordCount.value += 1
  sessionProgressWordCount.value += 1
  currentComboStreak.value += 1
  maximumComboStreak.value = Math.max(maximumComboStreak.value, currentComboStreak.value)
  sessionScore.value += POINTS_PER_CORRECT_UNIT
  correctTapCount.value += 1
  sessionEvents.value += ARENA_EVENT_CORRECT
  playWordAudio(selectedWord)
  const targetAyah = currentAyah.value
  if (targetAyah && placedWordCount.value >= targetAyah.words.length) {
    completeCurrentAyah()
  }
  refreshVisibleChipAfterPlacement(currentAyahIndex.value, selectedWord)
}

/* Clear The Red Wrong State Of The Gold Target Slot And Its Timer. */
function clearTargetSlotWrongState() {
  if (targetSlotWrongTimer.value) {
    clearTimeout(targetSlotWrongTimer.value)
    targetSlotWrongTimer.value = null
  }
  isTargetSlotWrong.value = false
}

/* Handle One Wrong Tap, Losing One Life And Resetting The Combo Streak. */
function registerWrongTap(chipWord: ArenaChipWord) {
  wrongTapCount.value += 1
  sessionEvents.value += ARENA_EVENT_WRONG
  ayahWrongTapCount.value += 1
  remainingLives.value -= 1
  currentComboStreak.value = 0
  wrongChipKey.value = `${chipWord.ayahIndex}-${chipWord.word.position}`
  /* Turn The Gold Target Slot Red And Shaking, Restarting The Two Second Timer On Every New Wrong Tap. */
  isTargetSlotWrong.value = true
  if (targetSlotWrongTimer.value) {
    clearTimeout(targetSlotWrongTimer.value)
  }
  targetSlotWrongTimer.value = setTimeout(() => {
    isTargetSlotWrong.value = false
    targetSlotWrongTimer.value = null
  }, TARGET_SLOT_WRONG_DURATION_MILLISECONDS)
  if (wrongChipTimer.value) {
    clearTimeout(wrongChipTimer.value)
  }
  wrongChipTimer.value = setTimeout(() => {
    wrongChipKey.value = null
  }, WRONG_CHIP_SHAKE_DURATION_MILLISECONDS)
  if (remainingLives.value <= 0) {
    gamePhase.value = 'failed'
    stopAyahAudio()
  }
}

/* Handle One Word Chip Tap, Correct Chips Move To The Board. */
function handleWordChipTap(chipWord: ArenaChipWord, clickEvent?: MouseEvent) {
  if (gamePhase.value !== 'playing' || isRestoringProgress.value) {
    return
  }
  totalTapCount.value += 1
  if (chipWord.ayahIndex === currentAyahIndex.value && chipWord.word.position === placedWordCount.value + 1) {
    /* Capture The Chip And Gold Slot Rectangles Before Placement Moves The Target Slot. */
    const chipElement = clickEvent?.currentTarget as HTMLElement | null
    const targetSlotElement = boardScrollContainer.value?.querySelector('.arena-word-slot-next') ?? null
    placeCorrectWord(chipWord.word)
    if (chipElement && targetSlotElement) {
      animateFlyingWordChip(chipElement, targetSlotElement, chipWord)
      animateFlyingScore(targetSlotElement)
    }
    return
  }
  registerWrongTap(chipWord)
}

/* Animate One Flying Word Chip Clone From The Tapped Chip To The Gold Target Slot. */
function animateFlyingWordChip(chipElement: HTMLElement, targetSlotElement: Element, chipWord: ArenaChipWord) {
  const chipRect = chipElement.getBoundingClientRect()
  const targetSlotRect = targetSlotElement.getBoundingClientRect()
  if (chipRect.width === 0 || targetSlotRect.width === 0) {
    return
  }
  const flyingChipElement = document.createElement('div')
  flyingChipElement.className = 'arena-chip-fly-clone font-quran'
  if (isTajweedEnabled.value && hasColouredTajweedSegments(chipWord.word)) {
    const flyingTextElement = document.createElement('span')
    flyingTextElement.className = 'tajweed-word'
    for (const tajweedSegment of chipWord.word.tajweed ?? []) {
      const segmentElement = document.createElement('span')
      segmentElement.className = getTajweedSegmentClass(tajweedSegment.tajweedClass)
      segmentElement.textContent = tajweedSegment.text
      flyingTextElement.appendChild(segmentElement)
    }
    flyingChipElement.appendChild(flyingTextElement)
  } else {
    flyingChipElement.textContent = chipWord.word.textUthmani
  }
  flyingChipElement.style.left = `${chipRect.left}px`
  flyingChipElement.style.top = `${chipRect.top}px`
  flyingChipElement.style.width = `${chipRect.width}px`
  flyingChipElement.style.height = `${chipRect.height}px`
  document.body.appendChild(flyingChipElement)
  const horizontalDistance = (targetSlotRect.left + targetSlotRect.width / 2) - (chipRect.left + chipRect.width / 2)
  const verticalDistance = (targetSlotRect.top + targetSlotRect.height / 2) - (chipRect.top + chipRect.height / 2)
  /* Force One Layout Pass So The Starting Position Applies Before The Transition. */
  void flyingChipElement.offsetWidth
  flyingChipElement.style.transform = `translate(${horizontalDistance}px, ${verticalDistance}px) scale(${FLYING_CHIP_TARGET_SCALE})`
  let isFlyingChipRemoved = false
  const removeFlyingChip = () => {
    if (isFlyingChipRemoved) {
      return
    }
    isFlyingChipRemoved = true
    flyingChipElement.remove()
  }
  flyingChipElement.addEventListener('transitionend', removeFlyingChip, { once: true })
  window.setTimeout(removeFlyingChip, FLYING_CHIP_ANIMATION_DURATION_MILLISECONDS + 150)
}

/* Animate One Flying Reward Clone From A Start Element To A Header Chip. */
function animateFlyingReward(startElement: Element, targetElement: HTMLElement | null, cloneClassName: string, cloneText: string, pulseClassName: string) {
  const startRect = startElement.getBoundingClientRect()
  if (!targetElement || startRect.width === 0) {
    return
  }
  const targetRect = targetElement.getBoundingClientRect()
  if (targetRect.width === 0) {
    return
  }
  const flyingRewardElement = document.createElement('div')
  flyingRewardElement.className = cloneClassName
  flyingRewardElement.textContent = cloneText
  const startCenterX = startRect.left + startRect.width / 2
  const startCenterY = startRect.top + startRect.height / 2
  flyingRewardElement.style.left = `${startCenterX}px`
  flyingRewardElement.style.top = `${startCenterY}px`
  document.body.appendChild(flyingRewardElement)
  const horizontalDistance = (targetRect.left + targetRect.width / 2) - startCenterX
  const verticalDistance = (targetRect.top + targetRect.height / 2) - startCenterY
  /* Force One Layout Pass So The Starting Position Applies Before The Transition. */
  void flyingRewardElement.offsetWidth
  flyingRewardElement.style.transform = `translate(${horizontalDistance}px, ${verticalDistance}px) scale(${FLYING_REWARD_TARGET_SCALE})`
  let isFlyingRewardRemoved = false
  const removeFlyingReward = () => {
    if (isFlyingRewardRemoved) {
      return
    }
    isFlyingRewardRemoved = true
    flyingRewardElement.remove()
    pulseHeaderChip(targetElement, pulseClassName)
  }
  flyingRewardElement.addEventListener('transitionend', removeFlyingReward, { once: true })
  window.setTimeout(removeFlyingReward, FLYING_REWARD_ANIMATION_DURATION_MILLISECONDS + 150)
}

/* Pulse One Header Chip Briefly When A Flying Reward Arrives. */
function pulseHeaderChip(targetElement: HTMLElement, pulseClassName: string) {
  targetElement.classList.add(pulseClassName)
  window.setTimeout(() => {
    targetElement.classList.remove(pulseClassName)
  }, REWARD_PULSE_DURATION_MILLISECONDS)
}

/* Animate A Green Plus Ten Text From The Placed Word Slot To The Star Score Chip. */
function animateFlyingScore(startElement: Element) {
  animateFlyingReward(startElement, scoreChipElement.value, 'arena-score-fly-clone', `+${POINTS_PER_CORRECT_UNIT}`, 'arena-score-pulse')
}

/* Animate A Fire Icon From The Ayah Number Badge To The Perfect Ayah Fire Chip. */
function animateFlyingFire() {
  const badgeElement = translationBarElement.value?.querySelector('.arena-translation-badge') ?? null
  const startElement = badgeElement ?? findLastPlacedWordElement()
  if (!startElement) {
    return
  }
  animateFlyingReward(startElement, fireChipElement.value, 'arena-fire-fly-clone', '🔥', 'arena-fire-pulse')
}

/* Find The Last Placed Word Of The Current Ayah, Just Before Its Ayah Number Circle. */
function findLastPlacedWordElement(): Element | null {
  const ayahCircles = boardScrollContainer.value?.querySelectorAll('.arena-ayah-number-circle')
  const currentCircle = ayahCircles?.item(currentAyahIndex.value) ?? null
  return currentCircle?.previousElementSibling ?? null
}

/* Use One Hint To Place The Next Correct Word For A Fixed Reward. */
function handleHintRequest() {
  const targetAyah = currentAyah.value
  if (gamePhase.value !== 'playing' || isRestoringProgress.value || !targetAyah || remainingHints.value <= 0 || placedWordCount.value >= targetAyah.words.length) {
    return
  }
  const nextWord = targetAyah.words[placedWordCount.value] as SurahWord
  clearTargetSlotWrongState()
  placedWordCount.value += 1
  sessionProgressWordCount.value += 1
  remainingHints.value -= 1
  sessionEvents.value += ARENA_EVENT_HINT
  sessionScore.value += POINTS_PER_HINT
  playWordAudio(nextWord)
  if (placedWordCount.value >= targetAyah.words.length) {
    completeCurrentAyah()
  }
  refreshVisibleChipAfterPlacement(currentAyahIndex.value, nextWord)
}

/* Advance The Introductory Guide Or Dismiss It On The Last Step. */
function handleGuideAdvance() {
  if (guideStepIndex.value >= GUIDE_STEP_COUNT - 1) {
    isGuideVisible.value = false
    nextTick(() => scrollBoardToTargetWord())
    return
  }
  guideStepIndex.value += 1
}

/* Dismiss The Introductory Guide Without Finishing Its Steps. */
function handleGuideDismiss() {
  isGuideVisible.value = false
  nextTick(() => scrollBoardToTargetWord())
}

/* Toggle The Translation Bar, Disabled On Level Three By The Level Rule. */
function handleTranslationToggle() {
  isTranslationToggleActive.value = !isTranslationToggleActive.value
}

/* Toggle Word And Ayah Audio Playback On And Off. */
function handleSoundToggle() {
  isSoundEnabled.value = !isSoundEnabled.value
  if (!isSoundEnabled.value) {
    stopAyahAudio()
  }
}

/* Play The Whole Current Ayah Audio From The Qari Header Button. */
function handleQariRequest() {
  playFullAyahAudio(true)
}

/* Scrollable Mushaf Board Container, The Only Scrolling Region In The Arena. */
const boardScrollContainer = ref<HTMLDivElement | null>(null)

/* Pixels The Board Must Scroll Up Before The Header Bar Hides. */
const HEADER_HIDE_SCROLL_THRESHOLD_PIXELS = 10

/* Mobile Viewport Width, The Header Bar Auto Hide Applies Below It Only. */
const MOBILE_VIEWPORT_MAXIMUM_WIDTH_PIXELS = 640

/* Milliseconds Programmatic Auto Scroll Events Are Ignored. */
const PROGRAMMATIC_SCROLL_IGNORE_DURATION_MILLISECONDS = 700

/* Header Bar Hidden State, Last Board Scroll Position, And Ignore Window. */
const isArenaHeaderHidden = ref(false)
const lastBoardScrollTop = ref(0)
const ignoreBoardScrollUntil = ref(0)

/* Hide The Header Bar When The Board Scrolls Up, Show It On Scroll Down. */
function handleBoardScroll() {
  const boardElement = boardScrollContainer.value
  if (!boardElement) {
    return
  }
  const currentScrollTop = boardElement.scrollTop
  /* The Header Bar Auto Hide Applies On Mobile Viewports Only. */
  if (window.innerWidth >= MOBILE_VIEWPORT_MAXIMUM_WIDTH_PIXELS) {
    isArenaHeaderHidden.value = false
    lastBoardScrollTop.value = currentScrollTop
    return
  }
  /* The Header Bar Always Shows At The Very Top Of The Board. */
  if (currentScrollTop <= 0) {
    isArenaHeaderHidden.value = false
    lastBoardScrollTop.value = 0
    return
  }
  /* Programmatic Auto Scroll Must Not Flicker The Header Bar. */
  if (Date.now() < ignoreBoardScrollUntil.value) {
    lastBoardScrollTop.value = currentScrollTop
    return
  }
  if (currentScrollTop > lastBoardScrollTop.value + HEADER_HIDE_SCROLL_THRESHOLD_PIXELS) {
    isArenaHeaderHidden.value = true
  } else if (currentScrollTop < lastBoardScrollTop.value) {
    isArenaHeaderHidden.value = false
  }
  lastBoardScrollTop.value = currentScrollTop
}

/* Show The Header Bar Again When The Viewport Grows Past Mobile Width. */
function handleViewportResize() {
  if (window.innerWidth >= MOBILE_VIEWPORT_MAXIMUM_WIDTH_PIXELS) {
    isArenaHeaderHidden.value = false
  }
}

/* Listen To Board Scroll While The Arena Is Open. */
onMounted(() => {
  boardScrollContainer.value?.addEventListener('scroll', handleBoardScroll, { passive: true })
  window.addEventListener('resize', handleViewportResize)
})

/* Header Chips And Translation Bar Used As Flying Animation Targets And Starts. */
const scoreChipElement = ref<HTMLElement | null>(null)
const fireChipElement = ref<HTMLElement | null>(null)
const translationBarElement = ref<HTMLDivElement | null>(null)

/* Scroll The Board So The Next Expected Word Stays Visible In The Middle. */
function scrollBoardToTargetWord() {
  /* The Guide Sits At The Top Of The Scroll Region, So Auto Scroll
     Waits Until The Guide Is Dismissed, Otherwise The Guide Would
     Scroll Out Of View On Session Start. */
  if (isGuideVisible.value) {
    return
  }
  const targetWordElement = boardScrollContainer.value?.querySelector('.arena-word-slot-next')
  if (!targetWordElement) {
    return
  }
  ignoreBoardScrollUntil.value = Date.now() + PROGRAMMATIC_SCROLL_IGNORE_DURATION_MILLISECONDS
  targetWordElement.scrollIntoView({ behavior: 'smooth', block: 'center', inline: 'nearest' })
}

/* Follow The Target Word, Auto Scroll Only When The Target Moves. */
watch([sessionPlacedWordCount, currentAyahIndex], async () => {
  await nextTick()
  scrollBoardToTargetWord()
})
watch(surahDetail, async () => {
  await nextTick()
  scrollBoardToTargetWord()
})

/* Start Fresh, Then Resume The Unfinished Session Saved On The Server When There Is One. */
async function beginSession() {
  startNewSession()
  isRestoringProgress.value = true
  const progress = await fetchProgress()
  isRestoringProgress.value = false
  if (progress) {
    restoreProgress(progress)
  }
}

/* Put Every Counter Back Exactly As The Server Replayed It From The Saved Tap Log. */
function restoreProgress(progress: ArenaProgress) {
  const completedUnitCount = (surahDetail.value?.ayahs ?? []).slice(0, progress.ayahIndex).reduce((total, ayah) => total + ayah.words.length, 0)
  setupCurrentAyah(progress.ayahIndex)
  sessionEvents.value = progress.events
  remainingLives.value = progress.lives
  remainingHints.value = progress.remainingHints
  sessionScore.value = progress.score
  perfectFireCount.value = progress.perfectAyahCount
  ayahWrongTapCount.value = progress.wrongInAyah
  currentComboStreak.value = progress.combo
  maximumComboStreak.value = progress.maximumCombo
  correctTapCount.value = progress.correctCount
  wrongTapCount.value = progress.wrongCount
  totalTapCount.value = progress.correctCount + progress.wrongCount
  completedWordCount.value = completedUnitCount
  placedWordCount.value = progress.placedInAyah
  sessionProgressWordCount.value = completedUnitCount + progress.placedInAyah
  isGuideVisible.value = false
  fillVisibleChipList()
  toast.add({
    title: 'Sesi dilanjutkan',
    description: `Kamu lanjut dari ayat ${progress.ayahIndex + 1}.`,
    color: 'success',
    icon: 'i-lucide-history',
    actions: [{ label: 'Mulai Ulang', color: 'neutral', variant: 'outline', onClick: restartFromBeginning }]
  })
}

/* Throw Away The Saved Session And Play The Surah From The First Ayah Again. */
async function restartFromBeginning() {
  await discardProgress()
  startNewSession()
}

/* Start The Session When The Surah Loads And Restart It On Level Change. */
watch(surahDetail, beginSession, { immediate: true })

/* Save The Tap Log After Every Tap So Closing The Page Loses Nothing. */
watch(sessionEvents, (events) => {
  if (events !== '' && gamePhase.value !== 'finished' && gamePhase.value !== 'failed') {
    scheduleProgressSave(events)
  }
})

/* Save The Session On The Server As Soon As It Ends, A Session Without Taps Is Never Saved. */
watch(gamePhase, (phase) => {
  if ((phase === 'finished' || phase === 'failed') && sessionEvents.value !== '') {
    cancelProgressSave()
    saveSession({ surah: selectedSurahNumber.value, mode: 'arrangeayah', level: selectedLevel.value, events: sessionEvents.value })
  }
})
watch(selectedLevel, () => {
  if (surahDetail.value) {
    beginSession()
  }
})

/* Stop Audio And Clear Pending Timers When Leaving The Arena. */
onUnmounted(() => {
  boardScrollContainer.value?.removeEventListener('scroll', handleBoardScroll)
  window.removeEventListener('resize', handleViewportResize)
  stopAyahAudio()
  clearTargetSlotWrongState()
  if (ayahTransitionTimer.value) {
    clearTimeout(ayahTransitionTimer.value)
  }
  if (wrongChipTimer.value) {
    clearTimeout(wrongChipTimer.value)
  }
})
</script>

<template>
  <div class="arena-layout">
    <!-- Hidden Audio Element For Ayah Audio And Word Slices. -->
    <audio
      ref="audioElement"
      :src="audioSourceUrl"
      preload="auto"
      class="hidden"
      @timeupdate="handleAudioTimeUpdate"
      @error="handleAudioError"
    />

    <!-- Loading State While The Surah Is Fetched. -->
    <div v-if="isSurahLoading" class="mt-6 space-y-4">
      <USkeleton class="h-10 w-64" />
      <USkeleton class="h-24" />
      <USkeleton class="h-24" />
    </div>

    <!-- Error State When The Surah Cannot Be Loaded. -->
    <UAlert
      v-else-if="surahError || !surahDetail"
      class="mt-6"
      color="error"
      title="Surah gagal dimuat"
      description="Nomor surah tidak ditemukan di Juz 30."
    />

    <!-- Playable Arena For One Surah In Susun Ayat Mode. -->
    <div v-else class="arena-layout">
      <!-- Fixed Top Region, Header And Stats Stay Above The Board. -->
      <div class="arena-top">
      <!-- Panel Decor, Floating Rounded Shapes Behind The Panel Content. -->
      <ArenaPanelDecor />
      <!-- Arena Header, Reference Topbar Layout. -->
      <header :class="isArenaHeaderHidden ? 'arena-header-bar arena-header-bar-hidden' : 'arena-header-bar'">
        <UTooltip text="Keluar dari arena">
          <UButton
            icon="i-lucide-x"
            class="arena-header-button"
            aria-label="Keluar dari arena"
            to="/"
          />
        </UTooltip>
        <div class="min-w-0 flex-1 text-left">
          <h1 class="arena-header-title">
            {{ surahDetail.nameLatin }} · Surat {{ surahDetail.surah }}
          </h1>
          <p class="arena-header-subtitle">
            Susun Ayat · Level {{ selectedLevel }}
          </p>
        </div>
        <div class="flex items-center gap-1 sm:gap-2">
          <UTooltip text="Dengarkan ayat">
            <UButton class="arena-header-button" icon="i-lucide-mic" aria-label="Dengarkan ayat" @click="handleQariRequest">
              <span class="hidden sm:inline">Qari</span>
            </UButton>
          </UTooltip>
          <UTooltip text="Tampilkan atau sembunyikan terjemahan ayat">
            <UButton
              :class="isTranslationToggleActive ? 'arena-header-button arena-header-button-active' : 'arena-header-button'"
              icon="i-lucide-languages"
              :aria-pressed="isTranslationToggleActive"
              aria-label="Tampilkan atau sembunyikan terjemahan ayat"
              :disabled="selectedLevel === 3"
              @click="handleTranslationToggle"
            >
              <span class="hidden sm:inline">Arti</span>
            </UButton>
          </UTooltip>
          <UTooltip text="Tampilkan atau sembunyikan warna tajwid">
            <UButton
              :class="isTajweedEnabled ? 'arena-header-button arena-header-button-active' : 'arena-header-button'"
              icon="i-lucide-palette"
              :aria-pressed="isTajweedEnabled"
              aria-label="Tampilkan atau sembunyikan warna tajwid"
              @click="isTajweedEnabled = !isTajweedEnabled"
            >
              <span class="hidden sm:inline">Tajwid</span>
            </UButton>
          </UTooltip>
          <UTooltip :text="isSoundEnabled ? 'Matikan suara' : 'Nyalakan suara'">
            <UButton
              :class="isSoundEnabled ? 'arena-header-button arena-header-button-active' : 'arena-header-button'"
              :icon="isSoundEnabled ? 'i-lucide-volume-2' : 'i-lucide-volume-x'"
              :aria-pressed="isSoundEnabled"
              :aria-label="isSoundEnabled ? 'Matikan suara' : 'Nyalakan suara'"
              @click="handleSoundToggle"
            />
          </UTooltip>
          <UTooltip text="Ganti tema gelap dan terang">
            <UButton
              class="arena-header-button"
              :icon="isDarkModeActive ? 'i-lucide-sun' : 'i-lucide-moon'"
              :aria-label="isDarkModeActive ? 'Ganti ke tema terang' : 'Ganti ke tema gelap'"
              @click="toggleThemePainted"
            />
          </UTooltip>
        </div>
      </header>

      <!-- Lives, Surah Progress, And Score Row, Reference Stats Layout. -->
      <div class="arena-stats-row">
        <UTooltip :text="`Sisa nyawa ${remainingLives} dari 5`">
          <span class="inline-flex items-center gap-1" :aria-label="`Sisa nyawa ${remainingLives} dari 5`">
            <UIcon
              v-for="heartIndex in MAXIMUM_LIVES"
              :key="heartIndex"
              name="i-lucide-heart"
              :class="heartIndex <= remainingLives ? 'fill-rose-500 text-lg text-rose-500 sm:text-xl' : 'text-lg text-[#b7d2c6] dark:text-[#475569] sm:text-xl'"
            />
          </span>
        </UTooltip>
        <UProgress :model-value="surahProgressPercentage" :max="100" color="success" size="md" class="min-w-0 flex-1 sm:min-w-28" aria-label="Progres surat" />
        <span ref="scoreChipElement" class="arena-score-chip inline-flex items-center gap-1 font-display text-base font-semibold tabular-nums text-[#102a22] dark:text-[#f8fafc] sm:text-lg">
          <UIcon name="i-lucide-star" class="fill-amber-500 text-lg text-amber-500 sm:text-xl" />
          {{ sessionScore }}
        </span>
        <span ref="fireChipElement" class="arena-fire-chip inline-flex items-center gap-1 rounded-full bg-amber-400 px-2 py-1 font-display text-base font-semibold tabular-nums text-[#111827] sm:px-2.5 sm:text-lg" :aria-label="`Ayat sempurna ${perfectFireCount}`">
          🔥 {{ perfectFireCount }}
        </span>
      </div>

      </div>

      <!-- Scrollable Middle Region, Guide And Mushaf Board Scroll Here. -->
      <div ref="boardScrollContainer" class="arena-middle">
      <!-- Introductory Guide, Reference Panduan Awal Card. -->
      <div v-if="isGuideVisible && (gamePhase === 'playing' || gamePhase === 'ayahCompleted')" class="arena-guide-box">
        <div class="min-w-0 flex-1">
          <p class="arena-guide-step">
            Panduan Awal: Langkah {{ guideStepIndex + 1 }} dari {{ GUIDE_STEP_COUNT }}
          </p>
          <p class="arena-guide-title">
            {{ currentGuideStep.title }}
          </p>
          <p class="arena-guide-text">
            {{ currentGuideStep.text }}
          </p>
        </div>
        <div class="flex flex-wrap items-center gap-2">
          <UButton class="arena-tactile-button arena-tactile-button-secondary" @click="handleGuideDismiss">
            Lewati panduan
          </UButton>
          <UButton class="arena-tactile-button arena-tactile-button-emerald" @click="handleGuideAdvance">
            {{ guideStepIndex >= GUIDE_STEP_COUNT - 1 ? 'Mulai' : 'Lanjut' }}
          </UButton>
        </div>
      </div>
      <!-- Failed Session Card Shown When Lives Reach Zero. -->
      <UCard v-if="gamePhase === 'failed'" class="arena-tactile-card">
        <div class="py-4 text-center">
          <UIcon name="i-lucide-heart-crack" class="text-5xl text-error" />
          <h2 class="mt-3 font-display text-2xl font-semibold">
            Nyawa Habis
          </h2>
          <p class="mt-2 text-muted">
            Skor kamu {{ sessionScore }} dengan akurasi {{ sessionAccuracyPercentage }} persen, coba lagi yuk
          </p>
          <div class="mt-5 flex flex-wrap justify-center gap-2">
            <UButton class="arena-tactile-button arena-tactile-button-emerald" icon="i-lucide-rotate-ccw" @click="startNewSession">
              Coba Lagi
            </UButton>
            <UButton class="arena-tactile-button arena-tactile-button-secondary" icon="i-lucide-home" to="/">
              Kembali ke Hub
            </UButton>
          </div>
        </div>
      </UCard>

      <!-- Finished Session Card With Score, Accuracy, Combo, And Stars. -->
      <UCard v-else-if="gamePhase === 'finished'" class="arena-tactile-card">
        <div class="py-4 text-center">
          <h2 class="font-display text-2xl font-semibold">
            Masya Allah, Surah Selesai
          </h2>
          <div class="mt-4 flex justify-center gap-1">
            <StarRatingDisplay :stars="earnedStars" size-class="size-12" label="Bintang yang didapat" />
          </div>
          <p class="mt-3 text-muted">
            Kamu mendapat {{ earnedStars }} dari 3 bintang dan hadiah 1 nyawa
          </p>
          <p v-if="serverSessionResult" class="mt-1 text-sm text-muted">
            Saldo bintang bertambah {{ serverSessionResult.starsAwarded }}, hanya selisih dari hasil terbaik surah ini.
          </p>
          <div class="mx-auto mt-5 grid max-w-md grid-cols-2 gap-3 text-left">
            <UCard class="arena-tactile-card">
              <p class="text-sm text-muted">
                Skor Total
              </p>
              <p class="mt-1 font-display text-2xl font-semibold tabular-nums">
                {{ sessionScore }}
              </p>
            </UCard>
            <UCard class="arena-tactile-card">
              <p class="text-sm text-muted">
                Akurasi
              </p>
              <p class="mt-1 font-display text-2xl font-semibold tabular-nums">
                {{ sessionAccuracyPercentage }} persen
              </p>
            </UCard>
            <UCard class="arena-tactile-card">
              <p class="text-sm text-muted">
                Combo Tertinggi
              </p>
              <p class="mt-1 font-display text-2xl font-semibold tabular-nums">
                x{{ maximumComboStreak }}
              </p>
            </UCard>
            <UCard class="arena-tactile-card">
              <p class="text-sm text-muted">
                Ketukan Benar
              </p>
              <p class="mt-1 font-display text-2xl font-semibold tabular-nums">
                {{ correctTapCount }} dari {{ totalTapCount }}
              </p>
            </UCard>
            <UCard class="arena-tactile-card">
              <p class="text-sm text-muted">
                Ayat Sempurna
              </p>
              <p class="mt-1 font-display text-2xl font-semibold tabular-nums">
                🔥 {{ perfectFireCount }}
              </p>
            </UCard>
          </div>
          <div class="mt-5 flex flex-wrap justify-center gap-2">
            <UButton class="arena-tactile-button arena-tactile-button-emerald" icon="i-lucide-rotate-ccw" @click="startNewSession">
              Main Lagi
            </UButton>
            <UButton class="arena-tactile-button arena-tactile-button-secondary" icon="i-lucide-home" to="/">
              Kembali ke Hub
            </UButton>
          </div>
        </div>
      </UCard>

      <!-- Active Play Area With Whole Surah Board, Translation, And Word Chips. -->
      <template v-else-if="currentAyah">
        <!-- Mushaf Board With The Whole Surah As Ghost Words And Ayah Circles. -->
        <div class="arena-mushaf-board px-5 py-6 sm:px-8">
          <p v-if="showBasmalah" class="arena-basmalah font-quran" dir="rtl">
            {{ BASMALAH_TEXT }}
          </p>
          <div class="mt-5 min-h-24 text-center" dir="rtl">
            <template v-for="(boardAyah, boardAyahIndex) in surahDetail.ayahs" :key="boardAyah.number">
              <template v-for="(boardWord, boardWordIndex) in boardAyah.words" :key="boardWord.position">
                <span
                  v-if="boardWordIndex < boardAyah.words.length - 1"
                  :class="getBoardWordClass(boardAyahIndex, boardWord)"
                >
                  <span v-if="shouldShowBoardWordTajweed(boardAyahIndex, boardWord)" class="tajweed-word" dir="rtl">
                    <span
                      v-for="(tajweedSegment, tajweedSegmentIndex) in boardWord.tajweed ?? []"
                      :key="tajweedSegmentIndex"
                      :class="getTajweedSegmentClass(tajweedSegment.tajweedClass)"
                    >{{ tajweedSegment.text }}</span>
                  </span>
                  <template v-else>{{ getBoardWordText(boardAyahIndex, boardWord) }}</template>
                </span>
                <span v-else class="arena-ayah-number-group">
                  <span :class="getBoardWordClass(boardAyahIndex, boardWord)">
                    <span v-if="shouldShowBoardWordTajweed(boardAyahIndex, boardWord)" class="tajweed-word" dir="rtl">
                      <span
                        v-for="(tajweedSegment, tajweedSegmentIndex) in boardWord.tajweed ?? []"
                        :key="tajweedSegmentIndex"
                        :class="getTajweedSegmentClass(tajweedSegment.tajweedClass)"
                      >{{ tajweedSegment.text }}</span>
                    </span>
                    <template v-else>{{ getBoardWordText(boardAyahIndex, boardWord) }}</template>
                  </span>
                  <span class="arena-ayah-number-circle">
                    {{ toArabicIndicNumerals(boardAyah.number) }}
                  </span>
                </span>
              </template>
            </template>
          </div>
        </div>
      </template>
      </div>

      <!-- Fixed Bottom Region, Translation Instruction And Chips Stay Below The Board. -->
      <div v-if="currentAyah && (gamePhase === 'playing' || gamePhase === 'ayahCompleted')" class="arena-bottom">
      <!-- Panel Decor, Floating Rounded Shapes Behind The Panel Content. -->
      <ArenaPanelDecor />
        <!-- Translation Bar For The Ayah Currently Being Played. -->
        <div v-if="isTranslationToggleActive" ref="translationBarElement" class="arena-translation-bar">
          <span class="arena-translation-badge">
            <span class="arena-translation-badge-label">Ayat&nbsp;</span>{{ currentAyah.number }}
          </span>
          <p v-if="isTranslationVisible" class="arena-translation-text">
            {{ currentAyah.translationId }}
          </p>
          <p v-else class="arena-translation-text arena-translation-hidden">
            Terjemahan disembunyikan pada Level Mahir
          </p>
        </div>

        <!-- Instruction And Hint Row, Reference Word Bank Header. -->
        <div class="arena-instruction-row">
          <p class="arena-instruction-text">
            Pilih kata Arab berikutnya sesuai urutan ayat
          </p>
          <UButton
            class="arena-tactile-button arena-tactile-button-gold arena-hint-button"
            icon="i-lucide-lightbulb"
            :disabled="remainingHints <= 0 || gamePhase !== 'playing'"
            :aria-label="`Bantuan, sisa ${remainingHints}`"
            @click="handleHintRequest"
          >
            <span class="arena-hint-badge" aria-hidden="true">{{ remainingHints }}</span>
          </UButton>
        </div>

        <!-- Shuffled Word Chips, At Most Six Distinct Upcoming Words. -->
        <div class="word-bank-grid">
          <template v-for="(chipWord, chipIndex) in remainingChipList" :key="chipIndex">
            <UTooltip v-if="chipWord" :text="chipWord.word.translationId">
              <UButton size="sm"
                :class="wrongChipKey === `${chipWord.ayahIndex}-${chipWord.word.position}` ? 'arena-word-chip arena-word-chip-wrong arena-shake' : `arena-word-chip ${getArenaChipClass(chipIndex)}`"
                @click="handleWordChipTap(chipWord, $event)"
              >
                <span v-if="isTajweedEnabled && hasColouredTajweedSegments(chipWord.word)" class="tajweed-word font-quran arena-word-chip-text" dir="rtl">
                  <span
                    v-for="(tajweedSegment, tajweedSegmentIndex) in chipWord.word.tajweed ?? []"
                    :key="tajweedSegmentIndex"
                    :class="getTajweedSegmentClass(tajweedSegment.tajweedClass)"
                  >{{ tajweedSegment.text }}</span>
                </span>
                <span v-else class="font-quran arena-word-chip-text" dir="rtl">{{ chipWord.word.textUthmani }}</span>
              </UButton>
            </UTooltip>
            <div v-else class="arena-word-chip arena-word-chip-empty" aria-hidden="true" />
          </template>
        </div>
        <p v-if="hasNoVisibleChips" class="text-center text-sm text-muted">
          Semua kata sudah tersusun
        </p>
      </div>
    </div>
  </div>
</template>

<style scoped>
/* Short Horizontal Shake For A Wrongly Tapped Word Chip. */
@keyframes arena-shake {
  0%, 100% { transform: translateX(0); }
  25% { transform: translateX(-4px); }
  75% { transform: translateX(4px); }
}
.arena-shake {
  animation: arena-shake 0.3s ease-in-out 2;
}
</style>
