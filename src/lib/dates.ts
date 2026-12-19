// Utilidades de fecha en español, pensadas para fechas locales (sin líos de zona horaria).

export function todayStr(): string {
  return toStr(new Date())
}

export function toStr(d: Date): string {
  const y = d.getFullYear()
  const m = String(d.getMonth() + 1).padStart(2, '0')
  const day = String(d.getDate()).padStart(2, '0')
  return `${y}-${m}-${day}`
}

export function parseDate(s: string): Date {
  const [y, m, d] = s.split('-').map(Number)
  return new Date(y, m - 1, d)
}

export function addDays(s: string, n: number): string {
  const d = parseDate(s)
  d.setDate(d.getDate() + n)
  return toStr(d)
}

export function diffDays(a: string, b: string): number {
  // cuántos días hay de a → b (b - a)
  const ms = parseDate(b).getTime() - parseDate(a).getTime()
  return Math.round(ms / 86400000)
}

const cap = (s: string) => s.charAt(0).toUpperCase() + s.slice(1)

/** "viernes 18 de diciembre de 2026" */
export function formatLong(s: string): string {
  return cap(
    new Intl.DateTimeFormat('es-SV', {
      weekday: 'long',
      day: 'numeric',
      month: 'long',
      year: 'numeric',
    }).format(parseDate(s)),
  )
}

/** "viernes 18 de diciembre" */
export function formatMedium(s: string): string {
  return cap(
    new Intl.DateTimeFormat('es-SV', {
      weekday: 'long',
      day: 'numeric',
      month: 'long',
    }).format(parseDate(s)),
  )
}

/** "18 dic" */
export function formatShort(s: string): string {
  return new Intl.DateTimeFormat('es-SV', { day: 'numeric', month: 'short' })
    .format(parseDate(s))
    .replace('.', '')
}

/** "diciembre de 2026" */
export function formatMonthYear(year: number, month0: number): string {
  return cap(new Intl.DateTimeFormat('es-SV', { month: 'long', year: 'numeric' }).format(new Date(year, month0, 1)))
}

export const WEEKDAYS_SHORT = ['Lun', 'Mar', 'Mié', 'Jue', 'Vie', 'Sáb', 'Dom']

/** '14:30' → '2:30 p. m.' */
export function formatTime(hhmm: string): string {
  const [h, m] = hhmm.split(':').map(Number)
  const suffix = h < 12 ? 'a. m.' : 'p. m.'
  const h12 = h % 12 === 0 ? 12 : h % 12
  return `${h12}:${String(m).padStart(2, '0')} ${suffix}`
}

/** Hora actual "8:40:05 p. m." */
export function formatClock(d: Date): string {
  return new Intl.DateTimeFormat('es-SV', {
    hour: 'numeric',
    minute: '2-digit',
    second: '2-digit',
    hour12: true,
  }).format(d)
}

/** Ordena por fecha y hora ascendente. */
export function byDateTime<T extends { date: string; time: string }>(a: T, b: T): number {
  return `${a.date}T${a.time}`.localeCompare(`${b.date}T${b.time}`)
}
