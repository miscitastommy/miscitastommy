import { useMemo, useState } from 'react'
import { CalendarDays, CalendarPlus, Inbox } from 'lucide-react'
import { toast } from 'sonner'
import type { Appointment, View } from '@/lib/types'
import { useStore } from '@/lib/store'
import {
  WEEKDAYS_SHORT,
  addDays,
  byDateTime,
  formatLong,
  formatMonthYear,
  formatShort,
  formatTime,
  parseDate,
  toStr,
  todayStr,
} from '@/lib/dates'
import { AppointmentCard } from '@/components/AppointmentCard'
import { ConfirmDialog, EmptyState, PageHeader, STATUS_META } from '@/components/shared'
import { MonthGrid } from '@/components/MonthGrid'
import { Button } from '@/components/ui/button'

type CalMode = 'dia' | 'semana' | 'mes'

export function Calendario({
  selectedDay,
  onNavigate,
  onEdit,
}: {
  selectedDay: string
  onNavigate: (v: View) => void
  onEdit: (a: Appointment) => void
}) {
  const { data, setAppointments } = useStore()
  const [mode, setMode] = useState<CalMode>('mes')
  const [day, setDay] = useState(selectedDay)
  const [toDelete, setToDelete] = useState<Appointment | null>(null)

  const byDate = useMemo(() => {
    const m = new Map<string, Appointment[]>()
    for (const a of data.appointments) {
      const arr = m.get(a.date) ?? []
      arr.push(a)
      m.set(a.date, arr)
    }
    for (const arr of m.values()) arr.sort(byDateTime)
    return m
  }, [data.appointments])

  const cursor = parseDate(day)

  // Lunes de la semana del día seleccionado
  const weekStart = (() => {
    const d = parseDate(day)
    d.setDate(d.getDate() - ((d.getDay() + 6) % 7))
    return d
  })()
  const weekDays = Array.from({ length: 7 }, (_, i) => {
    const d = new Date(weekStart)
    d.setDate(d.getDate() + i)
    return d
  })

  const move = (dir: 1 | -1) => {
    if (mode === 'dia') setDay(addDays(day, dir))
    else if (mode === 'semana') setDay(addDays(day, dir * 7))
    else {
      const d = new Date(cursor.getFullYear(), cursor.getMonth() + dir, 1)
      setDay(`${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-01`)
    }
  }

  const title =
    mode === 'dia'
      ? formatLong(day)
      : mode === 'semana'
        ? `Semana del ${formatShort(toStr(weekDays[0]))} al ${formatShort(toStr(weekDays[6]))}`
        : formatMonthYear(cursor.getFullYear(), cursor.getMonth())

  const changeStatus = (a: Appointment, status: Appointment['status']) => {
    setAppointments((prev) => prev.map((x) => (x.id === a.id ? { ...x, status } : x)))
    toast.success(status === 'confirmada' ? 'Cita confirmada correctamente.' : 'Cita marcada como realizada.')
  }

  const dayAppointments = byDate.get(day) ?? []

  return (
    <div>
      <PageHeader
        icon={CalendarDays}
        title="Calendario"
        subtitle="Vea sus citas por día, semana o mes."
        onBack={() => onNavigate('inicio')}
        actions={
          <Button onClick={() => onNavigate('cita-form')} className="touch-target text-lg font-bold">
            <CalendarPlus className="mr-2 h-6 w-6" aria-hidden /> Agregar cita
          </Button>
        }
      />

      {/* Cambiar vista */}
      <div role="tablist" aria-label="Tipo de vista" className="mb-4 grid grid-cols-3 gap-2 sm:gap-3">
        {(['dia', 'semana', 'mes'] as CalMode[]).map((m) => (
          <button
            key={m}
            role="tab"
            aria-selected={mode === m}
            onClick={() => setMode(m)}
            className={`touch-target rounded-xl border-2 text-lg font-bold sm:text-xl ${
              mode === m ? 'border-primary bg-primary text-primary-foreground' : 'border-border bg-card hover:bg-muted'
            }`}
          >
            {m === 'dia' ? 'Día' : m === 'semana' ? 'Semana' : 'Mes'}
          </button>
        ))}
      </div>

      {/* Navegación */}
      <div className="mb-5 flex items-center justify-between gap-2">
        <button onClick={() => move(-1)} className="touch-target rounded-xl border-2 border-border bg-card px-4 text-xl font-bold hover:bg-muted">
          ← Anterior
        </button>
        <p className="text-center text-xl font-bold sm:text-2xl">{title}</p>
        <button onClick={() => move(1)} className="touch-target rounded-xl border-2 border-border bg-card px-4 text-xl font-bold hover:bg-muted">
          Siguiente →
        </button>
      </div>

      {/* Leyenda: color + icono + texto */}
      <div className="mb-6 flex flex-wrap gap-2">
        {(Object.keys(STATUS_META) as Appointment['status'][]).map((s) => {
          const meta = STATUS_META[s]
          return (
            <span key={s} className={`inline-flex items-center gap-1.5 rounded-full border-2 px-3 py-1 text-base font-bold ${meta.classes}`}>
              <span className="inline-block h-3 w-3 rounded-full" style={{ backgroundColor: meta.dot }} />
              {meta.label}
            </span>
          )
        })}
      </div>

      {/* Vista MES */}
      {mode === 'mes' && (
        <div className="rounded-2xl border-2 border-border bg-card p-4 shadow-sm sm:p-6">
          <MonthGrid
            year={cursor.getFullYear()}
            month0={cursor.getMonth()}
            byDate={byDate}
            selected={day}
            onSelect={(d) => {
              setDay(d)
              setMode('dia')
            }}
          />
          <p className="mt-3 text-base text-muted-foreground">Toque un día para ver el detalle de sus citas.</p>
        </div>
      )}

      {/* Vista SEMANA */}
      {mode === 'semana' && (
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-7">
          {weekDays.map((d) => {
            const dateStr = toStr(d)
            const appts = byDate.get(dateStr) ?? []
            const isToday = dateStr === todayStr()
            return (
              <div
                key={dateStr}
                className={`rounded-2xl border-2 p-3 ${isToday ? 'border-primary bg-[#E4F0FA]' : 'border-border bg-card'}`}
              >
                <button
                  onClick={() => {
                    setDay(dateStr)
                    setMode('dia')
                  }}
                  className="mb-2 w-full text-center"
                >
                  <span className="block text-base font-bold text-muted-foreground">
                    {WEEKDAYS_SHORT[(d.getDay() + 6) % 7]}
                  </span>
                  <span className="block text-2xl font-bold">{d.getDate()}</span>
                </button>
                <div className="space-y-2">
                  {appts.length === 0 ? (
                    <p className="text-center text-sm text-muted-foreground">Sin citas</p>
                  ) : (
                    appts.map((a) => (
                      <button
                        key={a.id}
                        onClick={() => {
                          setDay(dateStr)
                          setMode('dia')
                        }}
                        className="w-full rounded-lg border-l-8 bg-background p-2 text-left text-sm leading-tight"
                        style={{ borderColor: STATUS_META[a.status].dot }}
                      >
                        <strong>{formatTime(a.time)}</strong>
                        <br />
                        {a.specialty}
                      </button>
                    ))
                  )}
                </div>
              </div>
            )
          })}
        </div>
      )}

      {/* Vista DÍA */}
      {mode === 'dia' && (
        <div>
          <h2 className="mb-4 text-2xl font-bold">Citas de este día</h2>
          {dayAppointments.length === 0 ? (
            <EmptyState icon={Inbox} title="No hay citas este día" message="Puede agregar una cita nueva con el botón de abajo.">
              <Button onClick={() => onNavigate('cita-form')} className="touch-target text-lg font-bold">
                <CalendarPlus className="mr-2 h-6 w-6" aria-hidden /> Agregar cita
              </Button>
            </EmptyState>
          ) : (
            <div className="space-y-5">
              {dayAppointments.map((a) => (
                <AppointmentCard key={a.id} appointment={a} onEdit={onEdit} onDelete={setToDelete} onStatus={changeStatus} />
              ))}
            </div>
          )}
        </div>
      )}

      <ConfirmDialog
        open={!!toDelete}
        title="¿Eliminar esta cita?"
        message={
          toDelete
            ? `Se eliminará la cita de ${toDelete.specialty} con ${toDelete.doctor}. Esta acción no se puede deshacer.`
            : ''
        }
        confirmLabel="Sí, eliminar la cita"
        cancelLabel="No, conservarla"
        danger
        onConfirm={() => {
          if (toDelete) {
            setAppointments((prev) => prev.filter((x) => x.id !== toDelete.id))
            toast.success('La cita se eliminó correctamente.')
          }
          setToDelete(null)
        }}
        onCancel={() => setToDelete(null)}
      />
    </div>
  )
}
