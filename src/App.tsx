import { useEffect, useRef, useState } from 'react'
import { HeartPulse, UserCog } from 'lucide-react'
import { Toaster } from '@/components/ui/sonner'
import type { Appointment, View } from '@/lib/types'
import { StoreProvider, computeReminders, useStore } from '@/lib/store'
import { formatMedium, formatTime, todayStr } from '@/lib/dates'
import { Inicio } from '@/views/Inicio'
import { Citas } from '@/views/Citas'
import { CitaForm } from '@/views/CitaForm'
import { Calendario } from '@/views/Calendario'
import { Medicamentos } from '@/views/Medicamentos'
import { Familia } from '@/views/Familia'
import { Cuidador } from '@/views/Cuidador'

const FONT_SCALES = [1, 1.15, 1.3]
const FONT_LABELS = ['Normal', 'Grande', 'Muy grande']

function Shell() {
  const { data, setSettings } = useStore()
  const [view, setView] = useState<View>('inicio')
  const [editing, setEditing] = useState<Appointment | null>(null)
  const [selectedDay, setSelectedDay] = useState(todayStr())
  const [caregiverUnlocked, setCaregiverUnlocked] = useState(false)

  const fontIndex = Math.max(0, FONT_SCALES.indexOf(data.settings.fontScale))

  /* Aplicar tamaño de letra global */
  useEffect(() => {
    document.documentElement.style.fontSize = `${20 * (data.settings.fontScale || 1)}px`
  }, [data.settings.fontScale])

  /* Subir al inicio al cambiar de pantalla */
  useEffect(() => {
    window.scrollTo({ top: 0 })
  }, [view])

  /* Avisos reales del navegador (solo con permiso y mientras la página esté abierta) */
  const fired = useRef<Set<string>>(new Set())
  useEffect(() => {
    if (!data.settings.notificationsEnabled) return
    if (!('Notification' in window) || Notification.permission !== 'granted') return
    const check = () => {
      for (const r of computeReminders(data.appointments, data.settings.reminderDays)) {
        const key = `${r.appointment.id}-${todayStr()}-${r.kind}`
        if (!fired.current.has(key)) {
          fired.current.add(key)
          new Notification(r.kind === 'hoy' ? 'Hoy tiene una cita médica' : 'Cita médica próxima', {
            body: `${r.appointment.specialty} con ${r.appointment.doctor} — ${formatMedium(
              r.appointment.date,
            )} a las ${formatTime(r.appointment.time)}`,
          })
        }
      }
    }
    check()
    const t = setInterval(check, 60000)
    return () => clearInterval(t)
  }, [data.appointments, data.settings.notificationsEnabled, data.settings.reminderDays])

  const navigate = (v: View) => {
    if (v === 'cita-form' && view !== 'citas' && view !== 'calendario') setEditing(null)
    setView(v)
  }

  const startEdit = (a: Appointment) => {
    setEditing(a)
    setView('cita-form')
  }

  const setFontIndex = (i: number) => {
    const clamped = Math.min(FONT_SCALES.length - 1, Math.max(0, i))
    setSettings((s) => ({ ...s, fontScale: FONT_SCALES[clamped] }))
  }

  return (
    <div className="mx-auto min-h-screen max-w-5xl px-3 pb-16 sm:px-6">
      {/* Barra superior */}
      <header className="sticky top-0 z-10 -mx-3 mb-6 border-b-2 border-border bg-background/95 px-3 py-3 backdrop-blur sm:-mx-6 sm:px-6">
        <div className="mx-auto flex max-w-5xl flex-wrap items-center justify-between gap-3">
          <button
            onClick={() => setView('inicio')}
            className="flex items-center gap-2 rounded-xl px-2 py-1 text-left"
            aria-label="Ir a la pantalla principal"
          >
            <HeartPulse className="h-9 w-9 text-[#B3261E]" aria-hidden />
            <span className="text-xl font-bold leading-tight sm:text-2xl">
              Mis Citas Médicas
              {caregiverUnlocked && (
                <span className="ml-2 rounded-full bg-[#173A5E] px-2 py-0.5 align-middle text-sm text-white">
                  Modo familiar
                </span>
              )}
            </span>
          </button>

          <div className="flex items-center gap-2">
            {/* Tamaño de letra */}
            <div className="flex items-center rounded-xl border-2 border-border bg-card" role="group" aria-label="Tamaño de letra">
              <button
                onClick={() => setFontIndex(fontIndex - 1)}
                disabled={fontIndex === 0}
                className="touch-target rounded-l-xl px-3 text-xl font-bold disabled:opacity-40"
                aria-label="Letra más pequeña"
              >
                A−
              </button>
              <span className="border-x-2 border-border px-2 py-3 text-base font-bold">{FONT_LABELS[fontIndex]}</span>
              <button
                onClick={() => setFontIndex(fontIndex + 1)}
                disabled={fontIndex === FONT_SCALES.length - 1}
                className="touch-target rounded-r-xl px-3 text-2xl font-bold disabled:opacity-40"
                aria-label="Letra más grande"
              >
                A+
              </button>
            </div>
            <button
              onClick={() => setView('cuidador')}
              className="touch-target flex items-center gap-2 rounded-xl bg-[#173A5E] px-4 text-lg font-bold text-white hover:bg-[#122F4E]"
            >
              <UserCog className="h-6 w-6" aria-hidden />
              <span className="hidden sm:inline">{caregiverUnlocked ? 'Panel familiar' : 'Soy familiar'}</span>
            </button>
          </div>
        </div>
      </header>

      <main>
        {view === 'inicio' && (
          <Inicio
            onNavigate={navigate}
            onSelectDay={(d) => {
              setSelectedDay(d)
              setView('calendario')
            }}
          />
        )}
        {view === 'citas' && <Citas onNavigate={navigate} onEdit={startEdit} />}
        {view === 'cita-form' && <CitaForm editing={editing} onNavigate={navigate} />}
        {view === 'calendario' && (
          <Calendario key={selectedDay} selectedDay={selectedDay} onNavigate={navigate} onEdit={startEdit} />
        )}
        {view === 'medicamentos' && <Medicamentos onNavigate={navigate} />}
        {view === 'familia' && <Familia onNavigate={navigate} />}
        {view === 'cuidador' && (
          <Cuidador onNavigate={navigate} unlocked={caregiverUnlocked} onUnlock={setCaregiverUnlocked} />
        )}
      </main>

      <footer className="mt-12 border-t-2 border-border pt-4 text-center text-base text-muted-foreground">
        <p>
          Aplicación de apoyo para organizar citas médicas. Los datos se guardan únicamente en este dispositivo.
        </p>
        <p className="mt-1">Ante una emergencia médica, llame de inmediato a los servicios de emergencia.</p>
      </footer>

      <Toaster position="top-center" richColors toastOptions={{ style: { fontSize: '1.1rem' } }} />
    </div>
  )
}

export default function App() {
  return (
    <StoreProvider>
      <Shell />
    </StoreProvider>
  )
}
