import { useState } from 'react'
import { HeartHandshake, MessageCircle, Pencil, Phone, Plus, Siren, Trash2, UserRound } from 'lucide-react'
import { toast } from 'sonner'
import type { Contact, View } from '@/lib/types'
import { digitsOnly, uid, useStore } from '@/lib/store'
import { ConfirmDialog, EmptyState, Field, PageHeader, inputClass } from '@/components/shared'
import { Button } from '@/components/ui/button'
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog'

const EMPTY: Omit<Contact, 'id'> = { name: '', phone: '', relationship: '' }

const HELP_MESSAGE = 'Necesito ayuda, por favor contácteme lo antes posible.'

export function Familia({ onNavigate }: { onNavigate: (v: View) => void }) {
  const { data, setContacts } = useStore()
  const [formOpen, setFormOpen] = useState(false)
  const [editing, setEditing] = useState<Contact | null>(null)
  const [form, setForm] = useState(EMPTY)
  const [error, setError] = useState('')
  const [toDelete, setToDelete] = useState<Contact | null>(null)
  const [helpOpen, setHelpOpen] = useState(false)

  const openNew = () => {
    setEditing(null)
    setForm(EMPTY)
    setError('')
    setFormOpen(true)
  }

  const openEdit = (c: Contact) => {
    setEditing(c)
    const { id: _id, ...rest } = c
    setForm(rest)
    setError('')
    setFormOpen(true)
  }

  const save = () => {
    if (!form.name.trim() || !form.phone.trim()) {
      setError('Por favor escriba el nombre y el número de teléfono.')
      return
    }
    if (editing) {
      setContacts((prev) => prev.map((x) => (x.id === editing.id ? { ...x, ...form } : x)))
      toast.success('Los cambios se guardaron correctamente.')
    } else {
      setContacts((prev) => [...prev, { id: uid(), ...form }])
      toast.success('El contacto se guardó correctamente.')
    }
    setFormOpen(false)
  }

  const waLink = (c: Contact, msg?: string) =>
    `https://wa.me/${digitsOnly(c.phone)}${msg ? `?text=${encodeURIComponent(msg)}` : ''}`

  return (
    <div>
      <PageHeader
        icon={HeartHandshake}
        title="Mi Familia"
        subtitle="Toque un botón para llamar o escribir."
        onBack={() => onNavigate('inicio')}
        actions={
          <Button onClick={openNew} className="touch-target text-lg font-bold">
            <Plus className="mr-2 h-6 w-6" aria-hidden /> Agregar contacto
          </Button>
        }
      />

      {/* Botón de ayuda destacado */}
      <button
        onClick={() => setHelpOpen(true)}
        className="mb-8 flex min-h-[96px] w-full items-center justify-center gap-4 rounded-2xl bg-[#B3261E] p-5 text-3xl font-bold tracking-wide text-white shadow-lg hover:bg-[#9A1F18] sm:text-4xl"
      >
        <Siren className="h-12 w-12 shrink-0" aria-hidden />
        NECESITO AYUDA
      </button>

      {data.contacts.length === 0 ? (
        <EmptyState
          icon={UserRound}
          title="No hay contactos anotados"
          message="Agregue a sus familiares para poder llamarlos con un solo toque."
        >
          <Button onClick={openNew} className="touch-target text-lg font-bold">
            <Plus className="mr-2 h-6 w-6" aria-hidden /> Agregar el primero
          </Button>
        </EmptyState>
      ) : (
        <div className="space-y-4">
          {data.contacts.map((c) => (
            <article key={c.id} className="rounded-2xl border-2 border-border bg-card p-5 shadow-sm">
              <div className="flex flex-wrap items-center justify-between gap-4">
                <div className="flex items-center gap-4">
                  <span className="flex h-16 w-16 shrink-0 items-center justify-center rounded-full bg-secondary">
                    <UserRound className="h-9 w-9 text-secondary-foreground" aria-hidden />
                  </span>
                  <div>
                    <p className="text-2xl font-bold leading-tight">{c.name}</p>
                    <p className="text-lg text-muted-foreground">
                      {c.relationship} · {c.phone}
                    </p>
                  </div>
                </div>
                <div className="flex gap-2">
                  <button
                    onClick={() => openEdit(c)}
                    aria-label={`Editar a ${c.name}`}
                    className="touch-target rounded-xl border-2 border-border bg-card p-3 hover:bg-muted"
                  >
                    <Pencil className="h-6 w-6" aria-hidden />
                  </button>
                  <button
                    onClick={() => setToDelete(c)}
                    aria-label={`Eliminar a ${c.name}`}
                    className="touch-target rounded-xl border-2 border-[#EBA9A9] bg-card p-3 text-[#9C2B2B] hover:bg-[#FBE6E6]"
                  >
                    <Trash2 className="h-6 w-6" aria-hidden />
                  </button>
                </div>
              </div>
              <div className="mt-4 grid gap-3 sm:grid-cols-2">
                <a
                  href={`tel:${digitsOnly(c.phone)}`}
                  className="touch-target flex items-center justify-center gap-3 rounded-xl bg-[#2E7D4F] px-4 text-xl font-bold text-white shadow hover:bg-[#276B44]"
                >
                  <Phone className="h-7 w-7" aria-hidden /> Llamar
                </a>
                <a
                  href={waLink(c)}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="touch-target flex items-center justify-center gap-3 rounded-xl bg-[#1D5F8F] px-4 text-xl font-bold text-white shadow hover:bg-[#185079]"
                >
                  <MessageCircle className="h-7 w-7" aria-hidden /> WhatsApp
                </a>
              </div>
            </article>
          ))}
        </div>
      )}

      {/* Diálogo NECESITO AYUDA */}
      <Dialog open={helpOpen} onOpenChange={setHelpOpen}>
        <DialogContent className="max-w-xl rounded-2xl p-6 sm:p-8">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-3 text-3xl font-bold text-[#B3261E]">
              <Siren className="h-9 w-9" aria-hidden /> Necesito ayuda
            </DialogTitle>
          </DialogHeader>
          <p className="text-xl leading-relaxed">
            Elija a quién desea avisar. Al tocar un botón se abrirá la llamada o WhatsApp de su teléfono.
          </p>
          <div className="mt-4 space-y-3">
            {data.contacts.length === 0 && (
              <p className="rounded-xl bg-muted p-4 text-lg">
                Aún no hay contactos. Agregue primero a un familiar.
              </p>
            )}
            {data.contacts.map((c) => (
              <div key={c.id} className="rounded-xl border-2 border-border p-4">
                <p className="text-xl font-bold">
                  {c.name} <span className="font-normal text-muted-foreground">({c.relationship})</span>
                </p>
                <div className="mt-2 grid gap-2 sm:grid-cols-2">
                  <a
                    href={`tel:${digitsOnly(c.phone)}`}
                    className="touch-target flex items-center justify-center gap-2 rounded-xl bg-[#2E7D4F] text-lg font-bold text-white"
                  >
                    <Phone className="h-6 w-6" aria-hidden /> Llamar
                  </a>
                  <a
                    href={waLink(c, HELP_MESSAGE)}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="touch-target flex items-center justify-center gap-2 rounded-xl bg-[#1D5F8F] text-lg font-bold text-white"
                  >
                    <MessageCircle className="h-6 w-6" aria-hidden /> Avisar por WhatsApp
                  </a>
                </div>
              </div>
            ))}
          </div>
          <Button onClick={() => setHelpOpen(false)} variant="outline" className="touch-target mt-4 w-full text-xl font-bold">
            Cerrar
          </Button>
        </DialogContent>
      </Dialog>

      {/* Formulario de contacto */}
      <Dialog open={formOpen} onOpenChange={setFormOpen}>
        <DialogContent className="max-w-xl rounded-2xl p-6 sm:p-8">
          <DialogHeader>
            <DialogTitle className="text-2xl font-bold">{editing ? 'Editar contacto' : 'Agregar contacto'}</DialogTitle>
          </DialogHeader>
          <div className="space-y-5">
            {error && (
              <p role="alert" className="rounded-lg bg-[#FBE6E6] px-3 py-2 text-lg font-bold text-[#9C2B2B]">
                {error}
              </p>
            )}
            <Field label="Nombre del familiar" required>
              <input
                className={inputClass}
                value={form.name}
                onChange={(e) => {
                  setForm((f) => ({ ...f, name: e.target.value }))
                  setError('')
                }}
                placeholder="Ejemplo: José Fonseca"
              />
            </Field>
            <Field label="Número de teléfono" required hint="Ejemplo: +503 7012-3456">
              <input
                type="tel"
                className={inputClass}
                value={form.phone}
                onChange={(e) => {
                  setForm((f) => ({ ...f, phone: e.target.value }))
                  setError('')
                }}
              />
            </Field>
            <Field label="Parentesco" hint="Ejemplo: hijo, hija, nieta, vecina…">
              <input
                className={inputClass}
                value={form.relationship}
                onChange={(e) => setForm((f) => ({ ...f, relationship: e.target.value }))}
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
        title="¿Eliminar este contacto?"
        message={toDelete ? `Se eliminará a ${toDelete.name} de la lista de contactos.` : ''}
        confirmLabel="Sí, eliminar"
        cancelLabel="No, conservarlo"
        danger
        onConfirm={() => {
          if (toDelete) {
            setContacts((prev) => prev.filter((x) => x.id !== toDelete.id))
            toast.success('El contacto se eliminó.')
          }
          setToDelete(null)
        }}
        onCancel={() => setToDelete(null)}
      />
    </div>
  )
}
