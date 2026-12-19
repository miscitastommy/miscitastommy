import type { Appointment } from '@/lib/types'
import { STATUS_META } from '@/components/shared'
import { WEEKDAYS_SHORT, parseDate, toStr, todayStr } from '@/lib/dates'

interface Props {
  year: number
  month0: number // 0-11
  byDate: Map<string, Appointment[]>
  selected: string | null
  onSelect: (dateStr: string) => void
  compact?: boolean
}

/** Rejilla mensual accesible: cada día es un botón grande con puntos de color + texto. */
export function MonthGrid({ year, month0, byDate, selected, onSelect, compact }: Props) {
  const first = new Date(year, month0, 1)
  const startOffset = (first.getDay() + 6) % 7 // lunes = 0
  const daysInMonth = new Date(year, month0 + 1, 0).getDate()
  const hoy = todayStr()

  const cells: (string | null)[] = []
  for (let i = 0; i < startOffset; i++) cells.push(null)
  for (let d = 1; d <= daysInMonth; d++) cells.push(toStr(new Date(year, month0, d)))
  while (cells.length % 7 !== 0) cells.push(null)

  return (
    <div>
      <div className="grid grid-cols-7 gap-1.5 sm:gap-2">
        {WEEKDAYS_SHORT.map((d) => (
          <div key={d} className="pb-1 text-center text-base font-bold text-muted-foreground sm:text-lg">
            <span className="hidden sm:inline">{d}</span>
            <span className="sm:hidden">{d.charAt(0)}</span>
          </div>
        ))}
        {cells.map((dateStr, i) => {
          if (!dateStr) return <div key={`v-${i}`} />
          const day = parseDate(dateStr).getDate()
          const appts = byDate.get(dateStr) ?? []
          const isToday = dateStr === hoy
          const isSelected = dateStr === selected
          return (
            <button
              key={dateStr}
              onClick={() => onSelect(dateStr)}
              aria-label={`Día ${day}${appts.length ? `, ${appts.length} cita(s)` : ''}`}
              className={`flex flex-col items-center justify-start rounded-xl border-2 font-bold transition-colors ${
                compact ? 'min-h-[56px] p-1 text-lg' : 'min-h-[76px] p-1.5 text-xl'
              } ${
                isSelected
                  ? 'border-primary bg-primary text-primary-foreground'
                  : isToday
                    ? 'border-primary bg-[#E4F0FA] text-primary'
                    : 'border-border bg-card hover:bg-muted'
              }`}
            >
              <span className="leading-tight">{day}</span>
              {appts.length > 0 && (
                <span className="mt-1 flex flex-wrap items-center justify-center gap-1">
                  {appts.slice(0, 3).map((a) => (
                    <span
                      key={a.id}
                      title={STATUS_META[a.status].label}
                      className="inline-block h-3 w-3 rounded-full border border-black/20"
                      style={{ backgroundColor: STATUS_META[a.status].dot }}
                    />
                  ))}
                  {appts.length > 3 && <span className="text-xs leading-none">+{appts.length - 3}</span>}
                </span>
              )}
            </button>
          )
        })}
      </div>
    </div>
  )
}
