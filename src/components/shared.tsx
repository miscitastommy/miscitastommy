import { cloneElement, isValidElement, useId, type ComponentType, type ReactElement, type ReactNode } from 'react'
import { CheckCheck, CheckCircle2, Clock, XCircle } from 'lucide-react'
import type { AppointmentStatus } from '@/lib/types'
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { Button } from '@/components/ui/button'

/* ---------- Estado de la cita: color + icono + texto (nunca solo color) ---------- */

export const STATUS_META: Record<
  AppointmentStatus,
  { label: string; icon: ComponentType<{ className?: string }>; classes: string; dot: string }
> = {
  pendiente: {
    label: 'Pendiente',
    icon: Clock,
    classes: 'bg-[#FFF6DB] text-[#7A5200] border-[#E0C25C]',
    dot: '#D9A514',
  },
  confirmada: {
    label: 'Confirmada',
    icon: CheckCircle2,
    classes: 'bg-[#E2F4E8] text-[#1B6B3D] border-[#9BD3AE]',
    dot: '#2E9E5B',
  },
  realizada: {
    label: 'Realizada',
    icon: CheckCheck,
    classes: 'bg-[#E2EDFB] text-[#2A5AA8] border-[#A9C6EE]',
    dot: '#4A7FD0',
  },
  cancelada: {
    label: 'Cancelada',
    icon: XCircle,
    classes: 'bg-[#FBE6E6] text-[#9C2B2B] border-[#EBA9A9]',
    dot: '#C44B4B',
  },
}

export function StatusBadge({ status, big }: { status: AppointmentStatus; big?: boolean }) {
  const meta = STATUS_META[status]
  const Icon = meta.icon
  return (
    <span
      className={`inline-flex items-center gap-2 rounded-full border-2 font-bold ${meta.classes} ${
        big ? 'px-4 py-2 text-base' : 'px-3 py-1 text-sm'
      }`}
    >
      <Icon className={big ? 'h-6 w-6' : 'h-5 w-5'} aria-hidden />
      {meta.label}
    </span>
  )
}

/* ---------- Diálogo de confirmación claro ---------- */

export function ConfirmDialog({
  open,
  title,
  message,
  confirmLabel = 'Sí, continuar',
  cancelLabel = 'No, volver',
  danger,
  onConfirm,
  onCancel,
}: {
  open: boolean
  title: string
  message: string
  confirmLabel?: string
  cancelLabel?: string
  danger?: boolean
  onConfirm: () => void
  onCancel: () => void
}) {
  return (
    <Dialog open={open} onOpenChange={(o) => !o && onCancel()}>
      <DialogContent className="max-w-lg rounded-2xl p-6 sm:p-8">
        <DialogHeader>
          <DialogTitle className="text-2xl font-bold leading-snug">{title}</DialogTitle>
          <DialogDescription className="text-lg leading-relaxed text-muted-foreground">
            {message}
          </DialogDescription>
        </DialogHeader>
        <DialogFooter className="mt-4 flex-col gap-3 sm:flex-col">
          <Button
            onClick={onConfirm}
            variant={danger ? 'destructive' : 'default'}
            className="touch-target w-full text-lg font-bold"
          >
            {confirmLabel}
          </Button>
          <Button onClick={onCancel} variant="outline" className="touch-target w-full text-lg font-bold">
            {cancelLabel}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}

/* ---------- Encabezado de sección con botón de regreso grande ---------- */

export function PageHeader({
  icon: Icon,
  title,
  subtitle,
  onBack,
  actions,
}: {
  icon: ComponentType<{ className?: string }>
  title: string
  subtitle?: string
  onBack: () => void
  actions?: ReactNode
}) {
  return (
    <div className="mb-6">
      <button
        onClick={onBack}
        className="touch-target mb-4 inline-flex items-center gap-2 rounded-xl border-2 border-border bg-card px-5 text-lg font-bold text-primary shadow-sm hover:bg-muted"
      >
        <span aria-hidden className="text-2xl leading-none">←</span> Volver al inicio
      </button>
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-4">
          <span className="flex h-16 w-16 items-center justify-center rounded-2xl bg-primary text-primary-foreground">
            <Icon className="h-9 w-9" aria-hidden />
          </span>
          <div>
            <h1 className="text-3xl font-bold leading-tight sm:text-4xl">{title}</h1>
            {subtitle && <p className="mt-1 text-lg text-muted-foreground">{subtitle}</p>}
          </div>
        </div>
        {actions}
      </div>
    </div>
  )
}

/* ---------- Campos de formulario grandes ---------- */

export function Field({
  label,
  required,
  error,
  children,
  hint,
}: {
  label: string
  required?: boolean
  error?: string
  hint?: string
  children: ReactNode
}) {
  const id = useId()
  const descId = `${id}-desc`
  // Asocia la etiqueta con el campo (accesibilidad: lectores de pantalla)
  const control = isValidElement(children)
    ? cloneElement(children as ReactElement<Record<string, unknown>>, {
        id,
        'aria-invalid': error ? true : undefined,
        'aria-describedby': hint || error ? descId : undefined,
      })
    : children
  return (
    <div>
      <label htmlFor={id} className="mb-2 block text-lg font-bold">
        {label} {required && <span className="text-destructive">*</span>}
      </label>
      {control}
      {hint && !error && (
        <p id={descId} className="mt-1 text-base text-muted-foreground">
          {hint}
        </p>
      )}
      {error && (
        <p id={descId} role="alert" className="mt-2 rounded-lg bg-[#FBE6E6] px-3 py-2 text-base font-bold text-[#9C2B2B]">
          {error}
        </p>
      )}
    </div>
  )
}

export const inputClass =
  'w-full rounded-xl border-2 border-input bg-card px-4 py-3.5 text-lg focus:border-primary'

/* ---------- Estado vacío ---------- */

export function EmptyState({
  icon: Icon,
  title,
  message,
  children,
}: {
  icon: ComponentType<{ className?: string }>
  title: string
  message: string
  children?: ReactNode
}) {
  return (
    <div className="rounded-2xl border-2 border-dashed border-border bg-card p-8 text-center">
      <Icon className="mx-auto mb-3 h-14 w-14 text-muted-foreground" aria-hidden />
      <p className="text-2xl font-bold">{title}</p>
      <p className="mx-auto mt-2 max-w-md text-lg text-muted-foreground">{message}</p>
      {children && <div className="mt-5">{children}</div>}
    </div>
  )
}
