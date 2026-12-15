import {
  ChevronLeft,
  ChevronRight,
  Eye,
  EyeOff,
  Maximize2,
  Minimize2,
  Moon,
  Pause,
  Play,
  RefreshCw,
  Sun,
} from 'lucide-react'

interface DisplayControlsProps {
  visible: boolean
  dark: boolean
  isPaused: boolean
  isFullscreen: boolean
  showLabels: boolean
  isFetching: boolean
  onPrev: () => void
  onNext: () => void
  onTogglePause: () => void
  onToggleFullscreen: () => void
  onToggleTheme: () => void
  onToggleLabels: () => void
  onRefresh: () => void
}

export function DisplayControls({
  visible,
  dark,
  isPaused,
  isFullscreen,
  showLabels,
  isFetching,
  onPrev,
  onNext,
  onTogglePause,
  onToggleFullscreen,
  onToggleTheme,
  onToggleLabels,
  onRefresh,
}: DisplayControlsProps) {
  const btnClass =
    'flex h-9 w-9 items-center justify-center rounded-lg text-white/90 hover:bg-white/15 active:scale-95 transition'

  return (
    <div
      className={`fixed right-5 bottom-12 z-50 flex items-center gap-1 rounded-xl border border-white/15 bg-slate-950/90 p-1.5 shadow-2xl backdrop-blur-md transition-opacity duration-300 ${
        visible ? 'opacity-100' : 'pointer-events-none opacity-0'
      }`}
      aria-label="Kontrol Layar TV"
    >
      <button type="button" onClick={onPrev} className={btnClass} title="Hari Sebelumnya (←)">
        <ChevronLeft className="h-4 w-4" />
      </button>
      <button
        type="button"
        onClick={onTogglePause}
        className={btnClass}
        title={isPaused ? 'Lanjutkan Auto-Slide (Spasi)' : 'Jeda Auto-Slide (Spasi)'}
      >
        {isPaused ? <Play className="h-4 w-4 text-emerald-400" /> : <Pause className="h-4 w-4" />}
      </button>
      <button type="button" onClick={onNext} className={btnClass} title="Hari Berikutnya (→)">
        <ChevronRight className="h-4 w-4" />
      </button>

      <div className="mx-1 h-5 w-px bg-white/15" />

      <button
        type="button"
        onClick={onToggleLabels}
        className={btnClass}
        title={showLabels ? 'Sembunyikan Nama Pemesan' : 'Tampilkan Nama Pemesan'}
      >
        {showLabels ? <Eye className="h-4 w-4 text-emerald-400" /> : <EyeOff className="h-4 w-4" />}
      </button>
      <button
        type="button"
        onClick={onToggleTheme}
        className={btnClass}
        title={dark ? 'Ganti ke Tema Terang' : 'Ganti ke Tema Gelap (TV LED)'}
      >
        {dark ? <Sun className="h-4 w-4 text-amber-300" /> : <Moon className="h-4 w-4" />}
      </button>
      <button type="button" onClick={onRefresh} className={btnClass} title="Sinkronkan Sekarang">
        <RefreshCw className={`h-4 w-4 ${isFetching ? 'animate-spin' : ''}`} />
      </button>
      <button
        type="button"
        onClick={onToggleFullscreen}
        className={btnClass}
        title={isFullscreen ? 'Keluar Layar Penuh (F)' : 'Layar Penuh (F)'}
      >
        {isFullscreen ? <Minimize2 className="h-4 w-4" /> : <Maximize2 className="h-4 w-4" />}
      </button>
    </div>
  )
}
