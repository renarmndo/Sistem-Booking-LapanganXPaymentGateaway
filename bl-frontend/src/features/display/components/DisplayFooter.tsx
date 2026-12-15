import type { DisplayDay } from '../types/display.types'

interface DisplayFooterProps {
  dark: boolean
  day: DisplayDay | undefined
}

export function DisplayFooter({ dark, day }: DisplayFooterProps) {
  const totalAvailable = (day?.fields ?? []).reduce((sum, f) => sum + f.available_count, 0)
  const totalBooked = (day?.fields ?? []).reduce((sum, f) => sum + f.booked_count, 0)

  return (
    <footer
      className={
        dark
          ? 'flex shrink-0 items-center justify-between gap-4 border-t border-white/10 bg-[#0B1220] px-5 py-2 text-xs text-slate-300'
          : 'flex shrink-0 items-center justify-between gap-4 border-t border-slate-200 bg-white px-5 py-2 text-xs text-slate-700'
      }
    >
      {/* Color Legend */}
      <div className="flex flex-wrap items-center gap-3.5 font-bold tracking-wide">
        <span className="inline-flex items-center gap-1.5">
          <span className="h-3 w-3 rounded-sm bg-emerald-400" />
          KOSONG
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span className="h-3 w-3 rounded-sm bg-rose-500" />
          TERISI
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span className="h-3 w-3 rounded-sm bg-amber-400" />
          PENDING
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span className="h-3 w-3 rounded-sm bg-slate-500" />
          DIBLOKIR
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span className="h-3 w-3 rounded-sm bg-cyan-400" />
          JAM BERJALAN
        </span>
      </div>

      {/* Live Summary & Venue Info */}
      <div className="flex items-center gap-4">
        <span className="hidden font-semibold sm:inline">
          Total:{' '}
          <strong className={dark ? 'text-emerald-400' : 'text-emerald-700'}>
            {totalAvailable} Kosong
          </strong>{' '}
          &middot;{' '}
          <strong className={dark ? 'text-rose-400' : 'text-rose-700'}>
            {totalBooked} Terisi
          </strong>
        </span>
        <span
          className={
            dark
              ? 'hidden rounded-md bg-white/8 px-3 py-1 text-[11px] font-medium text-slate-200 lg:inline'
              : 'hidden rounded-md bg-slate-100 px-3 py-1 text-[11px] font-medium text-slate-700 lg:inline'
          }
        >
          Booking online via website atau kasir &middot; Pelunasan DP maks H-30 menit sebelum main
        </span>
      </div>
    </footer>
  )
}
