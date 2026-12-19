import { useMemo, useState } from 'react'
import { CalendarDays, CalendarPlus, Inbox } from 'lucide-react'
import { toast } from 'sonner'
import type { Appointment, AppointmentStatus, View } from '@/lib/types'
import { pastAppointments, upcomingAppointments, useStore } from '@/lib/store'
import { byDateTime } from '@/lib/dates'
import { AppointmentCard } from '@/components/AppointmentCard'
import { ConfirmDialog, EmptyState, PageHeader } from '@/components/shared'
import { Button } from '@/components/ui/button'

type Filter = 'proximas' | 'anteriores' | 'todas'

const FILTER_LABELS: { key: Filter; label: string }[] = [
  { key: 'proximas', label: 'Próximas' },
  { key: 'anteriores', label: 'Anteriores' },
  { key: 'todas', label: 'Todas' },
]

export function Citas({
  onNavigate,
  onEdit,
}: {
  onNavigate: (v: View) => void
  onEdit: (a: Appointment) => void
}) {
  const { data, setAppointments } = useStore()
  const [filter, setFilter] = useState<Filter>('proximas')
  const [toDelete, setToDelete] = useState<Appointment | null>(null)

  const proximas = useMemo(() => upcomingAppointments(data.appointments), [data.appointments])
  const anteriores = useMemo(() => pastAppointments(data.appointments), [data.appointments])
  const todas = useMemo(() => [...data.appointments].sort(byDateTime), [data.appointments])

  const shown = filter === 'proximas' ? proximas : filter === 'anteriores' ? anteriores : todas

  const changeStatus = (a: Appointment, status: AppointmentStatus) => {
    setAppointments((prev) => prev.map((x) => (x.id === a.id ? { ...x, status } : x)))
    toast.success(
      status === 'confirmada'
        ? 'Cita confirmada correctamente.'
        : 'Cita marcada como realizada. ¡Bien hecho!',
    )
  }

  const confirmDelete = () => {
    if (!toDelete) return
    setAppointments((prev) => prev.filter((x) => x.id !== toDelete.id))
    toast.success('La cita se eliminó correctamente.')
    setToDelete(null)
  }

  return (
    <div>
      <PageHeader
        icon={CalendarDays}
        title="Mis Citas"
        subtitle="Aquí están todas sus citas médicas."
        onBack={() => onNavigate('inicio')}
        actions={
          <Button onClick={() => onNavigate('cita-form')} className="touch-target text-lg font-bold">
            <CalendarPlus className="mr-2 h-6 w-6" aria-hidden /> Agregar cita
          </Button>
        }
      />

      <div role="tablist" aria-label="Filtro de citas" className="mb-6 grid grid-cols-3 gap-2 sm:gap-3">
        {FILTER_LABELS.map((f) => {
          const count = f.key === 'proximas' ? proximas.length : f.key === 'anteriores' ? anteriores.length : todas.length
          const active = filter === f.key
          return (
            <button
              key={f.key}
              role="tab"
              aria-selected={active}
              onClick={() => setFilter(f.key)}
              className={`touch-target rounded-xl border-2 px-2 text-lg font-bold sm:text-xl ${
                active
                  ? 'border-primary bg-primary text-primary-foreground'
                  : 'border-border bg-card hover:bg-muted'
              }`}
            >
              {f.label} ({count})
            </button>
          )
        })}
      </div>

      {shown.length === 0 ? (
        <EmptyState
          icon={Inbox}
          title={filter === 'proximas' ? 'No hay citas próximas' : 'No hay citas en esta lista'}
          message={
            filter === 'proximas'
              ? 'Cuando usted o su familia agreguen una cita, aparecerá aquí.'
              : 'Pruebe con otra lista usando los botones de arriba.'
          }
        >
          {filter === 'proximas' && (
            <Button onClick={() => onNavigate('cita-form')} className="touch-target text-lg font-bold">
              <CalendarPlus className="mr-2 h-6 w-6" aria-hidden /> Agregar una cita
            </Button>
          )}
        </EmptyState>
      ) : (
        <div className="space-y-5">
          {shown.map((a) => (
            <AppointmentCard
              key={a.id}
              appointment={a}
              onEdit={onEdit}
              onDelete={setToDelete}
              onStatus={changeStatus}
            />
          ))}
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
        onConfirm={confirmDelete}
        onCancel={() => setToDelete(null)}
      />
    </div>
  )
}
