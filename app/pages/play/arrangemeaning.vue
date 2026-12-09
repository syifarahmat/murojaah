<script setup lang="ts">
usePageMeta('Susun Arti', 'Susun frasa terjemahan ayat Al-Quran sesuai urutannya sambil bermain.')
import { parseLevelQuery } from '~/utils/level'

definePageMeta({ layout: 'arena' })

/* Chip Shape, One Meaning Chunk From The Current Ayah Only. */
interface ArenaMeaningChunk {
  ayahIndex: number
  chunkIndex: number
  text: string
}

/* Guide Step Shape For The Introductory Arena Guide. */
interface ArenaGuideStep {
  title: string
  text: string
}

/* Game Phase Values For The Arena Session State Machine. */
type ArenaGamePhase = 'playing' | 'ayahCompleted' | 'failed' | 'finished'

const AYAH_TRANSITION_DELAY_MILLISECONDS = 1400
const AUDIO_END_PAUSE_MILLISECONDS = 500
const WRONG_CHIP_SHAKE_DURATION_MILLISECONDS = 600
const FLYING_REWARD_ANIMATION_DURATION_MILLISECONDS = 500
const FLYING_REWARD_TARGET_SCALE = 0.9
const REWARD_PULSE_DURATION_MILLISECONDS = 600
const GUIDE_STEP_COUNT = 3
const FIRST_AYAH_INDEX = 0

/* Level Names Shown In The Arena Header Subtitle. */
const arenaLevelNameByLevel: Record<number, string> = {
  1: 'Pemula',
  2: 'Menengah',
  3: 'Mahir'
}

/* Dark Chip Border Colors Cycle By Shuffled Chip Order, Reference Palette. */
const arenaChipClassByOrder: string[] = [
  'arena-word-chip-sky',
  'arena-word-chip-rose',
  'arena-word-chip-aqua',
  'arena-word-chip-honey',
  'arena-word-chip-sand',
  'arena-word-chip-mint'
]

/* Introductory Guide Steps, Authored For The Meaning Arrangement Mode. */
const arenaGuideStepList: ArenaGuideStep[] = [
  { title: 'Lihat papan ayat', text: 'Ayat Arab utuh tampil di papan, frasa terjemahannya masih acak di bawah.' },
  { title: 'Ketuk frasa terjemahan', text: 'Chip frasa sudah diacak, ketuk frasa yang benar sesuai urutan terjemahan ayat.' },
  { title: 'Susun frasa pertamamu', text: 'Ketuk frasa di bagian bawah yang cocok dengan awal terjemahan ayat ini.' }
]

/* Route Query Parameters Drive Surah And Level. */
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
const placedChunkCount = ref(0)
const completedChunkCount = ref(0)
const sessionProgressChunkCount = ref(0)
const shuffledChunkList = ref<ArenaMeaningChunk[]>([])
const gamePhase = ref<ArenaGamePhase>('playing')
const remainingLives = ref(MAXIMUM_LIVES)

/* Tap Log Sent To The Server, One Character Per Tap, The Server Replays It To Compute Score, Stars, And Lives. */
const sessionEvents = ref('')
const { player } = usePlayer()
const { serverSessionResult, saveSession } = useArenaSessionSaver()
const { fetchProgress, scheduleProgressSave, cancelProgressSave, discardProgress } = useArenaProgress(selectedSurahNumber, 'arrangemeaning', selectedLevel)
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
const wrongChunkKey = ref<string | null>(null)
const audioSourceUrl = ref('')
const audioFallbackToRemoteSourceActive = ref(false)
const ayahTransitionTimer = ref<ReturnType<typeof setTimeout> | null>(null)
const wrongChunkTimer = ref<ReturnType<typeof setTimeout> | null>(null)
const audioElement = ref<HTMLAudioElement | null>(null)
const isGuideVisible = ref(true)
const guideStepIndex = ref(0)
const isSoundEnabled = ref(false)
const isTajweedEnabled = ref(true)

/* Theme Switch, Shared Colour Mode Preference With The Painted Transition. */
const { isDarkModeActive, toggleThemePainted } = useThemeTransition()

