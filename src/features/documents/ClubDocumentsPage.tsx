import { useState } from 'react'
import { Link } from 'react-router'
import { PdfViewer } from '../../components/pdf/PdfViewer'
import { Button } from '../../components/ui/Button'
import { EmptyState } from '../../components/ui/EmptyState'
import { ErrorText, Field, inputClass } from '../../components/ui/form'
import { Page } from '../../components/ui/Page'
import { PageHeader } from '../../components/ui/PageHeader'
import { Spinner } from '../../components/ui/Spinner'
import { formatDate } from '../../lib/zonedTime'
import { useAuth } from '../auth/useAuth'
import {
  CLUB_DOC_ACCEPT,
  useAddClubDocument,
  useClubDocuments,
  useDeleteClubDocument,
  type ClubDocument,
} from './clubDocs'

/** „Wichtige Dokumente“ unter „Mehr“: alle lesen, Admins laden hoch und löschen. */
export function ClubDocumentsPage() {
  const { isAdmin } = useAuth()
  const docs = useClubDocuments()
  const del = useDeleteClubDocument()
  const [open, setOpen] = useState<string | null>(null)

  const item = (d: ClubDocument) => (
    <li key={d.id} className="rounded-lg bg-white p-3 ring-1 ring-slate-200">
      <div className="flex flex-wrap items-center gap-2">
        <div className="min-w-0 flex-1">
          <p className="font-semibold">{d.title}</p>
          <p className="text-xs text-slate-500">Stand: {formatDate(d.created_at)}</p>
        </div>
        {d.url && d.file_type === 'application/pdf' && (
          <Button variant="ghost" onClick={() => setOpen(open === d.id ? null : d.id)}>
            {open === d.id ? 'Schließen' : 'Anzeigen'}
          </Button>
        )}
        {d.url && (
          <a
            href={d.url}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex min-h-11 items-center rounded-lg px-3 text-sm font-semibold text-primary ring-1 ring-slate-200 hover:bg-primary/10"
          >
            Öffnen
          </a>
        )}
        {isAdmin && (
          <Button
            variant="ghost"
            aria-label={`${d.title} löschen`}
            disabled={del.isPending}
            onClick={() => {
              if (window.confirm(`„${d.title}“ wirklich löschen?`)) del.mutate(d)
            }}
          >
            🗑
          </Button>
        )}
      </div>
      {open === d.id && d.url && (
        <div className="mt-3">
          <PdfViewer url={d.url} title={d.title} />
        </div>
      )}
      {d.url && d.file_type?.startsWith('image/') && (
        <img src={d.url} alt={d.title} className="mt-3 max-h-96 rounded" />
      )}
    </li>
  )

  return (
    <Page>
      <Link to="/mehr" className="mb-2 inline-block text-sm text-primary underline">
        ← Mehr
      </Link>
      <PageHeader title="Wichtige Dokumente" />
      {docs.isLoading && <Spinner />}
      <ErrorText>{docs.error?.message || del.error?.message}</ErrorText>
      {docs.data?.length === 0 && (
        <EmptyState>
          Noch keine Dokumente hinterlegt.{isAdmin && ' Lade unten das erste hoch.'}
        </EmptyState>
      )}
      {!!docs.data?.length && <ul className="flex flex-col gap-2">{docs.data.map(item)}</ul>}
      {isAdmin && <UploadForm />}
    </Page>
  )
}

function UploadForm() {
  const add = useAddClubDocument()
  const [title, setTitle] = useState('')
  const [file, setFile] = useState<File | null>(null)
  const [inputKey, setInputKey] = useState(0)
  return (
    <form
      className="mt-6 rounded-lg bg-white p-4 ring-1 ring-slate-200"
      aria-label="Dokument hochladen"
      onSubmit={(e) => {
        e.preventDefault()
        if (!file || !title.trim()) return
        add.mutate(
          { title: title.trim(), file },
          {
            onSuccess: () => {
              setTitle('')
              setFile(null)
              setInputKey((k) => k + 1)
            },
          },
        )
      }}
    >
      <h2 className="mb-2 font-semibold">Dokument hochladen (Admin)</h2>
      <Field label="Titel">
        <input
          className={inputClass}
          value={title}
          maxLength={120}
          onChange={(e) => setTitle(e.target.value)}
        />
      </Field>
      <input
        key={inputKey}
        type="file"
        accept={CLUB_DOC_ACCEPT}
        aria-label="Datei wählen"
        className="mt-3"
        onChange={(e) => {
          const f = e.target.files?.[0] ?? null
          setFile(f)
          if (f && !title.trim()) setTitle(f.name.replace(/\.[^.]+$/, ''))
        }}
      />
      <p className="mt-1 text-xs text-slate-500">
        PDF, Bilder, Word (.docx) oder Excel (.xlsx), höchstens 50 MB.
      </p>
      <ErrorText>{add.error?.message}</ErrorText>
      <Button type="submit" className="mt-3" disabled={add.isPending || !file || !title.trim()}>
        {add.isPending ? 'Wird hochgeladen …' : 'Hochladen'}
      </Button>
    </form>
  )
}
