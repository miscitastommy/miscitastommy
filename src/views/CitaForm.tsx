import { useState } from 'react'
import { CalendarPlus } from 'lucide-react'
import { toast } from 'sonner'
import type { Appointment, View } from '@/lib/types'
import { uid, useStore } from '@/lib/store'
import { Field, PageHeader, inputClass } from '@/components/shared'
import { Button } from '@/components/ui/button'

const SPECIALTIES = [
  'Medicina General',
  'Cardiología',
  'Oftalmología',
  'Traumatología',
  'Dermatología',
  'Odontología',
  'Neurología',
  'Nutrición',
  'Psicología',
  'Laboratorio / Exámenes',
  'Otra especialidad',
]

type Errors = Partial<Record<'date' | 'time' | 'doctor' | 'specialty' | 'place', string>>

export function CitaForm({
  editing,
  onNavigate,
}: {
  editing: Appointment | null
  onNavigate: (v: View) => void
}) {
  const { setAppointments } = useStore()
  const [form, setForm] = useState({
    date: editing?.date ?? '',
    time: editing?.time ?? '',
    doctor: editing?.doctor ?? '',
    specialty: editing?.specialty ?? '',
    place: editing?.place ?? '',
    address: editing?.address ?? '',
    phone: editing?.phone ?? '',
    notes: editing?.notes ?? '',
    needsTransport: editing?.needsTransport ?? false,
    companion: editing?.companion ?? '',
  })
  const [errors, setErrors] = useState<Errors>({})

  const set = (k: keyof typeof form, v: string | boolean) => {
    setForm((f) => ({ ...f, [k]: v }))
    setErrors((e) => ({ ...e, [k]: undefined }))
  }

  const save = () => {
    const e: Errors = {}
    if (!form.date) e.date = 'Por favor elija la fecha de la cita.'
    if (!form.time) e.time = 'Por favor elija la hora de la cita.'
    if (!form.doctor.trim()) e.doctor = 'Por favor escriba el nombre del médico.'
    if (!form.specialty.trim()) e.specialty = 'Por favor escriba la especialidad.'
    if (!form.place.trim()) e.place = 'Por favor escriba el nombre del hospital o clínica.'
    setErrors(e)
    if (Object.keys(e).length > 0) {
      toast.error('Faltan algunos datos. Revise los campos marcados en rojo.')
      return
    }
    if (editing) {
      setAppointments((prev) => prev.map((x) => (x.id === editing.id ? { ...x, ...form } : x)))
      toast.success('Los cambios se guardaron correctamente.')
    } else {
      const nueva: Appointment = {
        id: uid(),
        ...form,
        status: 'pendiente',
        createdAt: new Date().toISOString(),
      }
      setAppointments((prev) => [...prev, nueva])
      toast.success('La cita se guardó correctamente.')
    }
    onNavigate('citas')
  }

  return (
    <div>
      <PageHeader
        icon={CalendarPlus}
        title={editing ? 'Editar cita' : 'Agregar cita'}
        subtitle={editing ? 'Cambie los datos que necesite y guarde.' : 'Llene los datos de la nueva cita. Solo unos pocos son obligatorios.'}
        onBack={() => onNavigate(editing ? 'citas' : 'inicio')}
      />

      <form
        className="mx-auto max-w-2xl space-y-6 rounded-2xl border-2 border-border bg-card p-6 shadow-sm sm:p-8"
        onSubmit={(ev) => {
          ev.preventDefault()
          save()
        }}
        noValidate
      >
        <div className="grid gap-6 sm:grid-cols-2">
          <Field label="Fecha de la cita" required error={errors.date}>
            <input
              type="date"
              className={inputClass}
              value={form.date}
              onChange={(e) => set('date', e.target.value)}
            />
          </Field>
          <Field label="Hora" required error={errors.time}>
            <input
              type="time"
              className={inputClass}
              value={form.time}
              onChange={(e) => set('time', e.target.value)}
            />
          </Field>
        </div>

        <Field label="Nombre del médico" required error={errors.doctor} hint="Ejemplo: Dra. María Elena Ruiz">
          <input
            type="text"
            className={inputClass}
            value={form.doctor}
            onChange={(e) => set('doctor', e.target.value)}
            placeholder="Nombre del doctor o doctora"
          />
        </Field>

        <Field label="Especialidad médica" required error={errors.specialty}>
          <input
            type="text"
            list="especialidades"
            className={inputClass}
            value={form.specialty}
            onChange={(e) => set('specialty', e.target.value)}
            placeholder="Ejemplo: Cardiología"
          />
          <datalist id="especialidades">
            {SPECIALTIES.map((s) => (
              <option key={s} value={s} />
            ))}
          </datalist>
        </Field>

        <Field label="Hospital o clínica" required error={errors.place} hint="Ejemplo: Hospital Nacional Rosales">
          <input
            type="text"
            className={inputClass}
            value={form.place}
            onChange={(e) => set('place', e.target.value)}
            placeholder="Nombre del lugar de la cita"
          />
        </Field>

        <div className="grid gap-6 sm:grid-cols-2">
          <Field label="Dirección">
            <input
              type="text"
              className={inputClass}
              value={form.address}
              onChange={(e) => set('address', e.target.value)}
              placeholder="Opcional"
            />
          </Field>
          <Field label="Teléfono del lugar">
            <input
              type="tel"
              className={inputClass}
              value={form.phone}
              onChange={(e) => set('phone', e.target.value)}
              placeholder="Opcional"
            />
          </Field>
        </div>

        <Field label="Observaciones o indicaciones">
          <textarea
            rows={3}
            className={inputClass}
            value={form.notes}
            onChange={(e) => set('notes', e.target.value)}
            placeholder="Ejemplo: llevar carnet, ir en ayunas…"
          />
        </Field>

        <div className="rounded-xl border-2 border-border p-4">
          <label className="flex cursor-pointer items-center gap-4 text-lg font-bold">
            <input
              type="checkbox"
              checked={form.needsTransport}
              onChange={(e) => set('needsTransport', e.target.checked)}
              className="h-8 w-8 shrink-0 accent-[#1D5F8F]"
            />
            ¿Necesita transporte para llegar a la cita?
          </label>
        </div>

        <Field label="¿Quién le acompañará?">
          <input
            type="text"
            className={inputClass}
            value={form.companion}
            onChange={(e) => set('companion', e.target.value)}
            placeholder="Ejemplo: José Fonseca (hijo)"
          />
        </Field>

        <div className="flex flex-col gap-3 pt-2 sm:flex-row">
          <Button type="submit" className="touch-target flex-1 text-xl font-bold">
            {editing ? 'Guardar cambios' : 'Guardar cita'}
          </Button>
          <Button
            type="button"
            variant="outline"
            onClick={() => onNavigate(editing ? 'citas' : 'inicio')}
            className="touch-target flex-1 text-xl font-bold"
          >
            Cancelar
          </Button>
        </div>
      </form>
    </div>
  )
}