/* Current Ayah Derived From The Loaded Surah And The Ayah Index. */
const currentAyah = computed(() => surahDetail.value?.ayahs[currentAyahIndex.value] ?? null)

/* Basmalah Is Shown For Every Surah Except At Taubah. */
const showBasmalah = computed(() => selectedSurahNumber.value !== 9)

/* Level One Shows The Full Ayah Translation As A Visual Hint. */
const isTranslationHintVisible = computed(() => selectedLevel.value === 1)

/* Level Two Shows Empty Slots For The Unplaced Chunks. */
const areChunkSlotsVisible = computed(() => selectedLevel.value === 2)

/* Level Name For The Arena Header Subtitle. */
const selectedLevelName = computed(() => arenaLevelNameByLevel[selectedLevel.value] ?? 'Pemula')

/* Current Guide Step, Clamped To The Guide Step List. */
const currentGuideStep = computed(() => {
  const selectedGuideStep = arenaGuideStepList[guideStepIndex.value] ?? arenaGuideStepList[GUIDE_STEP_COUNT - 1]
  return selectedGuideStep as ArenaGuideStep
})

/* Total Meaning Chunks Across The Whole Surah. */
const totalChunkCount = computed(() => {
  let runningChunkCount = 0
  for (const targetAyah of surahDetail.value?.ayahs ?? []) {
    runningChunkCount += targetAyah.artiChunks.length
  }
  return runningChunkCount
})

/* Placed Chunks Across The Whole Session, Board Display Counter Only. */
const sessionPlacedChunkCount = computed(() => completedChunkCount.value + placedChunkCount.value)

/* Session Progress As Placed Chunks Over Total Surah Chunks, Never Decreasing. */
const surahProgressPercentage = computed(() => {
  const totalChunks = totalChunkCount.value
  if (totalChunks === 0) {
    return 0
  }
  return Math.min(100, Math.round((sessionProgressChunkCount.value / totalChunks) * 100))
})

/* Placed Chunks Of The Current Ayah, In Translation Order. */
const placedChunkList = computed(() => {
  const targetAyah = currentAyah.value
  if (!targetAyah) {
    return []
  }
  return targetAyah.artiChunks.slice(0, placedChunkCount.value)
})

/* Unplaced Chunks Of The Current Ayah, Kept In Shuffled Order. */
const remainingChunkList = computed(() => shuffledChunkList.value.filter((meaningChunk) => {
  return meaningChunk.chunkIndex >= placedChunkCount.value
}))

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

/* Check Whether One Word Carries Any Coloured Tajweed Segment. */
function hasColouredTajweedSegments(word: SurahWord): boolean {
  return Array.isArray(word.tajweed) && word.tajweed.some((segment) => segment.tajweedClass !== null)
}

/* Tajweed Segment Colour Class, Plain Segments Inherit The Parent Colour. */
function getTajweedSegmentClass(tajweedClass: string | null): string {
  return tajweedClass ? `tajweed-${tajweedClass}` : 'tajweed-plain'
}

/* Count The Words Inside One Meaning Chunk For The Level Two Slot Hint. */
function countChunkWords(chunkText: string): number {
  return chunkText.split(' ').filter(Boolean).length
}

/* Chip Border Color Cycles By Shuffled Chip Order, Reference Palette. */
function getArenaChipClass(chipIndex: number): string {
  return arenaChipClassByOrder[chipIndex % arenaChipClassByOrder.length] as string
}

/* Shuffle One Item List With Fisher Yates Without Mutating The Source. */
function shuffleItemList<Item>(itemList: Item[]): Item[] {
  const shuffledItemList = [...itemList]
  for (let itemIndex = shuffledItemList.length - 1; itemIndex > 0; itemIndex--) {
    const randomIndex = Math.floor(Math.random() * (itemIndex + 1))
    const itemAtIndex = shuffledItemList[itemIndex] as Item
    const itemAtRandomIndex = shuffledItemList[randomIndex] as Item
    shuffledItemList[itemIndex] = itemAtRandomIndex
    shuffledItemList[randomIndex] = itemAtIndex
  }
  return shuffledItemList
}

