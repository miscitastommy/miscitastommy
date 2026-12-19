import { createContext, useContext, useEffect, useMemo, useState, type ReactNode } from 'react'
import type { AppData, Appointment, Contact, Medication, Settings } from './types'
import { buildSeedData } from './seed'
import { byDateTime, diffDays, todayStr } from './dates'

const STORAGE_KEY = 'asistente-citas-medicas-v1'

function loadData(): AppData {
  try {
    const raw = localStorage.getItem(STORAGE_KEY)
    if (raw) {
      const parsed = JSON.parse(raw) as AppData
      if (parsed && Array.isArray(parsed.appointments) && parsed.settings) return parsed
    }
  } catch {
    // datos corruptos → se siembran de nuevo
  }
  return buildSeedData()
}

export interface Store {
  data: AppData
  setAppointments: (fn: (prev: Appointment[]) => Appointment[]) => void
  setMedications: (fn: (prev: Medication[]) => Medication[]) => void
  setContacts: (fn: (prev: Contact[]) => Contact[]) => void
  setSettings: (fn: (prev: Settings) => Settings) => void
  replaceAll: (d: AppData) => void
  resetToSeed: () => void
  clearAll: () => void
}

const StoreContext = createContext<Store | null>(null)

export function StoreProvider({ children }: { children: ReactNode }) {
  const [data, setData] = useState<AppData>(loadData)

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(data))
    } catch {
      // almacenamiento lleno o bloqueado: la app sigue funcionando en memoria
    }
  }, [data])

  const store = useMemo<Store>(
    () => ({
      data,
      setAppointments: (fn) => setData((d) => ({ ...d, appointments: fn(d.appointments) })),
      setMedications: (fn) => setData((d) => ({ ...d, medications: fn(d.medications) })),
      setContacts: (fn) => setData((d) => ({ ...d, contacts: fn(d.contacts) })),
      setSettings: (fn) => setData((d) => ({ ...d, settings: fn(d.settings) })),
      replaceAll: (d) => setData(d),
      resetToSeed: () => setData(buildSeedData()),
      clearAll: () =>
        setData((d) => ({
          ...d,
          appointments: [],
          medications: [],
          contacts: [],
        })),
    }),
    [data],
  )

  return <StoreContext.Provider value={store}>{children}</StoreContext.Provider>
}

export function useStore(): Store {
  const s = useContext(StoreContext)
  if (!s) throw new Error('useStore debe usarse dentro de StoreProvider')
  return s
}

/* ---------- Derivados ---------- */

const ACTIVE: Appointment['status'][] = ['pendiente', 'confirmada']

export function upcomingAppointments(list: Appointment[]): Appointment[] {
  const hoy = todayStr()
  return list
    .filter((a) => ACTIVE.includes(a.status) && a.date >= hoy)
    .sort(byDateTime)
}

export function pastAppointments(list: Appointment[]): Appointment[] {
  const hoy = todayStr()
  return list
    .filter((a) => !ACTIVE.includes(a.status) || a.date < hoy)
    .sort((a, b) => byDateTime(b, a))
}

export function nextAppointment(list: Appointment[]): Appointment | null {
  return upcomingAppointments(list)[0] ?? null
}

export interface Reminder {
  kind: 'hoy' | 'pronto'
  appointment: Appointment
  daysUntil: number
}

/** Recordatorios visuales según los días de anticipación configurados. */
export function computeReminders(list: Appointment[], reminderDays: number): Reminder[] {
  const hoy = todayStr()
  const out: Reminder[] = []
  for (const a of upcomingAppointments(list)) {
    const d = diffDays(hoy, a.date)
    if (d === 0) out.push({ kind: 'hoy', appointment: a, daysUntil: 0 })
    else if (d > 0 && d <= reminderDays) out.push({ kind: 'pronto', appointment: a, daysUntil: d })
  }
  return out.sort((x, y) => x.daysUntil - y.daysUntil)
}

export const uid = () =>
  typeof crypto !== 'undefined' && 'randomUUID' in crypto
    ? crypto.randomUUID()
    : `id-${Date.now()}-${Math.random().toString(36).slice(2)}`

/** Solo dígitos, para enlaces tel: y wa.me */
export const digitsOnly = (s: string) => s.replace(/\D/g, '')
