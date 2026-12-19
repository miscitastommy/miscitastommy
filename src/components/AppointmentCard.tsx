import { CalendarDays, CalendarPlus, Clock, FileText, MapPin, Pencil, Phone, Share2, Stethoscope, Trash2, UserCheck, Car } from 'lucide-react'
import { toast } from 'sonner'
import type { Appointment, AppointmentStatus } from '@/lib/types'
import { STATUS_META, StatusBadge } from '@/components/shared'
import { formatMedium, formatTime, todayStr } from '@/lib/dates'
import { buildAppointmentIcs, downloadIcs, shareIcs } from '@/lib/ics'
import { Button } from '@/components/ui/button'

interface Props {
  appointment: Appointment
  onEdit?: (a: Appointment) => void
  onDelete?: (a: Appointment) => void
  onStatus?: (a: Appointment, s: AppointmentStatus) => void
}

/** Tarjeta grande y legible de una cita médica, con sus acciones. */
export function AppointmentCard({ appointment: a, onEdit, onDelete, onStatus }: Props) {
  const meta = STATUS_META[a.status]
  const activa = a.status === 'pendiente' || a.status === 'confirmada'

  return (
    <article className={`rounded-2xl border-2 bg-card p-5 shadow-sm sm:p-6 ${meta.classes.split(' ')[2]}`}>
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <p className="flex items-center gap-2 text-2xl font-bold leading-tight">
            <CalendarDays className="h-7 w-7 shrink-0 text-primary" aria-hidden />
            {formatMedium(a.date)}
          </p>
          <p className="mt-1 flex items-center gap-2 text-xl font-bold text-primary">
            <Clock className="h-6 w-6 shrink-0" aria-hidden />
            {formatTime(a.time)}
          </p>
        </div>
        <StatusBadge status={a.status} big />
      </div>

      <div className="mt-4 space-y-2.5 text-lg leading-relaxed">
        <p className="flex items-start gap-3">
          <Stethoscope className="mt-1 h-6 w-6 shrink-0 text-primary" aria-hidden />
          <span>
            <strong>{a.doctor}</strong> — {a.specialty}
          </span>
        </p>
        <p className="flex items-start gap-3">
          <MapPin className="mt-1 h-6 w-6 shrink-0 text-primary" aria-hidden />
          <span>
            <strong>{a.place}</strong>
            {a.address && <span className="block text-muted-foreground">{a.address}</span>}
          </span>
        </p>
        {a.phone && (
          <p className="flex items-start gap-3">
            <Phone className="mt-1 h-6 w-6 shrink-0 text-primary" aria-hidden />
            <a className="font-bold text-primary underline" href={`tel:${a.phone.replace(/\D/g, '')}`}>
              {a.phone}
            </a>
          </p>
        )}
        {a.needsTransport && (
          <p className="flex items-start gap-3 rounded-xl bg-muted px-3 py-2">
            <Car className="mt-1 h-6 w-6 shrink-0 text-primary" aria-hidden />
            <span>
              <strong>Necesita transporte.</strong>
              {a.companion ? ` Acompaña: ${a.companion}.` : ' Aún no se indicó quién acompaña.'}
            </span>
          </p>
        )}
        {!a.needsTransport && a.companion && (
          <p className="flex items-start gap-3">
            <UserCheck className="mt-1 h-6 w-6 shrink-0 text-primary" aria-hidden />
            <span>Acompaña: {a.companion}</span>
          </p>
        )}
        {a.notes && (
          <p className="flex items-start gap-3 rounded-xl bg-[#FFF9E6] px-3 py-2">
            <FileText className="mt-1 h-6 w-6 shrink-0 text-[#7A5200]" aria-hidden />
            <span>{a.notes}</span>
          </p>
        )}
      </div>

      {(onEdit || onDelete || onStatus) && (
        <div className="mt-5 flex flex-wrap gap-3">
          {activa && a.date >= todayStr() && (
            <div className="grid w-full gap-3 sm:grid-cols-2">
              <Button
                onClick={() => {
                  downloadIcs(`cita-${a.date}-${a.specialty.toLowerCase().replace(/\s+/g, '-')}.ics`, buildAppointmentIcs(a))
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
                  const ics = buildAppointmentIcs(a)
                  const res = await shareIcs(
                    `cita-${a.date}.ics`,
                    ics,
                    `Cita de ${a.specialty} con ${a.doctor}: ${formatMedium(a.date)} a las ${formatTime(a.time)} en ${a.place}. Le envío el archivo de calendario: al abrirlo y tocar «Agregar», las alarmas le avisarán a usted también.`,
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
            </div>
          )}
          {onStatus && activa && a.status === 'pendiente' && (
            <Button onClick={() => onStatus(a, 'confirmada')} className="touch-target flex-1 text-lg font-bold">
              ✓ Confirmar cita
            </Button>
          )}
          {onStatus && activa && (
            <Button
              onClick={() => onStatus(a, 'realizada')}
              variant="secondary"
              className="touch-target flex-1 text-lg font-bold"
            >
              ✓ Marcar como realizada
            </Button>
          )}
          {onEdit && (
            <Button
              onClick={() => onEdit(a)}
              variant="outline"
              className="touch-target flex-1 text-lg font-bold"
            >
              <Pencil className="mr-2 h-5 w-5" aria-hidden /> Editar
            </Button>
          )}
          {onDelete && (
            <Button
              onClick={() => onDelete(a)}
              variant="outline"
              className="touch-target flex-1 border-[#EBA9A9] text-lg font-bold text-[#9C2B2B] hover:bg-[#FBE6E6]"
            >
              <Trash2 className="mr-2 h-5 w-5" aria-hidden /> Eliminar
            </Button>
          )}
        </div>
      )}
    </article>
  )
}