/* Build The Shuffled Chip Pool From The Current Ayah Chunks Only. */
function buildChunkPool(ayahIndex: number) {
  const targetAyah = surahDetail.value?.ayahs[ayahIndex] ?? null
  if (!targetAyah) {
    shuffledChunkList.value = []
    return
  }
  const poolChunkList: ArenaMeaningChunk[] = targetAyah.artiChunks.map((chunkText, chunkIndex) => ({
    ayahIndex,
    chunkIndex,
    text: chunkText
  }))
  shuffledChunkList.value = shuffleItemList(poolChunkList)
}

/* Stop Any Playing Audio. */
function stopAyahAudio() {
  audioElement.value?.pause()
}

/* Prepare One Ayah For Play, Shuffling Chips And Resetting The Board. */
function setupCurrentAyah(ayahIndex: number) {
  const targetAyah = surahDetail.value?.ayahs[ayahIndex] ?? null
  if (!targetAyah) {
    return
  }
  stopAyahAudio()
  currentAyahIndex.value = ayahIndex
  placedChunkCount.value = 0
  ayahWrongTapCount.value = 0
  wrongChunkKey.value = null
  gamePhase.value = 'playing'
  audioFallbackToRemoteSourceActive.value = false
  audioSourceUrl.value = targetAyah.audioLocalPath ?? targetAyah.audioUrl
  buildChunkPool(ayahIndex)
  if (targetAyah.artiChunks.length === 0) {
    completeCurrentAyah()
  }
}

/* Reset The Whole Session And Start Again From The First Ayah. */
function startNewSession() {
  if (!surahDetail.value) {
    return
  }
  if (ayahTransitionTimer.value) {
    clearTimeout(ayahTransitionTimer.value)
  }
  if (wrongChunkTimer.value) {
    clearTimeout(wrongChunkTimer.value)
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
  completedChunkCount.value = 0
  sessionProgressChunkCount.value = 0
  isGuideVisible.value = true
  guideStepIndex.value = 0
  setupCurrentAyah(0)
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
    nextTick(() => scrollBoardToCurrentAyah())
  }
  completedChunkCount.value += targetAyah.artiChunks.length
  const isAudioPlaying = playFullAyahAudio()
  if (currentAyahIndex.value >= targetSurah.ayahs.length - 1) {
    gamePhase.value = 'finished'
    return
  }
  gamePhase.value = 'ayahCompleted'
  /* Wait For The Full Ayah Audio To End, Or Use The Short Delay When No Audio Plays. */
  isAudioPlaying.then((hasStarted) => {
    if (!hasStarted) {
      scheduleNextAyah(AYAH_TRANSITION_DELAY_MILLISECONDS)
    }
  })
}

/* Move To The Next Ayah After The Given Delay, Replacing Any Pending Transition. */
function scheduleNextAyah(delayMilliseconds: number) {
  if (ayahTransitionTimer.value) {
    clearTimeout(ayahTransitionTimer.value)
  }
  ayahTransitionTimer.value = setTimeout(() => {
    if (gamePhase.value === 'ayahCompleted') {
      setupCurrentAyah(currentAyahIndex.value + 1)
    }
  }, delayMilliseconds)
}

/* Advance To The Next Ayah Once The Full Ayah Audio Has Finished Playing. */
function handleAudioEnded() {
  if (gamePhase.value === 'ayahCompleted') {
    scheduleNextAyah(AUDIO_END_PAUSE_MILLISECONDS)
  }
}

/* Wait Until Audio Metadata Is Ready Before Seeking To A Start Position. */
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

