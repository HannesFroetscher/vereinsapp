import { useState, type FormEvent } from 'react'
import { Button } from '../../components/ui/Button'
import { Card } from '../../components/ui/Card'
import { ErrorText, Field, inputClass } from '../../components/ui/form'
import { Page } from '../../components/ui/Page'
import { PageHeader } from '../../components/ui/PageHeader'
import { Spinner } from '../../components/ui/Spinner'
import { BackToAdmin } from './AdminPage'
import { useSaveSeason, useSeasons, useSetCurrentSeason } from './api'

export function SeasonsAdmin() {
  const seasons = useSeasons()
  const save = useSaveSeason()
  const setCurrent = useSetCurrentSeason()
  const [name, setName] = useState('')
  const [startsOn, setStartsOn] = useState('')
  const [endsOn, setEndsOn] = useState('')

  async function onSubmit(e: FormEvent) {
    e.preventDefault()
    const ok = await save
      .mutateAsync({ name: name.trim(), starts_on: startsOn, ends_on: endsOn })
      .then(() => true)
      .catch(() => false)
    if (!ok) return
    setName('')
    setStartsOn('')
    setEndsOn('')
  }

  return (
    <Page>
      <BackToAdmin />
      <PageHeader title="Saisonen" />
      {seasons.isLoading && <Spinner />}
      <ul className="mb-6 space-y-2">
        {seasons.data?.map((s) => (
          <li key={s.id}>
            <Card className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <p className="font-semibold">
                  {s.name} {s.is_current && <span className="text-sm text-primary">(aktuell)</span>}
                </p>
                <p className="text-sm text-slate-600">
                  {new Date(s.starts_on).toLocaleDateString('de-DE')} –{' '}
                  {new Date(s.ends_on).toLocaleDateString('de-DE')}
                </p>
              </div>
              {!s.is_current && (
                <Button
                  variant="secondary"
                  disabled={setCurrent.isPending}
                  onClick={() => setCurrent.mutate(s.id)}
                >
                  Als aktuell festlegen
                </Button>
              )}
            </Card>
          </li>
        ))}
      </ul>
      <Card>
        <h2 className="mb-3 font-semibold">Neue Saison</h2>
        <form onSubmit={onSubmit} className="grid gap-3 md:grid-cols-3">
          <Field label="Name (z. B. 2027/28)">
            <input
              className={inputClass}
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
            />
          </Field>
          <Field label="Beginn">
            <input
              type="date"
              className={inputClass}
              required
              value={startsOn}
              onChange={(e) => setStartsOn(e.target.value)}
            />
          </Field>
          <Field label="Ende">
            <input
              type="date"
              className={inputClass}
              required
              value={endsOn}
              onChange={(e) => setEndsOn(e.target.value)}
            />
          </Field>
          <div className="md:col-span-3">
            <ErrorText>{save.error?.message}</ErrorText>
            <Button type="submit" disabled={save.isPending}>
              Saison anlegen
            </Button>
          </div>
        </form>
      </Card>
    </Page>
  )
}
