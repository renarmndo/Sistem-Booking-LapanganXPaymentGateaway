import { Radio, WifiOff } from 'lucide-react'
import type { DisplayDay } from '../types/display.types'

interface DisplayHeaderProps {
  dark: boolean
  now: Date
  activeDay: DisplayDay | undefined
  days: DisplayDay[]
  activeSlideIndex: number
  slideProgress: number
  isPaused: boolean
  isOffline: boolean
  isFetching: boolean
  onSelectSlide: (index: number) => void
}

function getSlideShortLabel(offset: number): string {
  if (offset === 0) return 'HARI INI'
  if (offset === 1) return 'BESOK'
  if (offset === 2) return 'LUSA'
  return `H+${offset}`
}

function formatFullDateID(dateStr: string): string {
  const [y, m, d] = dateStr.split('-').map(Number)
  if (!y || !m || !d) return dateStr
  const dt = new Date(y, m - 1, d)
  return new Intl.DateTimeFormat('id-ID', {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  }).format(dt)
}

function formatTodayShortID(now: Date): string {
  return new Intl.DateTimeFormat('id-ID', {
    weekday: 'long',
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    timeZone: 'Asia/Jakarta',
  }).format(now)
}

function formatClockWIB(now: Date): string {
  return new Intl.DateTimeFormat('id-ID', {
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
    hour12: false,
    timeZone: 'Asia/Jakarta',
  })
    .format(now)
    .replace(/\./g, ':')
}

export function DisplayHeader({
  dark,
  now,
  activeDay,
  days,
  activeSlideIndex,
  slideProgress,
  isPaused,
  isOffline,
  isFetching,
  onSelectSlide,
}: DisplayHeaderProps) {
  const isTodaySlide = (activeDay?.day_offset ?? 0) === 0

  return (
    <header
      className={
        dark
          ? 'relative shrink-0 border-b border-white/10 bg-[#0B1220] px-5 py-3 shadow-lg'
          : 'relative shrink-0 border-b border-line bg-primary-900 px-5 py-3 text-white shadow-md'
      }
    >
      <div className="grid grid-cols-12 items-center gap-4">
        {/* Left: Brand & Live Status */}
        <div className="col-span-4 flex items-center gap-3.5">
          <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-emerald-500/15 ring-1 ring-emerald-400/40">
            <span className="font-display text-xl font-black tracking-tight text-emerald-400">
              NF
            </span>
          </div>
          <div className="min-w-0">
            <div className="flex items-center gap-2.5">
              <h1 className="truncate font-display text-xl font-black tracking-wide text-white xl:text-2xl">
                NOEL FUTSAL
              </h1>
              {isOffline ? (
                <span className="inline-flex items-center gap-1.5 rounded-full bg-amber-500/20 px-2.5 py-0.5 text-[11px] font-bold tracking-wider text-amber-300 ring-1 ring-amber-400/40">
                  <WifiOff className="h-3 w-3" aria-hidden="true" />
                  RECONNECTING
                </span>
              ) : (
                <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-500/20 px-2.5 py-0.5 text-[11px] font-bold tracking-wider text-emerald-300 ring-1 ring-emerald-400/40">
                  <Radio
                    className={`h-3 w-3 ${isFetching ? 'animate-spin' : 'animate-pulse'}`}
                    aria-hidden="true"
                  />
                  LIVE
                </span>
              )}
            </div>
            <p className="text-xs font-medium tracking-widest text-slate-300/80 uppercase">
              Papan Jadwal Lapangan Realtime
            </p>
          </div>
        </div>

        {/* Center: Active Slide Day Banner + Day Tabs */}
        <div className="col-span-4 flex flex-col items-center justify-center gap-1.5">
          <div className="flex items-center gap-2.5">
            <span
              className={
                isTodaySlide
                  ? 'rounded-md bg-emerald-500 px-3 py-0.5 font-display text-xs font-black tracking-wider text-slate-950 shadow-sm shadow-emerald-500/40 xl:text-sm'
                  : 'rounded-md bg-sky-400 px-3 py-0.5 font-display text-xs font-black tracking-wider text-slate-950 shadow-sm shadow-sky-400/40 xl:text-sm'
              }
            >
              {activeDay ? getSlideShortLabel(activeDay.day_offset) : 'HARI INI'}
            </span>
            <span className="font-display text-base font-bold text-white xl:text-xl">
              {activeDay ? formatFullDateID(activeDay.date) : formatTodayShortID(now)}
            </span>
          </div>

          {/* Slide selector pills */}
          {days.length > 1 ? (
            <div className="flex items-center gap-1.5">
              {days.map((d, idx) => {
                const isActive = idx === activeSlideIndex
                return (
                  <button
                    key={d.date}
                    type="button"
                    onClick={() => onSelectSlide(idx)}
                    className={
                      isActive
                        ? 'rounded-full bg-white px-2.5 py-0.5 text-[10px] font-extrabold tracking-wide text-slate-950 transition'
                        : 'rounded-full bg-white/10 px-2.5 py-0.5 text-[10px] font-semibold tracking-wide text-slate-300 hover:bg-white/20 transition'
                    }
                  >
                    {getSlideShortLabel(d.day_offset)}
                  </button>
                )
              })}
              {isPaused ? (
                <span className="ml-1 rounded bg-amber-500/25 px-1.5 py-0.5 text-[10px] font-bold text-amber-300">
                  JEDA
                </span>
              ) : null}
            </div>
          ) : null}
        </div>

        {/* Right: Giant Digital Clock WIB */}
        <div className="col-span-4 flex flex-col items-end justify-center">
          <div className="flex items-baseline gap-2">
            <span className="font-mono text-3xl font-black tracking-wider text-emerald-400 tabular-nums xl:text-4xl">
              {formatClockWIB(now)}
            </span>
            <span className="rounded bg-white/10 px-1.5 py-0.5 font-mono text-xs font-bold text-slate-200">
              WIB
            </span>
          </div>
          <p className="text-xs font-semibold text-slate-300 xl:text-sm">
            {formatTodayShortID(now)}
          </p>
        </div>
      </div>

      {/* Bottom Auto-Slide Progress Bar */}
      <div className="absolute right-0 bottom-0 left-0 h-1 bg-white/10">
        <div
          className={`h-full transition-[width] duration-150 ease-linear ${
            isTodaySlide ? 'bg-emerald-400' : 'bg-sky-400'
          }`}
          style={{ width: `${Math.min(100, Math.max(0, slideProgress * 100))}%` }}
        />
      </div>
    </header>
  )
}
