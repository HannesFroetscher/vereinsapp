import { useState } from 'react'
import { Link, useParams } from 'react-router'
import { Button } from '../../components/ui/Button'
import { Card } from '../../components/ui/Card'
import { EmptyState } from '../../components/ui/EmptyState'
import { ErrorText, Field, inputClass } from '../../components/ui/form'
import { Modal } from '../../components/ui/Modal'
import { Page } from '../../components/ui/Page'
import { PageHeader } from '../../components/ui/PageHeader'
import { Spinner } from '../../components/ui/Spinner'
import { formatDate } from '../../lib/zonedTime'
import { useAuth } from '../auth/useAuth'
import { useCreateUnit, useDeleteUnit, useUnits, type TrainingUnit } from './api'
import { categoryBySlug, fileKind, UNIT_FILE_ACCEPT, type TrainingCategoryKey } from './categories'

/** Einheiten einer Kategorie: alle sehen sie, Admins legen an (mit Datei) und löschen. */
export function CategoryPage() {
  const { kategorie } = useParams()
  const category = categoryBySlug(kategorie)
  const { isAdmin } = useAuth()
  const units = useUnits(category?.key)
  const del = useDeleteUnit()
  const [adding, setAdding] = useState(false)

  if (!category)
    return (
      <Page>
        <PageHeader title="Training" />
        <EmptyState>Diese Kategorie gibt es nicht.</EmptyState>
      </Page>
    )

  return (
    <Page>
      <Link to="/training" className="mb-2 inline-block text-sm text-primary underline">
        ← Training
      </Link>
      <PageHeader
        title={category.label}
        actions={isAdmin ? <Button onClick={() => setAdding(true)}>+ Einheit</Button> : undefined}
      />
      {units.isLoading && <Spinner />}
      <ErrorText>{units.error?.message || del.error?.message}</ErrorText>
      {units.data?.length === 0 && (
        <EmptyState>
          Noch keine Einheiten.{isAdmin && ' Lege mit „+ Einheit“ die erste an.'}
        </EmptyState>
      )}
      <ul className="space-y-3">
        {(units.data ?? []).map((u) => (
          <li key={u.id}>
            <UnitCard
              unit={u}
              canDelete={isAdmin}
              deleting={del.isPending}
              onDelete={() => {
                if (window.confirm(`„${u.title}“ wirklich löschen?`)) del.mutate(u)
              }}
            />
          </li>
        ))}
      </ul>
      {adding && <UnitDialog category={category.key} onClose={() => setAdding(false)} />}
    </Page>
  )
}

function UnitCard({
  unit,
  canDelete,
  deleting,
  onDelete,
}: {
  unit: TrainingUnit
  canDelete: boolean
  deleting: boolean
  onDelete: () => void
}) {
  const kind = fileKind(unit.file_type)
  return (
    <Card>
      <div className="flex items-start gap-3">
        <div className="min-w-0 flex-1">
          <h2 className="font-semibold">{unit.title}</h2>
          <p className="text-xs text-slate-500">{formatDate(unit.created_at)}</p>
        </div>
        {canDelete && (
          <Button variant="ghost" disabled={deleting} onClick={onDelete} aria-label="Löschen">
            🗑
          </Button>
        )}
      </div>
      {unit.description && (
        <p className="mt-2 text-sm whitespace-pre-line text-slate-700">{unit.description}</p>
      )}
      {unit.url && kind === 'image' && (
        <img
          src={unit.url}
          alt={unit.title}
          loading="lazy"
          className="mt-3 max-h-[60vh] w-full rounded-lg bg-slate-50 object-contain"
        />
      )}
      {unit.url && kind === 'video' && (
        <video
          src={unit.url}
          controls
          playsInline
          preload="metadata"
          className="mt-3 max-h-[60vh] w-full rounded-lg bg-black"
        />
      )}
      {unit.url && (
        <a
          href={unit.url}
          target="_blank"
          rel="noopener noreferrer"
          className="mt-3 inline-flex min-h-11 items-center rounded-lg px-3 text-sm font-semibold text-primary ring-1 ring-slate-200 hover:bg-primary/10"
        >
          {kind === 'pdf' ? 'PDF öffnen' : 'In voller Größe öffnen'}
        </a>
      )}
    </Card>
  )
}

function UnitDialog({ category, onClose }: { category: TrainingCategoryKey; onClose: () => void }) {
  const create = useCreateUnit()
  const [title, setTitle] = useState('')
  const [description, setDescription] = useState('')
  const [file, setFile] = useState<File | null>(null)
  return (
    <Modal title="Neue Trainingseinheit" onClose={onClose}>
      <form
        className="space-y-3"
        onSubmit={(e) => {
          e.preventDefault()
          create.mutate(
            {
              category,
              title: title.trim(),
              description: description.trim() || null,
              file,
            },
            { onSuccess: onClose },
          )
        }}
      >
        <Field label="Titel">
          <input
            className={inputClass}
            required
            maxLength={120}
            value={title}
            onChange={(e) => setTitle(e.target.value)}
          />
        </Field>
        <Field label="Beschreibung (optional)">
          <textarea
            className={inputClass}
            rows={4}
            maxLength={2000}
            value={description}
            onChange={(e) => setDescription(e.target.value)}
          />
        </Field>
        <Field label="Datei (PDF, Bild, GIF oder Video, max. 50 MB)">
          <input
            type="file"
            accept={UNIT_FILE_ACCEPT}
            onChange={(e) => setFile(e.target.files?.[0] ?? null)}
          />
        </Field>
        <ErrorText>{create.error?.message}</ErrorText>
        <div className="flex gap-2">
          <Button type="submit" disabled={create.isPending || !title.trim()}>
            {create.isPending ? 'Wird hochgeladen …' : 'Speichern'}
          </Button>
          <Button type="button" variant="secondary" onClick={onClose}>
            Abbrechen
          </Button>
        </div>
      </form>
    </Modal>
  )
}