/* Play Audio From One Second Offset, Falling Back To The Remote Source On Local Failure, Resolving True When Playback Started. */
async function playAudioFromSeconds(startSeconds: number, isForced = false): Promise<boolean> {
  const targetAudioElement = audioElement.value
  const targetAyah = currentAyah.value
  if (!targetAudioElement || !targetAyah || !(isSoundEnabled.value || isForced)) {
    return false
  }
  try {
    await waitForAudioMetadata()
    targetAudioElement.currentTime = startSeconds
    await targetAudioElement.play()
    return true
  }
  catch (audioPlaybackError) {
    if (audioFallbackToRemoteSourceActive.value) {
      return false
    }
    audioFallbackToRemoteSourceActive.value = true
    audioSourceUrl.value = targetAyah.audioUrl
    await nextTick()
    targetAudioElement.load()
    await waitForAudioMetadata()
    targetAudioElement.currentTime = startSeconds
    return targetAudioElement.play().then(() => true, () => false)
  }
}

/* Play The Whole Current Ayah Audio From The Beginning. */
function playFullAyahAudio(isForced = false) {
  return playAudioFromSeconds(0, isForced)
}

/* Switch To The Remote Audio Source When The Local File Fails To Load. */
function handleAudioError() {
  const targetAyah = currentAyah.value
  if (audioFallbackToRemoteSourceActive.value || !targetAyah || !audioSourceUrl.value.startsWith('/audio/')) {
    return
  }
  audioFallbackToRemoteSourceActive.value = true
  audioSourceUrl.value = targetAyah.audioUrl
}

/* Place The Next Correct Chunk In The Translation Line And Award Points. */
function placeCorrectChunk() {
  placedChunkCount.value += 1
  sessionProgressChunkCount.value += 1
  currentComboStreak.value += 1
  maximumComboStreak.value = Math.max(maximumComboStreak.value, currentComboStreak.value)
  sessionScore.value += POINTS_PER_CORRECT_UNIT
  correctTapCount.value += 1
  sessionEvents.value += ARENA_EVENT_CORRECT
  const targetAyah = currentAyah.value
  if (targetAyah && placedChunkCount.value >= targetAyah.artiChunks.length) {
    completeCurrentAyah()
  }
}

/* Handle One Wrong Tap, Losing One Life And Resetting The Combo Streak. */
function registerWrongTap(meaningChunk: ArenaMeaningChunk) {
  wrongTapCount.value += 1
  sessionEvents.value += ARENA_EVENT_WRONG
  ayahWrongTapCount.value += 1
  remainingLives.value -= 1
  currentComboStreak.value = 0
  wrongChunkKey.value = `${meaningChunk.ayahIndex}-${meaningChunk.chunkIndex}`
  if (wrongChunkTimer.value) {
    clearTimeout(wrongChunkTimer.value)
  }
  wrongChunkTimer.value = setTimeout(() => {
    wrongChunkKey.value = null
  }, WRONG_CHIP_SHAKE_DURATION_MILLISECONDS)
  if (remainingLives.value <= 0) {
    gamePhase.value = 'failed'
    stopAyahAudio()
  }
}

