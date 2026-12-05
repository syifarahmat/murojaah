/* Paint Spill Theme Switch, Ported From The KoperTrack Theme Module.
   The New Theme Expands As A Circle From The Point That Was Clicked, Using
   The View Transitions API When Available. It Falls Back To An Instant
   Switch On Unsupported Browsers, On Keyboard Only Activation Without A
   Usable Target, Or When The User Prefers Reduced Motion. Adaptations For
   This Project: The Theme Itself Is Applied Through The Shared Nuxt Color
   Mode Preference, The Same Storage The Global Header Toggle Uses, So The
   Choice Persists Across Pages And Reloads; There Is No Primary Or Neutral
   Colour Picker Here, So Only The Theme Painted Functions Are Ported. The
   Theme Class Is Also Flipped Synchronously Inside The View Transition
   Callback, Because The Colour Mode Preference Only Flips That Class
   Through Async Watchers. The Instant Fallback Path Is Wrapped In The Short Colour Transition Window,
   Which KoperTrack Only Used For Its Colour Picker, So A Switch Without
   View Transitions Still Fades Smoothly Instead Of Snapping. */

/* Circle Reveal Duration, The KoperTrack Theme Paint Duration. */
const THEME_TRANSITION_DURATION_MILLISECONDS = 700

/* Dark Theme Class On The Document Element, Toggled Synchronously For The View Transition Snapshot. */
const DARK_THEME_CLASS_NAME = 'dark'

/* Colour Transition Window Cleanup Delay, Slightly Past The 300ms Window. */
const COLOR_TRANSITION_CLEANUP_DELAY_MILLISECONDS = 400

/* Last Pointer Position, Tracked Globally. Header Buttons Do Not Receive A
   Raw Mouse Event When They Are Activated, So Relying On The Handler Event
   Alone Always Falls Back To The Viewport Centre There. A Pointerdown
   Always Fires On The Exact Element The User Presses, Before Any Click
   Handler Runs, So It Is The Reliable Origin For The Reveal In Every Path. */
let lastPointerPosition: { x: number; y: number } | null = null

if (typeof window !== 'undefined') {
  window.addEventListener('pointerdown', (pointerEvent: PointerEvent) => {
    lastPointerPosition = { x: pointerEvent.clientX, y: pointerEvent.clientY }
  }, { passive: true })
}

/* Short Colour Transition Window, Enabled Only While A Colour Is Being
   Applied, Then Removed, So The Page Never Carries A Permanent Global
   Transition Rule That Would Slow Down Normal Hover And Layout Animations. */
let colorTransitionTimer: ReturnType<typeof setTimeout> | null = null

function withColorTransition(run: () => void): void {
  if (typeof document === 'undefined') {
    run()
    return
  }

  document.documentElement.classList.add('theme-color-animating')
  run()

  if (colorTransitionTimer) {
    clearTimeout(colorTransitionTimer)
  }
  colorTransitionTimer = setTimeout(() => {
    document.documentElement.classList.remove('theme-color-animating')
  }, COLOR_TRANSITION_CLEANUP_DELAY_MILLISECONDS)
}

function themePaintOrigin(event?: Event): { x: number; y: number } {
  if (event instanceof MouseEvent && (event.clientX !== 0 || event.clientY !== 0)) {
    return { x: event.clientX, y: event.clientY }
  }

  /* Keyboard Activation Has No Click Coordinates, So The Focused Item Itself
     Is The Best Origin, Ahead Of Any Stale Pointer Position From Earlier
     Mouse Movement. */
  if (event instanceof KeyboardEvent) {
    const target = (event.target as HTMLElement | null) ?? null
    const rect = target?.getBoundingClientRect?.()
    if (rect) {
      return { x: rect.left + rect.width / 2, y: rect.top + rect.height / 2 }
    }
  }

  if (lastPointerPosition) {
    return lastPointerPosition
  }

  const target = (event?.target as HTMLElement | null) ?? null
  const rect = target?.getBoundingClientRect?.()
  if (rect) {
    return { x: rect.left + rect.width / 2, y: rect.top + rect.height / 2 }
  }

  return { x: window.innerWidth / 2, y: window.innerHeight / 2 }
}

export function useThemeTransition() {
  const colorMode = useColorMode()

  /* Dark Mode Is Active When The Resolved Colour Mode Is Dark. */
  const isDarkModeActive = computed(() => colorMode.value === 'dark')

  function applyTheme(dark: boolean): void {
    colorMode.preference = dark ? 'dark' : 'light'
  }

  function applyThemePainted(event: Event | undefined, dark: boolean): void {
    if (isDarkModeActive.value === dark) {
      return
    }

    const doc = document as Document & {
      startViewTransition?: (callback: () => void) => { ready: Promise<void> }
    }
    const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches

    if (typeof doc.startViewTransition !== 'function' || prefersReducedMotion) {
      withColorTransition(() => applyTheme(dark))
      return
    }

    const { x, y } = themePaintOrigin(event)
    const endRadius = Math.hypot(
      Math.max(x, window.innerWidth - x),
      Math.max(y, window.innerHeight - y),
    )
    const transition = doc.startViewTransition(() => {
      applyTheme(dark)
      /* Flip The Theme Class Synchronously So The New Snapshot Already Carries The New Theme. */
      document.documentElement.classList.toggle(DARK_THEME_CLASS_NAME, dark)
    })

    transition.ready.then(() => {
      document.documentElement.animate(
        {
          clipPath: [
            `circle(0px at ${x}px ${y}px)`,
            `circle(${endRadius}px at ${x}px ${y}px)`,
          ],
        },
        {
          duration: THEME_TRANSITION_DURATION_MILLISECONDS,
          easing: 'ease-in-out',
          pseudoElement: '::view-transition-new(root)',
        },
      )
    }).catch(() => {
      /* Transition Aborted After The Theme Was Already Applied. */
    })
  }

  function toggleThemePainted(event?: Event): void {
    applyThemePainted(event, !isDarkModeActive.value)
  }

  return {
    isDarkModeActive,
    applyTheme,
    applyThemePainted,
    toggleThemePainted,
  }
}
