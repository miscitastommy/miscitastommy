import { useRef, useState } from 'react'
import {
  BellRing,
  CalendarDays,
  Download,
  HeartPulse,
  History,
  KeyRound,
  MessageCircle,
  Pill,
  RotateCcw,
  Trash2,
  Upload,
  UserCog,
  Users,
} from 'lucide-react'
import { toast } from 'sonner'
import type { AppData, View } from '@/lib/types'
import { digitsOnly, nextAppointment, pastAppointments, upcomingAppointments, useStore } from '@/lib/store'
import { formatMedium, formatTime } from '@/lib/dates'
import { ConfirmDialog, PageHeader, StatusBadge, inputClass } from '@/components/shared'
import { Button } from '@/components/ui/button'

export function Cuidador({
  onNavigate,
  unlocked,
  onUnlock,
}: {
  onNavigate: (v: View) => void
  unlocked: boolean
  onUnlock: (ok: boolean) => void
}) {
  const { data, setSettings, replaceAll, resetToSeed, clearAll } = useStore()
  const [pin, setPin] = useState('')
  const [pinError, setPinError] = useState('')
  const [newPin, setNewPin] = useState('')
  const [confirmAction, setConfirmAction] = useState<'reset' | 'clear' | null>(null)
  const fileRef = useRef<HTMLInputElement>(null)

  /* ---------- Puerta con PIN ---------- */
  if (!unlocked) {
    return (
      <div>
        <PageHeader
          icon={UserCog}
          title="Modo familiar"
          subtitle="Esta sección es para el hijo, hija o cuidador."
          onBack={() => onNavigate('inicio')}
        />
        <div className="mx-auto max-w-md rounded-2xl border-2 border-border bg-card p-6 text-center shadow-sm sm:p-8">
          <KeyRound className="mx-auto mb-3 h-12 w-12 text-primary" aria-hidden />
          <p className="text-xl font-bold">Escriba el PIN de familiar o cuidador</p>
          <p className="mt-1 text-base text-muted-foreground">(PIN de demostración: 1234)</p>
          <input
            type="password"
            inputMode="numeric"
            maxLength={8}
            value={pin}
            onChange={(e) => {
              setPin(e.target.value)
              setPinError('')
            }}
            onKeyDown={(e) => {
              if (e.key === 'Enter') {
                if (pin === data.settings.caregiverPin) {
                  onUnlock(true)
                  toast.success('Modo familiar activado.')
                } else setPinError('Ese PIN no es correcto. Intente de nuevo.')
              }
            }}
            className={`${inputClass} mt-4 text-center text-2xl tracking-[0.5em]`}
            aria-label="PIN de familiar o cuidador"
          />
          {pinError && (
            <p role="alert" className="mt-2 rounded-lg bg-[#FBE6E6] px-3 py-2 text-lg font-bold text-[#9C2B2B]">
              {pinError}
            </p>
          )}
          <Button
            className="touch-target mt-4 w-full text-xl font-bold"
            onClick={() => {
              if (pin === data.settings.caregiverPin) {
                onUnlock(true)
                setPin('')
                toast.success('Modo familiar activado.')
              } else setPinError('Ese PIN no es correcto. Intente de nuevo.')
            }}
          >
            Entrar
          </Button>
        </div>
      </div>
    )
  }

  /* ---------- Panel ---------- */
  const proximas = upcomingAppointments(data.appointments)
  const anteriores = pastAppointments(data.appointments)
  const next = nextAppointment(data.appointments)

  const exportBackup = () => {
    const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = `respaldo-citas-medicas-${new Date().toISOString().slice(0, 10)}.json`
    a.click()
    URL.revokeObjectURL(url)
    toast.success('Respaldo descargado. Guárdelo en un lugar seguro.')
  }

  const importBackup = (file: File) => {
    const reader = new FileReader()
    reader.onload = () => {
      try {
        const parsed = JSON.parse(String(reader.result)) as AppData
        if (!parsed || !Array.isArray(parsed.appointments) || !Array.isArray(parsed.contacts) || !parsed.settings) {
          throw new Error('formato inválido')
        }
        replaceAll(parsed)
        toast.success('Respaldo restaurado correctamente.')
      } catch {
        toast.error('Ese archivo no es un respaldo válido.')
      }
    }
    reader.readAsText(file)
  }

  const enableNotifications = async () => {
    if (!('Notification' in window)) {
      toast.error('Este navegador no permite avisos de notificación.')
      return
    }
    const perm = await Notification.requestPermission()
    if (perm === 'granted') {
      setSettings((s) => ({ ...s, notificationsEnabled: true }))
      toast.success('Avisos activados. Funcionarán mientras esta página esté abierta.')
    } else {
      toast.error('El navegador no dio permiso para mostrar avisos.')
    }
  }

  const whatsappReminder = () => {
    if (!next || data.contacts.length === 0) return
    const c = data.contacts[0]
    const msg = `Recordatorio de cita médica: ${next.specialty} con ${next.doctor}, ${formatMedium(next.date)} a las ${formatTime(next.time)} en ${next.place}.${next.needsTransport ? ' Necesita transporte.' : ''}`
    window.open(`https://wa.me/${digitsOnly(c.phone)}?text=${encodeURIComponent(msg)}`, '_blank', 'noopener')
  }

  return (
    <div>
      <PageHeader
        icon={UserCog}
        title="Panel del familiar o cuidador"
        subtitle="Administre citas, medicamentos, contactos y ajustes."
        onBack={() => onNavigate('inicio')}
        actions={
          <Button onClick={() => onUnlock(false)} variant="outline" className="touch-target text-lg font-bold">
            Salir del modo familiar
          </Button>
        }
      />

      {/* Resumen rápido */}
      <div className="mb-8 grid grid-cols-2 gap-3 lg:grid-cols-4">
        {[
          { icon: CalendarDays, label: 'Citas próximas', value: proximas.length, view: 'citas' as View },
          { icon: History, label: 'Citas anteriores', value: anteriores.length, view: 'citas' as View },
          { icon: Pill, label: 'Medicamentos', value: data.medications.length, view: 'medicamentos' as View },
          { icon: Users, label: 'Contactos', value: data.contacts.length, view: 'familia' as View },
        ].map((s) => (
          <button
            key={s.label}
            onClick={() => onNavigate(s.view)}
            className="rounded-2xl border-2 border-border bg-card p-4 text-left shadow-sm hover:bg-muted"
          >
            <s.icon className="mb-2 h-8 w-8 text-primary" aria-hidden />
            <p className="text-3xl font-bold">{s.value}</p>
            <p className="text-base text-muted-foreground">{s.label}</p>
          </button>
        ))}
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        {/* Ajustes */}
        <section className="rounded-2xl border-2 border-border bg-card p-6 shadow-sm">
          <h2 className="mb-4 text-2xl font-bold">Ajustes</h2>

          <div className="space-y-6">
            <div>
              <label htmlFor="reminderDays" className="mb-2 block text-lg font-bold">
                Avisar de las citas con anticipación de:
              </label>
              <select
                id="reminderDays"
                className={inputClass}
                value={data.settings.reminderDays}
                onChange={(e) => {
                  setSettings((s) => ({ ...s, reminderDays: Number(e.target.value) }))
                  toast.success('Ajuste guardado.')
                }}
              >
                {[1, 2, 3, 4, 5, 6, 7].map((n) => (
                  <option key={n} value={n}>
                    {n === 1 ? '1 día' : `${n} días`}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <p className="mb-2 text-lg font-bold">Avisos del navegador</p>
              <p className="mb-2 text-base text-muted-foreground">
                Muestran un aviso real del navegador cuando hay cita hoy o mañana. Funcionan solo mientras esta página
                esté abierta. Para alarmas que suenen <strong>con la página cerrada</strong>, use «Añadir al calendario
                del teléfono» en cada cita y «Alarma diaria» en cada medicamento: el calendario del dispositivo se
                encarga de avisar.
              </p>
              {data.settings.notificationsEnabled ? (
                <p className="rounded-xl bg-[#E2F4E8] p-3 text-lg font-bold text-[#1B6B3D]">✓ Avisos activados</p>
              ) : (
                <Button onClick={enableNotifications} variant="secondary" className="touch-target w-full text-lg font-bold">
                  <BellRing className="mr-2 h-6 w-6" aria-hidden /> Activar avisos del navegador
                </Button>
              )}
            </div>

            <div>
              <p className="mb-2 text-lg font-bold">Recordar cita por WhatsApp</p>
              <p className="mb-2 text-base text-muted-foreground">
                Abre WhatsApp con un mensaje listo para enviar a {data.contacts[0]?.name ?? 'un familiar'} sobre la
                próxima cita. El mensaje lo envía usted manualmente.
              </p>
              <Button
                onClick={whatsappReminder}
                variant="secondary"
                disabled={!next || data.contacts.length === 0}
                className="touch-target w-full text-lg font-bold"
              >
                <MessageCircle className="mr-2 h-6 w-6" aria-hidden />
                {next ? 'Preparar mensaje de recordatorio' : 'No hay próxima cita o contacto'}
              </Button>
            </div>

            <div>
              <label htmlFor="newPin" className="mb-2 block text-lg font-bold">
                Cambiar PIN de familiar
              </label>
              <div className="flex gap-2">
                <input
                  id="newPin"
                  type="text"
                  inputMode="numeric"
                  maxLength={8}
                  value={newPin}
                  onChange={(e) => setNewPin(e.target.value.replace(/\D/g, ''))}
                  className={`${inputClass} text-center tracking-[0.3em]`}
                  placeholder="Nuevo PIN"
                />
                <Button
                  className="touch-target text-lg font-bold"
                  onClick={() => {
                    if (newPin.length < 4) {
                      toast.error('El PIN debe tener al menos 4 dígitos.')
                      return
                    }
                    setSettings((s) => ({ ...s, caregiverPin: newPin }))
                    setNewPin('')
                    toast.success('PIN actualizado correctamente.')
                  }}
                >
                  Guardar
                </Button>
              </div>
            </div>
          </div>
        </section>

        {/* Datos y respaldo */}
        <section className="rounded-2xl border-2 border-border bg-card p-6 shadow-sm">
          <h2 className="mb-4 text-2xl font-bold">Datos y respaldo</h2>
          <div className="space-y-3">
            <Button onClick={exportBackup} variant="secondary" className="touch-target w-full text-lg font-bold">
              <Download className="mr-2 h-6 w-6" aria-hidden /> Descargar respaldo (archivo)
            </Button>
            <Button onClick={() => fileRef.current?.click()} variant="secondary" className="touch-target w-full text-lg font-bold">
              <Upload className="mr-2 h-6 w-6" aria-hidden /> Restaurar desde un respaldo
            </Button>
            <input
              ref={fileRef}
              type="file"
              accept="application/json"
              className="hidden"
              onChange={(e) => {
                const f = e.target.files?.[0]
                if (f) importBackup(f)
                e.target.value = ''
              }}
            />
            <Button onClick={() => setConfirmAction('reset')} variant="outline" className="touch-target w-full text-lg font-bold">
              <RotateCcw className="mr-2 h-6 w-6" aria-hidden /> Restaurar datos de ejemplo
            </Button>
            <Button
              onClick={() => setConfirmAction('clear')}
              variant="outline"
              className="touch-target w-full border-[#EBA9A9] text-lg font-bold text-[#9C2B2B] hover:bg-[#FBE6E6]"
            >
              <Trash2 className="mr-2 h-6 w-6" aria-hidden /> Borrar todos los datos
            </Button>
            <p className="flex items-start gap-2 rounded-xl bg-muted p-3 text-base leading-relaxed text-muted-foreground">
              <HeartPulse className="mt-0.5 h-5 w-5 shrink-0" aria-hidden />
              Los datos se guardan únicamente en este dispositivo (almacenamiento local del navegador). Descargue
              respaldos con regularidad.
            </p>
          </div>
        </section>
      </div>

      {/* Historial completo */}
      <section className="mt-8">
        <h2 className="mb-3 text-2xl font-bold">Historial de citas</h2>
        {anteriores.length === 0 ? (
          <p className="rounded-2xl border-2 border-dashed border-border bg-card p-5 text-lg">
            Todavía no hay citas anteriores.
          </p>
        ) : (
          <ul className="space-y-3">
            {anteriores.map((a) => (
              <li
                key={a.id}
                className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border-2 border-border bg-card p-4"
              >
                <span>
                  <span className="block text-xl font-bold">
                    {formatMedium(a.date)} · {formatTime(a.time)}
                  </span>
                  <span className="block text-lg text-muted-foreground">
                    {a.specialty} — {a.doctor} · {a.place}
                  </span>
                </span>
                <StatusBadge status={a.status} />
              </li>
            ))}
          </ul>
        )}
      </section>

      <ConfirmDialog
        open={confirmAction !== null}
        title={confirmAction === 'reset' ? '¿Restaurar los datos de ejemplo?' : '¿Borrar todos los datos?'}
        message={
          confirmAction === 'reset'
            ? 'Se reemplazará toda la información actual por los datos de ejemplo.'
            : 'Se borrarán todas las citas, medicamentos y contactos. Esta acción no se puede deshacer.'
        }
        confirmLabel={confirmAction === 'reset' ? 'Sí, restaurar ejemplos' : 'Sí, borrar todo'}
        cancelLabel="No, cancelar"
        danger
        onConfirm={() => {
          if (confirmAction === 'reset') {
            resetToSeed()
            toast.success('Datos de ejemplo restaurados.')
          } else {
            clearAll()
            toast.success('Se borraron todos los datos.')
          }
          setConfirmAction(null)
        }}
        onCancel={() => setConfirmAction(null)}
      />
    </div>
  )
}
