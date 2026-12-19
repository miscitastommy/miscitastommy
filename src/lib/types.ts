export type AppointmentStatus = 'pendiente' | 'confirmada' | 'realizada' | 'cancelada'

export interface Appointment {
  id: string
  date: string // 'YYYY-MM-DD' (fecha local)
  time: string // 'HH:MM' 24 h
  doctor: string
  specialty: string
  place: string
  address: string
  phone: string
  notes: string
  needsTransport: boolean
  companion: string
  status: AppointmentStatus
  createdAt: string
}

export interface Medication {
  id: string
  name: string
  dose: string
  schedule: string
  frequency: string
  prescribedBy: string
  notes: string
}

export interface Contact {
  id: string
  name: string
  phone: string
  relationship: string
}

export interface Settings {
  fontScale: number // 1 | 1.15 | 1.3
  reminderDays: number // días de anticipación del recordatorio
  caregiverPin: string
  notificationsEnabled: boolean
}

export interface AppData {
  appointments: Appointment[]
  medications: Medication[]
  contacts: Contact[]
  settings: Settings
}

export type View =
  | 'inicio'
  | 'citas'
  | 'cita-form'
  | 'calendario'
  | 'medicamentos'
  | 'familia'
  | 'cuidador'

export type Mode = 'senior' | 'caregiver'
