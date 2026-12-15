import type { DisplayDay, DisplaySlotItem } from '../types/display.types'

interface DisplayGridProps {
  dark: boolean
  day: DisplayDay | undefined
  currentHourWIB: string
  showLabels: boolean
}

function formatCompactPrice(price: number): string {
  if (!price) return ''
  if (price >= 1000) {
    const rb = Math.round(price / 1000)
    return `Rp ${rb}rb`
  }
  return `Rp ${price}`
}

function getSlotStatusUI(
  slot: DisplaySlotItem | undefined,
  dark: boolean,
  showLabels: boolean,
) {
  if (!slot) {
    return {
      cellClass: dark
        ? 'bg-slate-900/50 border-white/5 text-slate-600'
        : 'bg-slate-100 border-slate-200 text-slate-400',
      badge: 'TUTUP',
      sub: '',
    }
  }

  switch (slot.status) {
    case 'available':
      return {
        cellClass: dark
          ? 'bg-emerald-500/18 border-emerald-400/45 text-emerald-300 shadow-[inset_0_0_12px_rgba(16,185,129,0.12)]'
          : 'bg-emerald-50 border-emerald-400 text-emerald-900',
        badge: 'KOSONG',
        sub: formatCompactPrice(slot.price),
      }
    case 'booked':
      return {
        cellClass: dark
          ? 'bg-rose-600/85 border-rose-400/60 text-white'
          : 'bg-rose-600 border-rose-700 text-white',
        badge: 'TERISI',
        sub: showLabels && slot.label ? slot.label : '',
      }
    case 'locked':
      return {
        cellClass: dark
          ? 'bg-amber-500/25 border-amber-400/60 text-amber-200'
          : 'bg-amber-100 border-amber-400 text-amber-950',
        badge: 'PENDING',
        sub: showLabels && slot.label ? slot.label : 'Menunggu Bayar',
      }
    case 'blocked':
      return {
        cellClass: dark
          ? 'bg-slate-800/90 border-slate-600/70 text-slate-300 bg-[repeating-linear-gradient(-45deg,transparent,transparent_8px,rgba(255,255,255,0.04)_8px,rgba(255,255,255,0.04)_16px)]'
          : 'bg-slate-200 border-slate-400 text-slate-700 bg-[repeating-linear-gradient(-45deg,transparent,transparent_8px,rgba(0,0,0,0.05)_8px,rgba(0,0,0,0.05)_16px)]',
        badge: 'DIBLOKIR',
        sub: showLabels && slot.label ? slot.label : '',
      }
    case 'past':
    default:
      return {
        cellClass: dark
          ? 'bg-slate-900/45 border-white/5 text-slate-500'
          : 'bg-slate-100/80 border-slate-200 text-slate-400',
        badge: 'SELESAI',
        sub: '',
      }
  }
}

