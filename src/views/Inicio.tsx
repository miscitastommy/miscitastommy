import { useEffect, useMemo, useState } from 'react'
import {
  Bell,
  CalendarDays,
  CalendarPlus,
  ChevronRight,
  Clock,
  HeartHandshake,
  Pill,
  Share2,
  Sun,
} from 'lucide-react'
import type { Appointment, View } from '@/lib/types'
import { toast } from 'sonner'
import { computeReminders, nextAppointment, upcomingAppointments, useStore } from '@/lib/store'
import { buildAppointmentIcs, downloadIcs, shareIcs } from '@/lib/ics'
import { formatClock, formatLong, formatMedium, formatMonthYear, formatTime, todayStr, parseDate } from '@/lib/dates'
import { MonthGrid } from '@/components/MonthGrid'
import { StatusBadge } from '@/components/shared'
import { Button } from '@/components/ui/button'

const TILES: {
  view: View
  label: string
  hint: string
  icon: typeof CalendarDays
  classes: string
}[] = [
  {
    view: 'citas',
    label: 'MIS CITAS',
    hint: 'Ver todas mis citas médicas',
    icon: CalendarDays,
    classes: 'bg-[#1D5F8F] text-white hover:bg-[#185079]',
  },
  {
    view: 'cita-form',
    label: 'AGREGAR CITA',
    hint: 'Anotar una nueva cita',
    icon: CalendarPlus,
    classes: 'bg-[#2E7D4F] text-white hover:bg-[#276B44]',
  },
  {
    view: 'medicamentos',
    label: 'MIS MEDICAMENTOS',
    hint: 'Ver mi lista de medicinas',
    icon: Pill,
    classes: 'bg-[#4A7FD0] text-white hover:bg-[#3D6EB8]',
  },
  {
    view: 'familia',
    label: 'CONTACTAR A MI FAMILIA',
    hint: 'Llamar o escribir a mi familia',
    icon: HeartHandshake,
    classes: 'bg-[#173A5E] text-white hover:bg-[#122F4E]',
  },
]