/* Handle One Meaning Chip Tap, Correct Chips Move To The Translation Line. */
function handleMeaningChipTap(meaningChunk: ArenaMeaningChunk) {
  if (gamePhase.value !== 'playing' || isRestoringProgress.value) {
    return
  }
  const targetAyah = currentAyah.value
  if (!targetAyah) {
    return
  }
  totalTapCount.value += 1
  const nextChunkText = targetAyah.artiChunks[placedChunkCount.value] as string | undefined
  if (meaningChunk.ayahIndex === currentAyahIndex.value && meaningChunk.text === nextChunkText) {
    /* Capture The Landing Slot Before Placement Fills It, Falling Back To The Ayah Badge. */
    const landingSlotElement = translationBarElement.value?.querySelector('.arti-chunk-slot') ?? translationBarElement.value?.querySelector('.arena-translation-badge') ?? null
    placeCorrectChunk()
    if (landingSlotElement) {
      animateFlyingScore(landingSlotElement)
    }
    return
  }
  registerWrongTap(meaningChunk)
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

/* Animate A Green Plus Ten Text From The Placed Chunk Slot To The Star Score Chip. */
function animateFlyingScore(startElement: Element) {
  animateFlyingReward(startElement, scoreChipElement.value, 'arena-score-fly-clone', `+${POINTS_PER_CORRECT_UNIT}`, 'arena-score-pulse')
}

/* Animate A Fire Icon From The Ayah Number Badge To The Perfect Ayah Fire Chip. */
function animateFlyingFire() {
  const badgeElement = translationBarElement.value?.querySelector('.arena-translation-badge') ?? null
  const startElement = badgeElement ?? findCurrentAyahBoardElement()
  if (!startElement) {
    return
  }
  animateFlyingReward(startElement, fireChipElement.value, 'arena-fire-fly-clone', '🔥', 'arena-fire-pulse')
}

/* Find The Current Ayah Board Span, Used When The Ayah Badge Is Unavailable. */
function findCurrentAyahBoardElement(): Element | null {
  return boardScrollContainer.value?.querySelector('.arti-current-ayah') ?? null
}

/* Use One Hint To Place The Next Correct Chunk For A Fixed Reward. */
function handleHintRequest() {
  const targetAyah = currentAyah.value
  if (gamePhase.value !== 'playing' || isRestoringProgress.value || !targetAyah || remainingHints.value <= 0 || placedChunkCount.value >= targetAyah.artiChunks.length) {
    return
  }
  placedChunkCount.value += 1
  sessionProgressChunkCount.value += 1
  remainingHints.value -= 1
  sessionEvents.value += ARENA_EVENT_HINT
  sessionScore.value += POINTS_PER_HINT
  if (placedChunkCount.value >= targetAyah.artiChunks.length) {
    completeCurrentAyah()
  }
}

/* Advance The Introductory Guide Or Dismiss It On The Last Step. */
function handleGuideAdvance() {
  if (guideStepIndex.value >= GUIDE_STEP_COUNT - 1) {
    isGuideVisible.value = false
    nextTick(() => scrollBoardToCurrentAyah())
    return
  }
  guideStepIndex.value += 1
}

/* Dismiss The Introductory Guide Without Finishing Its Steps. */
function handleGuideDismiss() {
  isGuideVisible.value = false
  nextTick(() => scrollBoardToCurrentAyah())
}

/* Toggle Word And Ayah Audio Playback On And Off. */
function handleSoundToggle() {
  isSoundEnabled.value = !isSoundEnabled.value
  if (!isSoundEnabled.value) {
    stopAyahAudio()
    if (gamePhase.value === 'ayahCompleted') {
      scheduleNextAyah(AYAH_TRANSITION_DELAY_MILLISECONDS)
    }
  }
}

/* Play The Whole Current Ayah Audio From The Qari Header Button. */
function handleListenRequest() {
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

/* Scroll The Board So The Current Ayah Stays Visible In The Middle. */
function scrollBoardToCurrentAyah() {
  /* The Guide Sits At The Top Of The Scroll Region, So Auto Scroll
     Waits Until The Guide Is Dismissed, Otherwise The Guide Would
     Scroll Out Of View On Session Start. */
  if (isGuideVisible.value) {
    return
  }
  const currentAyahElement = boardScrollContainer.value?.querySelector('.arti-current-ayah')
  if (!currentAyahElement) {
    return
  }
  ignoreBoardScrollUntil.value = Date.now() + PROGRAMMATIC_SCROLL_IGNORE_DURATION_MILLISECONDS
  currentAyahElement.scrollIntoView({ behavior: 'smooth', block: 'center', inline: 'nearest' })
}

/* Follow The Current Ayah, Auto Scroll Only When The Ayah Moves. */
watch([sessionProgressChunkCount, currentAyahIndex], async () => {
  await nextTick()
  scrollBoardToCurrentAyah()
})
watch(surahDetail, async () => {
  await nextTick()
  scrollBoardToCurrentAyah()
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
  const completedUnitCount = (surahDetail.value?.ayahs ?? []).slice(0, progress.ayahIndex).reduce((total, ayah) => total + ayah.artiChunks.length, 0)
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
  completedChunkCount.value = completedUnitCount
  placedChunkCount.value = progress.placedInAyah
  sessionProgressChunkCount.value = completedUnitCount + progress.placedInAyah
  isGuideVisible.value = false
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
    saveSession({ surah: selectedSurahNumber.value, mode: 'arrangemeaning', level: selectedLevel.value, events: sessionEvents.value })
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
  if (ayahTransitionTimer.value) {
    clearTimeout(ayahTransitionTimer.value)
  }
  if (wrongChunkTimer.value) {
    clearTimeout(wrongChunkTimer.value)
  }
})
</script>

<template>
  <div class="arena-layout">
    <!-- Hidden Audio Element For Full Ayah Audio Playback. -->
    <audio
      ref="audioElement"
      :src="audioSourceUrl"
      preload="auto"
      class="hidden"
      @error="handleAudioError"
      @ended="handleAudioEnded"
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
      description="Nomor surah tidak ditemukan."
    />

    <!-- Playable Arena For One Surah In Susun Arti Mode. -->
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
            Susun Arti · Level {{ selectedLevel }} ~ {{ selectedLevelName }}
          </p>
        </div>
        <div class="flex items-center gap-1 sm:gap-2">
          <UTooltip text="Dengarkan ayat">
            <UButton class="arena-header-button" icon="i-lucide-volume-2" aria-label="Dengarkan ayat" @click="handleListenRequest">
              <span class="hidden sm:inline">Dengarkan</span>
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

      <!-- Active Play Area With Whole Surah Board, Translation Line, And Meaning Chips. -->
      <template v-else-if="currentAyah">
        <!-- Mushaf Board With The Whole Surah Arabic Text And Ayah Circles. -->
        <div class="arena-mushaf-board px-5 py-6 sm:px-8">
          <p v-if="showBasmalah" class="arena-basmalah font-quran" dir="rtl">
            {{ BASMALAH_TEXT }}
          </p>
          <div class="mt-5 min-h-24 text-center" dir="rtl">
            <template v-for="(boardAyah, boardAyahIndex) in surahDetail.ayahs" :key="boardAyah.number">
              <span :class="boardAyahIndex === currentAyahIndex ? 'arti-current-ayah font-quran text-3xl sm:text-4xl' : 'font-quran text-3xl sm:text-4xl'">
                <template v-for="(boardWord, boardWordIndex) in boardAyah.words" :key="boardWord.position">
                  <template v-if="boardWordIndex < boardAyah.words.length - 1">
                    <span v-if="isTajweedEnabled && hasColouredTajweedSegments(boardWord)" class="tajweed-word" dir="rtl">
                      <span
                        v-for="(tajweedSegment, tajweedSegmentIndex) in boardWord.tajweed ?? []"
                        :key="tajweedSegmentIndex"
                        :class="getTajweedSegmentClass(tajweedSegment.tajweedClass)"
                      >{{ tajweedSegment.text }}</span>
                    </span>
                    <template v-else>{{ boardWord.textUthmani }}</template>
                    {{ ' ' }}
                  </template>
                  <span v-else class="arena-ayah-number-group">
                    <span v-if="isTajweedEnabled && hasColouredTajweedSegments(boardWord)" class="tajweed-word" dir="rtl">
                      <span
                        v-for="(tajweedSegment, tajweedSegmentIndex) in boardWord.tajweed ?? []"
                        :key="tajweedSegmentIndex"
                        :class="getTajweedSegmentClass(tajweedSegment.tajweedClass)"
                      >{{ tajweedSegment.text }}</span>
                    </span>
                    <template v-else>{{ boardWord.textUthmani }}</template>
                    <span class="arena-ayah-number-circle">
                      {{ toArabicIndicNumerals(boardAyah.number) }}
                    </span>
                  </span>
                </template>
              </span>
              {{ ' ' }}
            </template>
          </div>
        </div>
      </template>
      </div>

      <!-- Fixed Bottom Region, Translation Instruction And Chips Stay Below The Board. -->
      <div v-if="currentAyah && (gamePhase === 'playing' || gamePhase === 'ayahCompleted')" class="arena-bottom">
      <!-- Panel Decor, Floating Rounded Shapes Behind The Panel Content. -->
      <ArenaPanelDecor />
        <!-- Translation Assembly Line For The Ayah Currently Being Played. -->
        <div ref="translationBarElement" class="arena-translation-bar arena-translation-bar-arti">
          <span class="arena-translation-badge">
            <span class="arena-translation-badge-label">Ayat&nbsp;</span>{{ currentAyah.number }}
          </span>
          <div class="min-w-0 flex-1">
            <div class="flex flex-wrap items-center gap-2">
              <span
                v-for="(placedChunk, placedChunkIndex) in placedChunkList"
                :key="placedChunkIndex"
                class="arti-placed-chunk"
              >
                {{ placedChunk }}
              </span>
              <template v-if="areChunkSlotsVisible">
                <span
                  v-for="(remainingChunk, remainingChunkIndex) in remainingChunkList"
                  :key="`${remainingChunk.ayahIndex}-${remainingChunk.chunkIndex}`"
                  class="arti-chunk-slot"
                >
                  {{ countChunkWords(remainingChunk.text) }} kata
                </span>
              </template>
              <span v-if="placedChunkList.length === 0 && !areChunkSlotsVisible && !isTranslationHintVisible" class="arena-translation-text arena-translation-hidden">
                Susun frasa terjemahan ayat ini
              </span>
            </div>
            <p v-if="isTranslationHintVisible" class="arti-translation-hint">
              Petunjuk: {{ currentAyah.translationId }}
            </p>
          </div>
        </div>

        <!-- Instruction And Hint Row, Reference Word Bank Header. -->
        <div class="arena-instruction-row">
          <p class="arena-instruction-text">
            Pilih frasa terjemahan berikutnya sesuai urutan ayat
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

        <!-- Shuffled Meaning Chips From The Current Ayah. -->
        <div class="word-bank-grid">
          <UButton size="sm"
            v-for="(meaningChunk, chipIndex) in remainingChunkList"
            :key="`${meaningChunk.ayahIndex}-${meaningChunk.chunkIndex}`"
            :class="wrongChunkKey === `${meaningChunk.ayahIndex}-${meaningChunk.chunkIndex}` ? 'arena-word-chip arena-word-chip-wrong arena-shake' : `arena-word-chip ${getArenaChipClass(chipIndex)}`"
            @click="handleMeaningChipTap(meaningChunk)"
          >
            <span class="text-lg font-bold leading-snug">{{ meaningChunk.text }}</span>
          </UButton>
        </div>
        <p v-if="remainingChunkList.length === 0" class="text-center text-sm text-muted">
          Semua frasa sudah tersusun
        </p>
      </div>
    </div>
  </div>
</template>

<style scoped>
/* Short Horizontal Shake For A Wrongly Tapped Meaning Chip. */
@keyframes arena-shake {
  0%, 100% { transform: translateX(0); }
  25% { transform: translateX(-4px); }
  75% { transform: translateX(4px); }
}
.arena-shake {
  animation: arena-shake 0.3s ease-in-out 2;
}

/* Current Ayah Highlight On The Mushaf Board, Soft Emerald Wash. */
.arti-current-ayah {
  padding: 2px 10px;
  border-radius: 12px;
  background: rgba(16, 185, 129, 0.18);
}

/* Placed Meaning Chunk Pill In The Translation Assembly Line. */
.arti-placed-chunk {
  display: inline-flex;
  align-items: center;
  padding: 6px 12px;
  border-radius: 999px;
  background: #10b981;
  color: #ffffff;
  font-size: 0.94rem;
  font-weight: 700;
  line-height: 1.4;
}

/* Empty Slot For One Unplaced Chunk, Level Two Structural Hint. */
.arti-chunk-slot {
  display: inline-flex;
  align-items: center;
  min-height: 38px;
  padding: 6px 14px;
  border-radius: 12px;
  border: 2px dashed #b47a00;
  background: transparent;
  color: var(--reference-ink-muted);
  font-size: 0.88rem;
  font-weight: 700;
}

/* Level One Full Translation Hint Below The Placed Chunks. */
.arti-translation-hint {
  margin: 10px 0 0;
  font-size: 0.94rem;
  font-weight: 600;
  color: var(--reference-ink);
  line-height: 1.5;
}
</style>
