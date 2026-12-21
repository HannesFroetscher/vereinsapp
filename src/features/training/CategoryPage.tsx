import { useState } from 'react'
import { Link, useParams } from 'react-router'
import { PdfViewer } from '../../components/pdf/PdfViewer'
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
import { useDeleteUnit, useSaveUnit, useUnits, type TrainingUnit, type UnitFields } from './api'
import { categoryBySlug, fileKind, UNIT_FILE_ACCEPT, type TrainingCategoryKey } from './categories'

/** Übungen einer Kategorie: alle sehen sie, Admins legen an (mit Datei) und löschen. */
export function CategoryPage() {
  const { kategorie } = useParams()
  const category = categoryBySlug(kategorie)
  const { isAdmin } = useAuth()
  const units = useUnits(category?.key)
  const del = useDeleteUnit()
  const [dialog, setDialog] = useState<{ unit?: TrainingUnit } | null>(null)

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
        actions={isAdmin ? <Button onClick={() => setDialog({})}>+ Übung</Button> : undefined}
      />
      {units.isLoading && <Spinner />}
      <ErrorText>{units.error?.message || del.error?.message}</ErrorText>
      {units.data?.length === 0 && (
        <EmptyState>Noch keine Übungen.{isAdmin && ' Lege mit „+ Übung“ die erste an.'}</EmptyState>
      )}
      <ul className="space-y-3">
        {(units.data ?? []).map((u) => (
          <li key={u.id}>
            <UnitCard
              unit={u}
              canEdit={isAdmin}
              deleting={del.isPending}
              onEdit={() => setDialog({ unit: u })}
              onDelete={() => {
                if (window.confirm(`„${u.title}“ wirklich löschen?`)) del.mutate(u)
              }}
            />
          </li>
        ))}
      </ul>
      {dialog && (
        <UnitDialog category={category.key} unit={dialog.unit} onClose={() => setDialog(null)} />
      )}
    </Page>
  )
}

/** Abschnitte einer Übung in fester Reihenfolge (leere werden nicht gezeigt). */
const SECTIONS: [keyof UnitFields, string][] = [
  ['principles', 'Mögliche Prinzipien/Schwerpunkte'],
  ['players', 'Mögliche Anzahl Spieler'],
  ['material', 'Material'],
  ['procedure', 'Ablauf'],
  ['coaching', 'Coaching'],
]

function UnitCard({
  unit,
  canEdit,
  deleting,
  onEdit,
  onDelete,
}: {
  unit: TrainingUnit
  canEdit: boolean
  deleting: boolean
  onEdit: () => void
  onDelete: () => void
}) {
  const kind = fileKind(unit.file_type)
  return (
    <Card>
      <div className="flex items-start gap-1">
        <div className="min-w-0 flex-1">
          <h2 className="text-lg font-semibold">{unit.title}</h2>
          <p className="text-xs text-slate-500">{formatDate(unit.created_at)}</p>
        </div>
        {canEdit && (
          <>
            <Button variant="ghost" onClick={onEdit} aria-label="Bearbeiten">
              ✎
            </Button>
            <Button variant="ghost" disabled={deleting} onClick={onDelete} aria-label="Löschen">
              🗑
            </Button>
          </>
        )}
      </div>
      <dl className="mt-2 space-y-2">
        {SECTIONS.map(([key, label]) =>
          unit[key] ? (
            <div key={key}>
              <dt className="text-xs font-semibold tracking-wide text-slate-500 uppercase">
                {label}
              </dt>
              <dd className="text-sm whitespace-pre-line text-slate-800">{unit[key]}</dd>
            </div>
          ) : null,
        )}
      </dl>
      {unit.url && kind === 'image' && (
        <img
          src={unit.url}
          alt={unit.title}
          loading="lazy"
          className="mt-3 max-h-[60vh] w-full rounded-lg bg-slate-50 object-contain"
        />
      )}
      {unit.url && kind === 'pdf' && (
        <div className="mt-3">
          <PdfViewer url={unit.url} title={unit.title} />
        </div>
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

function UnitDialog({
  category,
  unit,
  onClose,
}: {
  category: TrainingCategoryKey
  unit?: TrainingUnit
  onClose: () => void
}) {
  const save = useSaveUnit()
  const [fields, setFields] = useState<UnitFields>({
    title: unit?.title ?? '',
    principles: unit?.principles ?? '',
    players: unit?.players ?? '',
    material: unit?.material ?? '',
    procedure: unit?.procedure ?? '',
    coaching: unit?.coaching ?? '',
  })
  const [file, setFile] = useState<File | null>(null)
  const set = (key: keyof UnitFields) => (e: { target: { value: string } }) =>
    setFields({ ...fields, [key]: e.target.value })
  const clean = (v: string | null) => v?.trim() || null

  return (
    <Modal title={unit ? 'Trainingsübung bearbeiten' : 'Neue Trainingsübung'} onClose={onClose}>
      <form
        className="space-y-3"
        onSubmit={(e) => {
          e.preventDefault()
          save.mutate(
            {
              existing: unit,
              category,
              file,
              fields: {
                title: fields.title.trim(),
                principles: clean(fields.principles),
                players: clean(fields.players),
                material: clean(fields.material),
                procedure: clean(fields.procedure),
                coaching: clean(fields.coaching),
              },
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
            value={fields.title}
            onChange={set('title')}
          />
        </Field>
        <Field label="Mögliche Prinzipien/Schwerpunkte">
          <textarea
            className={inputClass}
            rows={2}
            maxLength={1000}
            value={fields.principles ?? ''}
            onChange={set('principles')}
          />
        </Field>
        <Field label="Mögliche Anzahl Spieler">
          <input
            className={inputClass}
            maxLength={100}
            placeholder="z. B. 8–12"
            value={fields.players ?? ''}
            onChange={set('players')}
          />
        </Field>
        <Field label="Material">
          <textarea
            className={inputClass}
            rows={2}
            maxLength={1000}
            value={fields.material ?? ''}
            onChange={set('material')}
          />
        </Field>
        <Field label="Ablauf">
          <textarea
            className={inputClass}
            rows={5}
            maxLength={2000}
            value={fields.procedure ?? ''}
            onChange={set('procedure')}
          />
        </Field>
        <Field label="Coaching">
          <textarea
            className={inputClass}
            rows={4}
            maxLength={2000}
            value={fields.coaching ?? ''}
            onChange={set('coaching')}
          />
        </Field>
        <Field
          label={`${unit?.file_path ? 'Datei ersetzen' : 'Grafik/Datei'} (optional: PDF, Bild, GIF oder Video, max. 50 MB)`}
        >
          <input
            type="file"
            accept={UNIT_FILE_ACCEPT}
            onChange={(e) => setFile(e.target.files?.[0] ?? null)}
          />
        </Field>
        <ErrorText>{save.error?.message}</ErrorText>
        <div className="flex gap-2">
          <Button type="submit" disabled={save.isPending || !fields.title.trim()}>
            {save.isPending ? 'Wird gespeichert …' : 'Speichern'}
          </Button>
          <Button type="button" variant="secondary" onClick={onClose}>
            Abbrechen
          </Button>
        </div>
      </form>
    </Modal>
  )
}