export function Inicio({
  onNavigate,
  onSelectDay,
}: {
  onNavigate: (v: View) => void
  onSelectDay: (dateStr: string) => void
}) {
  const { data } = useStore()
  const [now, setNow] = useState(() => new Date())

  useEffect(() => {
    const t = setInterval(() => setNow(new Date()), 1000)
    return () => clearInterval(t)
  }, [])

  const hoy = todayStr()
  const next = nextAppointment(data.appointments)
  const upcoming = upcomingAppointments(data.appointments).slice(0, 3)
  const reminders = computeReminders(data.appointments, data.settings.reminderDays)

  const byDate = useMemo(() => {
    const m = new Map<string, Appointment[]>()
    for (const a of data.appointments) {
      const arr = m.get(a.date) ?? []
      arr.push(a)
      m.set(a.date, arr)
    }
    return m
  }, [data.appointments])

  const calDate = parseDate(hoy)

  return (
    <div className="space-y-8">
      {/* Saludo + fecha y hora */}
      <section className="rounded-2xl border-2 border-border bg-card p-6 shadow-sm sm:p-8">
        <p className="flex items-center gap-3 text-3xl font-bold leading-tight sm:text-4xl">
          <Sun className="h-10 w-10 shrink-0 text-[#D9A514]" aria-hidden />
          ¡Hola! ¿Cómo está hoy?
        </p>
        <p className="mt-3 text-xl text-muted-foreground">{formatLong(hoy)}</p>
        <p className="mt-1 flex items-center gap-2 text-2xl font-bold text-primary">
          <Clock className="h-7 w-7" aria-hidden />
          <span aria-live="off">{formatClock(now)}</span>
        </p>
      </section>

      {/* Recordatorios visuales */}
      {reminders.length > 0 && (
        <section aria-label="Recordatorios" className="space-y-4">
          {reminders.map((r) => (
            <div
              key={r.appointment.id + r.kind}
              className={`rounded-2xl border-2 p-5 shadow-sm sm:p-6 ${
                r.kind === 'hoy'
                  ? 'border-[#9BD3AE] bg-[#E2F4E8]'
                  : 'border-[#E0C25C] bg-[#FFF6DB]'
              }`}
            >
              <p className="flex items-start gap-3 text-2xl font-bold leading-snug">
                <Bell
                  className={`mt-1 h-8 w-8 shrink-0 ${r.kind === 'hoy' ? 'text-[#1B6B3D]' : 'text-[#7A5200]'}`}
                  aria-hidden
                />
                {r.kind === 'hoy'
                  ? 'Hoy tiene una cita médica'
                  : r.daysUntil === 1
                    ? 'Mañana tiene una cita médica'
                    : `En ${r.daysUntil} días tiene una cita médica`}
              </p>
              <p className="mt-2 pl-11 text-xl leading-relaxed">
                {r.appointment.specialty} con <strong>{r.appointment.doctor}</strong>
                {' · '}
                {formatMedium(r.appointment.date)} a las {formatTime(r.appointment.time)} en{' '}
                {r.appointment.place}.
              </p>
              <p className="mt-2 pl-11 text-lg font-bold text-[#173A5E]">
                ✓ No olvide llevar sus documentos. ✓ Recuerde llevar sus medicamentos.
              </p>
            </div>
          ))}
        </section>
      )}

      {/* Próxima cita */}
      <section aria-label="Próxima cita">
        <h2 className="mb-3 text-2xl font-bold">Su próxima cita</h2>
        {next ? (
          <div className="rounded-2xl border-2 border-primary/40 bg-card p-6 shadow-sm">
            <p className="text-2xl font-bold leading-tight text-primary">
              {formatMedium(next.date)} · {formatTime(next.time)}
            </p>
            <p className="mt-2 text-xl leading-relaxed">
              <strong>{next.doctor}</strong> — {next.specialty}
            </p>
            <p className="mt-1 text-lg text-muted-foreground">{next.place}</p>
            <div className="mt-3">
              <StatusBadge status={next.status} />
            </div>
            <div className="mt-4 grid gap-3 sm:grid-cols-3">
              <Button
                onClick={() => {
                  downloadIcs(`cita-${next.date}.ics`, buildAppointmentIcs(next))
                  toast.success(
                    'Archivo de calendario descargado. Ábralo en su teléfono y toque «Agregar» para activar las alarmas.',
                    { duration: 8000 },
                  )
                }}
                variant="secondary"
                className="touch-target text-lg font-bold"
              >
                <CalendarPlus className="mr-2 h-6 w-6" aria-hidden /> Añadir a mi calendario
              </Button>
              <Button
                onClick={async () => {
                  const res = await shareIcs(
                    `cita-${next.date}.ics`,
                    buildAppointmentIcs(next),
                    `Cita de ${next.specialty} con ${next.doctor}: ${formatMedium(next.date)} a las ${formatTime(next.time)} en ${next.place}. Le envío el archivo de calendario: al abrirlo y tocar «Agregar», las alarmas le avisarán a usted también.`,
                  )
                  if (res === 'shared')
                    toast.success('Elija a su familiar en la ventana para enviarle el archivo de calendario.')
                  else
                    toast.success(
                      'Archivo descargado. Envíelo a su familiar por WhatsApp o correo: al abrirlo, la cita quedará en SU calendario con alarmas.',
                      { duration: 8000 },
                    )
                }}
                variant="outline"
                className="touch-target border-[#9BD3AE] text-lg font-bold text-[#1B6B3D] hover:bg-[#E2F4E8]"
              >
                <Share2 className="mr-2 h-6 w-6" aria-hidden /> Avisar a un familiar
              </Button>
              <Button onClick={() => onNavigate('citas')} variant="outline" className="touch-target text-lg font-bold">
                Ver todas mis citas <ChevronRight className="ml-1 h-6 w-6" aria-hidden />
              </Button>
            </div>
          </div>
        ) : (
          <div className="rounded-2xl border-2 border-dashed border-border bg-card p-6 text-center">
            <p className="text-xl">No tiene citas próximas anotadas.</p>
            <Button
              onClick={() => onNavigate('cita-form')}
              className="touch-target mt-4 text-lg font-bold"
            >
              <CalendarPlus className="mr-2 h-6 w-6" aria-hidden /> Agregar mi primera cita
            </Button>
          </div>
        )}
      </section>

      {/* Botones principales */}
      <nav aria-label="Acciones principales" className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        {TILES.map((t) => (
          <button
            key={t.view}
            onClick={() => onNavigate(t.view)}
            className={`flex min-h-[110px] items-center gap-4 rounded-2xl p-5 text-left shadow-md transition-transform hover:-translate-y-0.5 ${t.classes}`}
          >
            <t.icon className="h-12 w-12 shrink-0" aria-hidden />
            <span>
              <span className="block text-2xl font-bold leading-tight">{t.label}</span>
              <span className="mt-0.5 block text-base opacity-90">{t.hint}</span>
            </span>
          </button>
        ))}
      </nav>

      {/* Calendario del mes */}
      <section aria-label="Calendario del mes" className="rounded-2xl border-2 border-border bg-card p-5 shadow-sm sm:p-6">
        <h2 className="mb-4 text-2xl font-bold">
          Calendario de {formatMonthYear(calDate.getFullYear(), calDate.getMonth()).toLowerCase()}
        </h2>
        <MonthGrid
          year={calDate.getFullYear()}
          month0={calDate.getMonth()}
          byDate={byDate}
          selected={hoy}
          onSelect={onSelectDay}
          compact
        />
        <p className="mt-3 text-base text-muted-foreground">
          Toque un día para ver sus citas. Los puntos de color indican el estado de cada cita.
        </p>
      </section>

      {/* Resumen de próximas citas */}
      <section aria-label="Resumen de próximas citas">
        <h2 className="mb-3 text-2xl font-bold">Próximas citas</h2>
        {upcoming.length === 0 ? (
          <p className="rounded-2xl border-2 border-dashed border-border bg-card p-5 text-lg">
            No hay citas próximas. Cuando agregue una, aparecerá aquí.
          </p>
        ) : (
          <ul className="space-y-3">
            {upcoming.map((a) => (
              <li key={a.id}>
                <button
                  onClick={() => onNavigate('citas')}
                  className="flex w-full flex-wrap items-center justify-between gap-3 rounded-2xl border-2 border-border bg-card p-4 text-left shadow-sm hover:bg-muted"
                >
                  <span>
                    <span className="block text-xl font-bold">
                      {formatMedium(a.date)} · {formatTime(a.time)}
                    </span>
                    <span className="block text-lg text-muted-foreground">
                      {a.specialty} — {a.doctor}
                    </span>
                  </span>
                  <StatusBadge status={a.status} />
                </button>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  )
}