export function DisplayGrid({ dark, day, currentHourWIB, showLabels }: DisplayGridProps) {
  if (!day || day.fields.length === 0) {
    return (
      <div className="flex flex-1 items-center justify-center p-8">
        <p className={dark ? 'text-lg font-semibold text-slate-400' : 'text-lg font-semibold text-fg-muted'}>
          Belum ada lapangan aktif yang terdaftar untuk ditampilkan.
        </p>
      </div>
    )
  }

  const { hours, fields } = day
  if (hours.length === 0) {
    return (
      <div className="flex flex-1 items-center justify-center p-8">
        <p className={dark ? 'text-lg font-semibold text-slate-400' : 'text-lg font-semibold text-fg-muted'}>
          Tidak ada jadwal operasional pada tanggal ini.
        </p>
      </div>
    )
  }

  const isToday = day.day_offset === 0
  const isDense = hours.length >= 13

  // Map slots per field by start_time for O(1) lookup
  const slotLookup = fields.map((f) => {
    const map = new Map<string, DisplaySlotItem>()
    for (const s of f.slots) {
      map.set(s.start_time, s)
    }
    return map
  })

  const gridCols = `minmax(108px, 132px) repeat(${fields.length}, minmax(0, 1fr))`

  return (
    <main className="flex min-h-0 flex-1 flex-col gap-1.5 overflow-hidden px-4 py-2.5">
      {/* Column Header Row (Fields) */}
      <div className="grid shrink-0 gap-2" style={{ gridTemplateColumns: gridCols }}>
        <div
          className={
            dark
              ? 'flex items-center justify-center rounded-lg bg-[#111B2E] px-2 py-2 font-display text-xs font-extrabold tracking-widest text-slate-300 uppercase ring-1 ring-white/10 xl:text-sm'
              : 'flex items-center justify-center rounded-lg bg-slate-200 px-2 py-2 font-display text-xs font-extrabold tracking-widest text-slate-700 uppercase xl:text-sm'
          }
        >
          JAM
        </div>

        {fields.map((field) => (
          <div
            key={field.field_id}
            className={
              dark
                ? 'flex items-center justify-between gap-2 rounded-lg bg-[#111B2E] px-3.5 py-2 ring-1 ring-white/10'
                : 'flex items-center justify-between gap-2 rounded-lg bg-white px-3.5 py-2 ring-1 ring-slate-200 shadow-xs'
            }
          >
            <div className="min-w-0">
              <p
                className={
                  dark
                    ? 'truncate font-display text-sm font-black tracking-wide text-white xl:text-lg'
                    : 'truncate font-display text-sm font-black tracking-wide text-ink xl:text-lg'
                }
              >
                {field.field_name}
              </p>
              <p
                className={
                  dark
                    ? 'truncate text-[10px] font-semibold tracking-wider text-slate-400 uppercase'
                    : 'truncate text-[10px] font-semibold tracking-wider text-fg-muted uppercase'
                }
              >
                {field.surface_type}
              </p>
            </div>
            <span
              className={
                field.available_count > 0
                  ? dark
                    ? 'shrink-0 rounded-md bg-emerald-500/20 px-2.5 py-1 font-mono text-xs font-extrabold text-emerald-300 ring-1 ring-emerald-400/40 xl:text-sm'
                    : 'shrink-0 rounded-md bg-emerald-100 px-2.5 py-1 font-mono text-xs font-extrabold text-emerald-800 ring-1 ring-emerald-300 xl:text-sm'
                  : dark
                    ? 'shrink-0 rounded-md bg-rose-500/20 px-2.5 py-1 font-mono text-xs font-extrabold text-rose-300 ring-1 ring-rose-400/40 xl:text-sm'
                    : 'shrink-0 rounded-md bg-rose-100 px-2.5 py-1 font-mono text-xs font-extrabold text-rose-800 ring-1 ring-rose-300 xl:text-sm'
              }
            >
              {field.available_count > 0 ? `${field.available_count} KOSONG` : 'PENUH'}
            </span>
          </div>
        ))}
      </div>

      {/* Auto-fit Time Rows (Zero Scroll) */}
      <div
        className="grid min-h-0 flex-1 gap-1.5"
        style={{
          gridTemplateRows: `repeat(${hours.length}, minmax(0, 1fr))`,
        }}
      >
        {hours.map((hour) => {
          const isNowRow = isToday && hour === currentHourWIB
          const endHour = slotLookup.find((m) => m.has(hour))?.get(hour)?.end_time ?? ''

          return (
            <div
              key={hour}
              className={`grid min-h-0 gap-2 rounded-lg transition-colors ${
                isNowRow
                  ? dark
                    ? 'bg-cyan-400/12 ring-2 ring-cyan-400/80 p-0.5'
                    : 'bg-primary-50 ring-2 ring-primary-600 p-0.5'
                  : ''
              }`}
              style={{ gridTemplateColumns: gridCols }}
            >
              {/* Time Cell */}
              <div
                className={`flex flex-col items-center justify-center rounded-md px-2 font-mono ${
                  isNowRow
                    ? dark
                      ? 'bg-cyan-400 text-slate-950 font-black'
                      : 'bg-primary-700 text-white font-black'
                    : dark
                      ? 'bg-[#0E1626] text-slate-200 ring-1 ring-white/8'
                      : 'bg-white text-ink ring-1 ring-slate-200'
                }`}
              >
                <span className={isDense ? 'text-xs font-extrabold xl:text-sm' : 'text-sm font-extrabold xl:text-base'}>
                  {hour}
                  {endHour ? `–${endHour}` : ''}
                </span>
                {isNowRow ? (
                  <span className="text-[9px] font-black tracking-widest uppercase leading-none">
                    ● SEKARANG
                  </span>
                ) : null}
              </div>

              {/* Field Slot Cells */}
              {fields.map((field, fIdx) => {
                const slot = slotLookup[fIdx].get(hour)
                const ui = getSlotStatusUI(slot, dark, showLabels)

                return (
                  <div
                    key={`${field.field_id}-${hour}`}
                    className={`flex min-h-0 items-center justify-between gap-2 rounded-md border px-3 ${ui.cellClass}`}
                  >
                    <span
                      className={
                        isDense
                          ? 'font-display text-xs font-black tracking-wider xl:text-sm'
                          : 'font-display text-sm font-black tracking-wider xl:text-base'
                      }
                    >
                      {ui.badge}
                    </span>
                    {ui.sub ? (
                      <span
                        className={`truncate font-semibold ${
                          isDense ? 'text-[11px] xl:text-xs' : 'text-xs xl:text-sm'
                        } opacity-95`}
                      >
                        {ui.sub}
                      </span>
                    ) : null}
                  </div>
                )
              })}
            </div>
          )
        })}
      </div>
    </main>
  )
}
