import { useCallback, useEffect, useRef, useState } from 'react'
import { DisplayControls } from '../components/DisplayControls'
import { DisplayFooter } from '../components/DisplayFooter'
import { DisplayGrid } from '../components/DisplayGrid'
import { DisplayHeader } from '../components/DisplayHeader'
import { useDisplayBoard } from '../hooks/useDisplayBoard'
import type { DisplayDay } from '../types/display.types'

const TODAY_SLIDE_MS = 22_000
const UPCOMING_SLIDE_MS = 9_000
const PROGRESS_TICK_MS = 100
const CONTROLS_HIDE_MS = 3_500
const EMPTY_DAYS: DisplayDay[] = []

function getCurrentHourWIB(date: Date): string {
  const hour = new Intl.DateTimeFormat('en-GB', {
    hour: '2-digit',
    hour12: false,
    timeZone: 'Asia/Jakarta',
  }).format(date)
  return `${hour.padStart(2, '0')}:00`
}

export function ScheduleDisplayPage() {
  const boardQuery = useDisplayBoard(4)
  const board = boardQuery.data
  const days = board?.days ?? EMPTY_DAYS

  // Keep local digital clock synced to server_time offset without extra re-renders
  const clockOffsetMsRef = useRef(0)
  const [now, setNow] = useState(() => new Date())

  // Display controls state
  const [dark, setDark] = useState(true)
  const [showLabels, setShowLabels] = useState(true)
  const [isPaused, setIsPaused] = useState(false)
  const [isFullscreen, setIsFullscreen] = useState(false)
  const [controlsVisible, setControlsVisible] = useState(true)

  // Weighted auto-slide state (single pure state to guarantee sequential slides under React StrictMode)
  const [carousel, setCarousel] = useState({ index: 0, elapsedMs: 0 })
  const daysRef = useRef(days)
  const hideTimerRef = useRef<number | null>(null)

  useEffect(() => {
    daysRef.current = days
  }, [days])

  // Sync server clock offset whenever new server_time arrives
  useEffect(() => {
    if (!board?.server_time) return
    const parsed = Date.parse(board.server_time)
    if (!Number.isNaN(parsed)) {
      clockOffsetMsRef.current = parsed - Date.now()
    }
  }, [board?.server_time])

  // 1-second realtime clock tick
  useEffect(() => {
    const id = window.setInterval(() => {
      setNow(new Date(Date.now() + clockOffsetMsRef.current))
    }, 1000)
    return () => window.clearInterval(id)
  }, [])

  const safeSlideIndex = days.length > 0 ? carousel.index % days.length : 0
  const activeDay = days[safeSlideIndex]
  const currentDurationMs =
    (activeDay?.day_offset ?? 0) === 0 ? TODAY_SLIDE_MS : UPCOMING_SLIDE_MS

  // Weighted carousel timer (pure state transition; never skips slides in StrictMode)
  useEffect(() => {
    if (isPaused || days.length <= 1) return
    const id = window.setInterval(() => {
      const currentDays = daysRef.current
      if (currentDays.length <= 1) return
      setCarousel((prev) => {
        const idx = prev.index % currentDays.length
        const duration =
          (currentDays[idx]?.day_offset ?? 0) === 0 ? TODAY_SLIDE_MS : UPCOMING_SLIDE_MS
        const nextElapsed = prev.elapsedMs + PROGRESS_TICK_MS
        if (nextElapsed >= duration) {
          return { index: (idx + 1) % currentDays.length, elapsedMs: 0 }
        }
        return { index: idx, elapsedMs: nextElapsed }
      })
    }, PROGRESS_TICK_MS)
    return () => window.clearInterval(id)
  }, [isPaused, days.length])

  const goToSlide = useCallback(
    (index: number) => {
      if (days.length === 0) return
      const wrapped = ((index % days.length) + days.length) % days.length
      setCarousel({ index: wrapped, elapsedMs: 0 })
    },
    [days.length],
  )

  const toggleFullscreen = useCallback(async () => {
    try {
      if (!document.fullscreenElement) {
        await document.documentElement.requestFullscreen()
      } else {
        await document.exitFullscreen()
      }
    } catch {
      // Ignore fullscreen rejection in unsupported browsers
    }
  }, [])

  // Track fullscreen changes
  useEffect(() => {
    const onFsChange = () => setIsFullscreen(Boolean(document.fullscreenElement))
    document.addEventListener('fullscreenchange', onFsChange)
    return () => document.removeEventListener('fullscreenchange', onFsChange)
  }, [])

  // Screen Wake Lock API to keep TV LED awake 24/7
  useEffect(() => {
    let sentinel: { release?: () => Promise<void> } | null = null
    const nav = navigator as Navigator & {
      wakeLock?: { request: (type: 'screen') => Promise<{ release?: () => Promise<void> }> }
    }
    const acquire = async () => {
      try {
        if (nav.wakeLock && document.visibilityState === 'visible') {
          sentinel = await nav.wakeLock.request('screen')
        }
      } catch {
        // Ignore if unsupported or blocked
      }
    }
    void acquire()
    const onVisibility = () => {
      if (document.visibilityState === 'visible') {
        void acquire()
      }
    }
    document.addEventListener('visibilitychange', onVisibility)
    return () => {
      document.removeEventListener('visibilitychange', onVisibility)
      void sentinel?.release?.()
    }
  }, [])

  // Auto-hide controls after cursor inactivity
  const revealControls = useCallback(() => {
    setControlsVisible(true)
    if (hideTimerRef.current) window.clearTimeout(hideTimerRef.current)
    hideTimerRef.current = window.setTimeout(() => {
      setControlsVisible(false)
    }, CONTROLS_HIDE_MS)
  }, [])

  useEffect(() => {
    hideTimerRef.current = window.setTimeout(() => {
      setControlsVisible(false)
    }, CONTROLS_HIDE_MS)
    return () => {
      if (hideTimerRef.current) window.clearTimeout(hideTimerRef.current)
    }
  }, [])

  // Keyboard shortcuts for operator convenience
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.code === 'Space') {
        e.preventDefault()
        setIsPaused((p) => !p)
        revealControls()
      } else if (e.code === 'ArrowRight') {
        goToSlide(safeSlideIndex + 1)
        revealControls()
      } else if (e.code === 'ArrowLeft') {
        goToSlide(safeSlideIndex - 1)
        revealControls()
      } else if (e.key === 'f' || e.key === 'F') {
        void toggleFullscreen()
      }
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [goToSlide, safeSlideIndex, toggleFullscreen, revealControls])

  const currentHourWIB = getCurrentHourWIB(now)
  const slideProgress = currentDurationMs > 0 ? carousel.elapsedMs / currentDurationMs : 0

  return (
    <div
      onMouseMove={revealControls}
      onTouchStart={revealControls}
      className={`flex h-screen w-screen flex-col overflow-hidden select-none ${
        dark ? 'bg-[#060B14] text-white' : 'bg-[#F3F6F4] text-ink'
      }`}
    >
      <DisplayHeader
        dark={dark}
        now={now}
        activeDay={activeDay}
        days={days}
        activeSlideIndex={safeSlideIndex}
        slideProgress={slideProgress}
        isPaused={isPaused}
        isOffline={boardQuery.isError}
        isFetching={boardQuery.isFetching}
        onSelectSlide={goToSlide}
      />

      {boardQuery.isLoading && !board ? (
        <div className="flex flex-1 flex-col items-center justify-center gap-3">
          <div className="h-10 w-10 animate-spin rounded-full border-4 border-emerald-400 border-t-transparent" />
          <p className="font-display text-base font-bold tracking-wide text-slate-300">
            Memuat Papan Jadwal Realtime Noel Futsal...
          </p>
        </div>
      ) : (
        <DisplayGrid
          dark={dark}
          day={activeDay}
          currentHourWIB={currentHourWIB}
          showLabels={showLabels}
        />
      )}

      <DisplayFooter dark={dark} day={activeDay} />

      <DisplayControls
        visible={controlsVisible}
        dark={dark}
        isPaused={isPaused}
        isFullscreen={isFullscreen}
        showLabels={showLabels}
        isFetching={boardQuery.isFetching}
        onPrev={() => goToSlide(safeSlideIndex - 1)}
        onNext={() => goToSlide(safeSlideIndex + 1)}
        onTogglePause={() => setIsPaused((p) => !p)}
        onToggleFullscreen={() => void toggleFullscreen()}
        onToggleTheme={() => setDark((d) => !d)}
        onToggleLabels={() => setShowLabels((l) => !l)}
        onRefresh={() => void boardQuery.refetch()}
      />
    </div>
  )
}

export default ScheduleDisplayPage
