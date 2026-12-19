// Generación de archivos de calendario (.ics) con alarmas reales.
// Al abrir el archivo en Android o iPhone, el evento se agrega al calendario
// del dispositivo y las alarmas suenan aunque la página web esté cerrada.

import type { Appointment, Medication } from './types'
import { todayStr } from './dates'

/** 'YYYY-MM-DD' + 'HH:MM' → 'YYYYMMDDTHHMM00' (hora local flotante) */
function dtLocal(date: string, time: string): string {
  return `${date.replaceAll('-', '')}T${time.replace(':', '')}00`
}

/** 'YYYY-MM-DD' + 'HH:MM' + minutos → 'YYYYMMDDTHHMM00' */
function dtLocalPlus(date: string, time: string, plusMinutes: number): string {
  const [y, m, d] = date.split('-').map(Number)
  const [h, mi] = time.split(':').map(Number)
  const dt = new Date(y, m - 1, d, h, mi + plusMinutes)
  const p = (n: number) => String(n).padStart(2, '0')
  return `${dt.getFullYear()}${p(dt.getMonth() + 1)}${p(dt.getDate())}T${p(dt.getHours())}${p(dt.getMinutes())}00`
}

function dtStamp(): string {
  return new Date().toISOString().replace(/[-:]/g, '').replace(/\.\d{3}/, '')
}

function esc(s: string): string {
  return s
    .replace(/\\/g, '\\\\')
    .replace(/;/g, '\\;')
    .replace(/,/g, '\\,')
    .replace(/\r?\n/g, '\\n')
}

/** Pliega líneas largas según RFC 5545 (75 caracteres por línea). */
function fold(line: string): string {
  const out: string[] = []
  let rest = line
  while (rest.length > 74) {
    out.push(rest.slice(0, 74))
    rest = ' ' + rest.slice(74)
  }
  out.push(rest)
  return out.join('\r\n')
}

function build(lines: string[]): string {
  return lines.map(fold).join('\r\n') + '\r\n'
}

/** Cita médica con dos alarmas: 1 día antes y 1 hora antes. */
export function buildAppointmentIcs(a: Appointment): string {
  const descripcion = [
    `Cita de ${a.specialty} con ${a.doctor}.`,
    a.address ? `Dirección: ${a.address}.` : '',
    a.phone ? `Teléfono: ${a.phone}.` : '',
    a.needsTransport ? 'Necesita transporte.' : '',
    a.companion ? `Acompaña: ${a.companion}.` : '',
    a.notes ? `Indicaciones: ${a.notes}` : '',
    'No olvide llevar sus documentos y sus medicamentos.',
  ]
    .filter(Boolean)
    .join(' ')

  return build([
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//Mis Citas Medicas//ES',
    'CALSCALE:GREGORIAN',
    'BEGIN:VEVENT',
    `UID:cita-${a.id}@miscitasmedicas`,
    `DTSTAMP:${dtStamp()}`,
    `DTSTART:${dtLocal(a.date, a.time)}`,
    `DTEND:${dtLocalPlus(a.date, a.time, 60)}`,
    `SUMMARY:Cita médica: ${esc(a.specialty)} — ${esc(a.doctor)}`,
    `LOCATION:${esc(a.place)}${a.address ? `\\, ${esc(a.address)}` : ''}`,
    `DESCRIPTION:${esc(descripcion)}`,
    'BEGIN:VALARM',
    'ACTION:DISPLAY',
    'TRIGGER:-P1D',
    `DESCRIPTION:Mañana tiene una cita médica: ${esc(a.specialty)}`,
    'END:VALARM',
    'BEGIN:VALARM',
    'ACTION:DISPLAY',
    'TRIGGER:-PT1H',
    'DESCRIPTION:Su cita médica es en 1 hora. Prepárese con tiempo.',
    'END:VALARM',
    'END:VEVENT',
    'END:VCALENDAR',
  ])
}

