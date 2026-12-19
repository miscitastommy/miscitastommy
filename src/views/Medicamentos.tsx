import { useState } from 'react'
import { AlertTriangle, BellPlus, Clock, FileText, Pencil, Pill, Plus, Repeat, Share2, Stethoscope, Trash2 } from 'lucide-react'
import { toast } from 'sonner'
import type { Medication, View } from '@/lib/types'
import { uid, useStore } from '@/lib/store'
import { buildMedicationIcs, downloadIcs, parseTimesFromSchedule, shareIcs } from '@/lib/ics'
import { ConfirmDialog, EmptyState, Field, PageHeader, inputClass } from '@/components/shared'
import { Button } from '@/components/ui/button'
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog'

const EMPTY: Omit<Medication, 'id'> = {
  name: '',
  dose: '',
  schedule: '',
  frequency: '',
  prescribedBy: '',
  notes: '',
}

export function Medicamentos({ onNavigate }: { onNavigate: (v: View) => void }) {
  const { data, setMedications } = useStore()
  const [editing, setEditing] = useState<Medication | null>(null) // null = cerrado
  const [formOpen, setFormOpen] = useState(false)
  const [form, setForm] = useState(EMPTY)
  const [nameError, setNameError] = useState('')
  const [toDelete, setToDelete] = useState<Medication | null>(null)
  const [remindFor, setRemindFor] = useState<Medication | null>(null)
  const [remindTimes, setRemindTimes] = useState<string[]>([])

  const openNew = () => {
    setEditing(null)
    setForm(EMPTY)
    setNameError('')
    setFormOpen(true)
  }

  const openEdit = (m: Medication) => {
    setEditing(m)
    const { id: _id, ...rest } = m
    setForm(rest)
    setNameError('')
    setFormOpen(true)
  }

  const openReminder = (m: Medication) => {
    const parsed = parseTimesFromSchedule(m.schedule)
    setRemindFor(m)
    setRemindTimes(parsed.length > 0 ? parsed : [''])
  }

  const validTimes = () => {
    const times = remindTimes.filter((t) => t)
    if (times.length === 0) {
      toast.error('Escriba al menos un horario para la alarma.')
      return null
    }
    return times
  }

  const downloadReminder = () => {
    if (!remindFor) return
    const times = validTimes()
    if (!times) return
    downloadIcs(
      `recordatorio-${remindFor.name.toLowerCase().replace(/\s+/g, '-')}.ics`,
      buildMedicationIcs(remindFor, times),
    )
    toast.success(
      'Archivo de calendario descargado. Ábralo en su teléfono y toque «Agregar» para activar la alarma diaria.',
      { duration: 8000 },
    )
    setRemindFor(null)
  }

  const shareReminder = async () => {
    if (!remindFor) return
    const times = validTimes()
    if (!times) return
    const res = await shareIcs(
      `recordatorio-${remindFor.name.toLowerCase().replace(/\s+/g, '-')}.ics`,
      buildMedicationIcs(remindFor, times),
      `Recordatorio de medicamento: ${remindFor.name}${remindFor.dose ? ` (${remindFor.dose})` : ''}, todos los días a las ${times.join(' y ')}. Le envío el archivo de calendario: al abrirlo y tocar «Agregar», la alarma diaria también sonará en su teléfono.`,
    )
    if (res === 'shared') {
      toast.success('Elija a su familiar en la ventana para enviarle el recordatorio.')
      setRemindFor(null)
    } else {
      toast.success(
        'Archivo descargado. Envíelo a su familiar por WhatsApp o correo: al abrirlo, la alarma diaria también sonará en SU teléfono.',
        { duration: 8000 },
      )
      setRemindFor(null)
    }
  }

  const save = () => {
    if (!form.name.trim()) {
      setNameError('Por favor escriba el nombre del medicamento.')
      return
    }
    if (editing) {
      setMedications((prev) => prev.map((x) => (x.id === editing.id ? { ...x, ...form } : x)))
      toast.success('Los cambios se guardaron correctamente.')
    } else {
      setMedications((prev) => [...prev, { id: uid(), ...form }])
      toast.success('El medicamento se guardó correctamente.')
    }
    setFormOpen(false)
  }

  return (
    <div>
      <PageHeader
        icon={Pill}
        title="Mis Medicamentos"
        subtitle="Su lista de medicinas, siempre a la mano."
        onBack={() => onNavigate('inicio')}
        actions={
          <Button onClick={openNew} className="touch-target text-lg font-bold">
            <Plus className="mr-2 h-6 w-6" aria-hidden /> Agregar medicamento
          </Button>
        }
      />

      {/* Aviso importante */}
      <div className="mb-6 flex items-start gap-3 rounded-2xl border-2 border-[#E0C25C] bg-[#FFF6DB] p-5">
        <AlertTriangle className="mt-1 h-8 w-8 shrink-0 text-[#7A5200]" aria-hidden />
        <p className="text-lg leading-relaxed">
          <strong>Importante:</strong> esta sección solo sirve para organizar su información. No agregue, cambie ni
          suspenda medicamentos sin consultar primero con su médico.
        </p>
      </div>

      {data.medications.length === 0 ? (
        <EmptyState
          icon={Pill}
          title="No hay medicamentos anotados"
          message="Agregue sus medicinas para tenerlas siempre presentes y mostrarlas al médico."
        >
          <Button onClick={openNew} className="touch-target text-lg font-bold">
            <Plus className="mr-2 h-6 w-6" aria-hidden /> Agregar el primero
          </Button>
        </EmptyState>
      ) : (
        <div className="grid gap-4 md:grid-cols-2">
          {data.medications.map((m) => (
            <article key={m.id} className="rounded-2xl border-2 border-border bg-card p-5 shadow-sm">
              <p className="flex items-center gap-3 text-2xl font-bold">
                <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-secondary">
                  <Pill className="h-7 w-7 text-secondary-foreground" aria-hidden />
                </span>
                {m.name}
              </p>
              <div className="mt-3 space-y-2 text-lg leading-relaxed">
                {m.dose && (
                  <p>
                    <strong>Dosis:</strong> {m.dose}
                  </p>
                )}
                {m.schedule && (
                  <p className="flex items-center gap-2">
                    <Clock className="h-5 w-5 shrink-0 text-primary" aria-hidden /> {m.schedule}
                  </p>
                )}
                {m.frequency && (
                  <p className="flex items-center gap-2">
                    <Repeat className="h-5 w-5 shrink-0 text-primary" aria-hidden /> {m.frequency}
                  </p>
                )}
                {m.prescribedBy && (
                  <p className="flex items-center gap-2">
                    <Stethoscope className="h-5 w-5 shrink-0 text-primary" aria-hidden /> Indicado por: {m.prescribedBy}
                  </p>
                )}
                {m.notes && (
                  <p className="flex items-start gap-2 rounded-lg bg-muted px-3 py-2">
                    <FileText className="mt-1 h-5 w-5 shrink-0 text-primary" aria-hidden /> {m.notes}
                  </p>
                )}
              </div>
              <div className="mt-4 space-y-3">
                <Button
                  onClick={() => openReminder(m)}
                  variant="secondary"
                  className="touch-target w-full text-lg font-bold"
                >
                  <BellPlus className="mr-2 h-6 w-6" aria-hidden /> Alarma diaria en mi teléfono
                </Button>
                <div className="flex gap-3">
                  <Button onClick={() => openEdit(m)} variant="outline" className="touch-target flex-1 text-lg font-bold">
                    <Pencil className="mr-2 h-5 w-5" aria-hidden /> Editar
                  </Button>
                <Button
                  onClick={() => setToDelete(m)}
                  variant="outline"
                  className="touch-target flex-1 border-[#EBA9A9] text-lg font-bold text-[#9C2B2B] hover:bg-[#FBE6E6]"
                >
                  <Trash2 className="mr-2 h-5 w-5" aria-hidden /> Eliminar
                  </Button>
                </div>
              </div>
            </article>
          ))}
        </div>
      )}

      {/* Diálogo de alarma diaria en el teléfono */}
      <Dialog open={!!remindFor} onOpenChange={(o) => !o && setRemindFor(null)}>
        <DialogContent className="max-w-xl rounded-2xl p-6 sm:p-8">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-3 text-2xl font-bold">
              <BellPlus className="h-8 w-8 text-primary" aria-hidden /> Alarma diaria para {remindFor?.name}
            </DialogTitle>
          </DialogHeader>
          <p className="text-lg leading-relaxed text-muted-foreground">
            Se descargará un archivo de calendario. <strong>Ábralo en su teléfono y toque «Agregar»</strong>: la alarma
            sonará <strong>todos los días</strong> a la hora indicada, aunque esta página esté cerrada.
          </p>
          <div className="mt-4 space-y-4">
            <p className="text-lg font-bold">¿A qué hora debe sonar la alarma?</p>
            {remindTimes.map((t, i) => (
              <div key={i} className="flex items-center gap-3">
                <input
                  type="time"
                  value={t}
                  aria-label={`Horario ${i + 1}`}
                  onChange={(e) =>
                    setRemindTimes((prev) => prev.map((x, j) => (j === i ? e.target.value : x)))
                  }
                  className={`${inputClass} flex-1`}
                />
                {remindTimes.length > 1 && (
                  <button
                    onClick={() => setRemindTimes((prev) => prev.filter((_, j) => j !== i))}
                    aria-label={`Quitar horario ${i + 1}`}
                    className="touch-target rounded-xl border-2 border-[#EBA9A9] p-3 text-[#9C2B2B] hover:bg-[#FBE6E6]"
                  >
                    <Trash2 className="h-6 w-6" aria-hidden />
                  </button>
                )}
              </div>
            ))}
            {remindTimes.length < 3 && (
              <Button variant="outline" onClick={() => setRemindTimes((prev) => [...prev, ''])} className="touch-target w-full text-lg font-bold">
                <Plus className="mr-2 h-5 w-5" aria-hidden /> Agregar otro horario
              </Button>
            )}
          </div>
          <div className="mt-5 flex flex-col gap-3">
            <Button onClick={downloadReminder} className="touch-target w-full text-xl font-bold">
              Descargar recordatorio
            </Button>
            <Button
              onClick={shareReminder}
              variant="outline"
              className="touch-target w-full border-[#9BD3AE] text-xl font-bold text-[#1B6B3D] hover:bg-[#E2F4E8]"
            >
              <Share2 className="mr-2 h-6 w-6" aria-hidden /> Compartir con un familiar
            </Button>
            <Button onClick={() => setRemindFor(null)} variant="outline" className="touch-target w-full text-xl font-bold">
              Cancelar
            </Button>
          </div>
        </DialogContent>
      </Dialog>

      {/* Formulario */}
      <Dialog open={formOpen} onOpenChange={setFormOpen}>
        <DialogContent className="max-h-[90vh] max-w-xl overflow-y-auto rounded-2xl p-6 sm:p-8">
          <DialogHeader>
            <DialogTitle className="text-2xl font-bold">
              {editing ? 'Editar medicamento' : 'Agregar medicamento'}
            </DialogTitle>
          </DialogHeader>
          <div className="space-y-5">
            <Field label="Nombre del medicamento" required error={nameError} hint="Ejemplo: Losartán">
              <input
                className={inputClass}
                value={form.name}
                onChange={(e) => {
                  setForm((f) => ({ ...f, name: e.target.value }))
                  setNameError('')
                }}
                placeholder="Nombre de la medicina"
              />
            </Field>
            <Field label="Dosis indicada" hint="Ejemplo: 50 mg — 1 tableta">
              <input
                className={inputClass}
                value={form.dose}
                onChange={(e) => setForm((f) => ({ ...f, dose: e.target.value }))}
              />
            </Field>
            <div className="grid gap-5 sm:grid-cols-2">
              <Field label="Horario" hint="Ejemplo: 7:00 a. m.">
                <input
                  className={inputClass}
                  value={form.schedule}
                  onChange={(e) => setForm((f) => ({ ...f, schedule: e.target.value }))}
                />
              </Field>
              <Field label="Frecuencia" hint="Ejemplo: cada 12 horas">
                <input
                  className={inputClass}
                  value={form.frequency}
                  onChange={(e) => setForm((f) => ({ ...f, frequency: e.target.value }))}
                />
              </Field>
            </div>
            <Field label="Médico que lo indicó">
              <input
                className={inputClass}
                value={form.prescribedBy}
                onChange={(e) => setForm((f) => ({ ...f, prescribedBy: e.target.value }))}
              />
            </Field>
            <Field label="Observaciones">
              <textarea
                rows={2}
                className={inputClass}
                value={form.notes}
                onChange={(e) => setForm((f) => ({ ...f, notes: e.target.value }))}
                placeholder="Ejemplo: tomar con el desayuno"
              />
            </Field>
            <div className="flex flex-col gap-3">
              <Button onClick={save} className="touch-target w-full text-xl font-bold">
                Guardar
              </Button>
              <Button onClick={() => setFormOpen(false)} variant="outline" className="touch-target w-full text-xl font-bold">
                Cancelar
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>

      <ConfirmDialog
        open={!!toDelete}
        title="¿Eliminar este medicamento?"
        message={toDelete ? `Se eliminará "${toDelete.name}" de la lista. Recuerde: esto solo borra el apunte, no cambia su tratamiento.` : ''}
        confirmLabel="Sí, eliminar"
        cancelLabel="No, conservarlo"
        danger
        onConfirm={() => {
          if (toDelete) {
            setMedications((prev) => prev.filter((x) => x.id !== toDelete.id))
            toast.success('El medicamento se eliminó de la lista.')
          }
          setToDelete(null)
        }}
        onCancel={() => setToDelete(null)}
      />
    </div>
  )
}
