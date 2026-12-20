import { Link } from 'react-router'
import { Button } from '../../components/ui/Button'
import { EmptyState } from '../../components/ui/EmptyState'
import { ErrorText } from '../../components/ui/form'
import { Page } from '../../components/ui/Page'
import { PageHeader } from '../../components/ui/PageHeader'
import { Spinner } from '../../components/ui/Spinner'
import { formatDate } from '../../lib/zonedTime'
import { useAuth } from '../auth/useAuth'
import { PHILOSOPHY_FILE, useDeleteDocument, useDocument, useUploadDocument } from './api'

/** Trainingsphilosophie des Vereins als PDF: alle lesen, Admins laden hoch, ersetzen, löschen. */
export function PhilosophyPage() {
  const { isAdmin } = useAuth()
  const doc = useDocument(PHILOSOPHY_FILE)
  const upload = useUploadDocument(PHILOSOPHY_FILE)
  const del = useDeleteDocument(PHILOSOPHY_FILE)

  return (
    <Page>
      <Link to="/training" className="mb-2 inline-block text-sm text-primary underline">
        ← Training
      </Link>
      <PageHeader title="Trainingsphilosophie" />
      {doc.isLoading && <Spinner />}
      <ErrorText>{doc.error?.message}</ErrorText>
      {doc.data === null && (
        <EmptyState>
          Noch keine Trainingsphilosophie hinterlegt.
          {isAdmin && ' Lade unten ein PDF hoch.'}
        </EmptyState>
      )}
      {doc.data && (
        <>
          <div className="mb-3 flex flex-wrap items-center gap-3">
            <a
              href={doc.data.url}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex min-h-11 items-center rounded-lg bg-primary px-4 font-semibold text-white hover:bg-primary/90"
            >
              PDF öffnen
            </a>
            {doc.data.updatedAt && (
              <span className="text-sm text-slate-600">
                Stand: {formatDate(doc.data.updatedAt)}
              </span>
            )}
          </div>
          {/* Vorschau nur am größeren Bildschirm; Handys öffnen PDFs besser direkt */}
          <iframe
            title="Trainingsphilosophie"
            src={doc.data.url}
            className="hidden h-[75vh] w-full rounded-lg bg-white ring-1 ring-slate-200 md:block"
          />
        </>
      )}
      {isAdmin && (
        <section
          className="mt-6 rounded-lg bg-white p-4 ring-1 ring-slate-200"
          aria-label="Verwalten"
        >
          <h2 className="mb-2 font-semibold">PDF {doc.data ? 'ersetzen' : 'hochladen'} (Admin)</h2>
          <input
            type="file"
            accept="application/pdf"
            aria-label="PDF-Datei wählen"
            disabled={upload.isPending}
            onChange={(e) => {
              const file = e.target.files?.[0]
              if (file) upload.mutate(file)
              e.target.value = ''
            }}
          />
          {upload.isPending && <p className="mt-2 text-sm">Wird hochgeladen …</p>}
          {upload.isSuccess && !upload.isPending && (
            <p className="mt-2 text-sm text-green-700">Hochgeladen.</p>
          )}
          <ErrorText>{upload.error?.message || del.error?.message}</ErrorText>
          {doc.data && (
            <Button
              variant="danger"
              className="mt-3"
              disabled={del.isPending}
              onClick={() => {
                if (window.confirm('Trainingsphilosophie (PDF) wirklich löschen?')) del.mutate()
              }}
            >
              PDF löschen
            </Button>
          )}
        </section>
      )}
    </Page>
  )
}