/** Recordatorio diario de medicamento, una alarma por cada horario ('HH:MM'). */
export function buildMedicationIcs(m: Medication, times: string[]): string {
  const lines = [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//Mis Citas Medicas//ES',
    'CALSCALE:GREGORIAN',
  ]
  const hoy = todayStr()
  times.forEach((t, i) => {
    lines.push(
      'BEGIN:VEVENT',
      `UID:medicamento-${m.id}-${i}@miscitasmedicas`,
      `DTSTAMP:${dtStamp()}`,
      `DTSTART:${dtLocal(hoy, t)}`,
      `DTEND:${dtLocalPlus(hoy, t, 15)}`,
      'RRULE:FREQ=DAILY',
      `SUMMARY:Tomar ${esc(m.name)}${m.dose ? ` (${esc(m.dose)})` : ''}`,
      `DESCRIPTION:${esc(
        [
          `Hora de su medicamento: ${m.name}${m.dose ? ` — ${m.dose}` : ''}.`,
          m.frequency ? `Frecuencia indicada: ${m.frequency}.` : '',
          m.prescribedBy ? `Indicado por: ${m.prescribedBy}.` : '',
          m.notes ? `Observaciones: ${m.notes}` : '',
          'No cambie ni suspenda medicamentos sin consultar a su médico.',
        ]
          .filter(Boolean)
          .join(' '),
      )}`,
      'BEGIN:VALARM',
      'ACTION:DISPLAY',
      'TRIGGER:PT0M',
      `DESCRIPTION:Hora de tomar ${esc(m.name)}`,
      'END:VALARM',
      'END:VEVENT',
    )
  })
  lines.push('END:VCALENDAR')
  return build(lines)
}

/** Descarga el archivo .ics en el dispositivo. */
export function downloadIcs(filename: string, ics: string): void {
  const blob = new Blob([ics], { type: 'text/calendar;charset=utf-8' })
  const url = URL.createObjectURL(blob)
  const el = document.createElement('a')
  el.href = url
  el.download = filename
  document.body.appendChild(el)
  el.click()
  el.remove()
  URL.revokeObjectURL(url)
}

/**
 * Comparte el archivo .ics con un familiar usando la función nativa de
 * compartir del teléfono (WhatsApp, correo, SMS…). Si el navegador no puede
 * compartir archivos, descarga el archivo para enviarlo manualmente.
 * Devuelve cómo se entregó: 'shared' | 'downloaded'.
 */
export async function shareIcs(filename: string, ics: string, text: string): Promise<'shared' | 'downloaded'> {
  try {
    const file = new File([ics], filename, { type: 'text/calendar' })
    const nav = navigator as Navigator & {
      canShare?: (data: { files: File[] }) => boolean
      share?: (data: { files?: File[]; title?: string; text?: string }) => Promise<void>
    }
    if (nav.canShare?.({ files: [file] }) && nav.share) {
      await nav.share({ files: [file], title: 'Mis Citas Médicas', text })
      return 'shared'
    }
  } catch (e) {
    // El usuario cerró la ventana de compartir: no es un error, no hacer nada más.
    if ((e as Error).name === 'AbortError') return 'shared'
  }
  downloadIcs(filename, ics)
  return 'downloaded'
}

/** Extrae horarios de texto libre: "8:00 a. m. y 8:00 p. m." → ['08:00', '20:00'] */
export function parseTimesFromSchedule(s: string): string[] {
  const rx = /(\d{1,2}):(\d{2})\s*(a\.?\s*m\.?|p\.?\s*m\.?)?/gi
  const out: string[] = []
  let match: RegExpExecArray | null
  while ((match = rx.exec(s)) !== null) {
    let h = Number(match[1])
    const minutes = match[2]
    const suffix = (match[3] ?? '').toLowerCase().replace(/[.\s]/g, '')
    if (suffix === 'pm' && h < 12) h += 12
    if (suffix === 'am' && h === 12) h = 0
    if (h > 23) continue
    out.push(`${String(h).padStart(2, '0')}:${minutes}`)
    if (out.length >= 3) break
  }
  return out
}
