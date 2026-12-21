import { useState } from 'react'
import { Button } from '../../components/ui/Button'
import { Card } from '../../components/ui/Card'
import { ErrorText, Field, inputClass } from '../../components/ui/form'
import { formatDate } from '../../lib/zonedTime'
import {
  useAddLicense,
  useAddStation,
  useDeleteRow,
  useHistory,
  useLicenses,
  useSaveTrainerDetails,
  useTrainerDetails,
  type TrainerDetails,
} from './api'

const orNull = (s: string) => (s.trim() ? s.trim() : null)

/** Kontakt- und Stammdaten (nur Person selbst und Admins). */
export function DetailsCard({ profileId }: { profileId: string }) {
  const details = useTrainerDetails(profileId)
  const save = useSaveTrainerDetails()
  if (details.isLoading) return null
  return (
    <DetailsForm
      key={details.data?.updated_at ?? 'neu'}
      profileId={profileId}
      d={details.data ?? null}
      save={save}
    />
  )
}

function DetailsForm({
  profileId,
  d,
  save,
}: {
  profileId: string
  d: TrainerDetails | null
  save: ReturnType<typeof useSaveTrainerDetails>
}) {
  const [phone, setPhone] = useState(d?.phone ?? '')
  const [email, setEmail] = useState(d?.email ?? '')
  const [birth, setBirth] = useState(d?.birth_date ?? '')
  const [address, setAddress] = useState(d?.address ?? '')
  const [notes, setNotes] = useState(d?.notes ?? '')
  return (
    <Card className="mb-4">
      <h2 className="mb-3 font-semibold">Kontaktdaten</h2>
      <form
        className="space-y-3"
        onSubmit={(e) => {
          e.preventDefault()
          save.mutate({
            profile_id: profileId,
            phone: orNull(phone),
            email: orNull(email),
            birth_date: birth || null,
            address: orNull(address),
            notes: orNull(notes),
          })
        }}
      >
        <div className="grid gap-3 md:grid-cols-3">
          <Field label="Telefon">
            <input
              type="tel"
              className={inputClass}
              maxLength={40}
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
            />
          </Field>
          <Field label="E-Mail (Kontakt)">
            <input
              type="email"
              className={inputClass}
              maxLength={254}
              value={email}
              onChange={(e) => setEmail(e.target.value)}
            />
          </Field>
          <Field label="Geburtsdatum">
            <input
              type="date"
              className={inputClass}
              value={birth}
              onChange={(e) => setBirth(e.target.value)}
            />
          </Field>
        </div>
        <Field label="Adresse">
          <input
            className={inputClass}
            maxLength={300}
            value={address}
            onChange={(e) => setAddress(e.target.value)}
          />
        </Field>
        <Field label="Notizen">
          <textarea
            className={inputClass}
            rows={3}
            maxLength={2000}
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
          />
        </Field>
        <ErrorText>{save.error?.message}</ErrorText>
        {save.isSuccess && !save.isPending && (
          <p role="status" className="text-sm text-green-700">
            Gespeichert.
          </p>
        )}
        <Button type="submit" variant="secondary" disabled={save.isPending}>
          Kontaktdaten speichern
        </Button>
      </form>
    </Card>
  )
}

export function LicensesCard({ profileId }: { profileId: string }) {
  const list = useLicenses(profileId)
  const add = useAddLicense()
  const del = useDeleteRow('trainer_licenses')
  const [name, setName] = useState('')
  const [number, setNumber] = useState('')
  const [issued, setIssued] = useState('')
  const [valid, setValid] = useState('')
  const [note, setNote] = useState('')
  return (
    <Card className="mb-4">
      <h2 className="mb-3 font-semibold">Lizenzen</h2>
      {list.data?.length === 0 && (
        <p className="mb-3 text-sm text-slate-600">Noch keine Lizenz eingetragen.</p>
      )}
      <ul className="mb-3 flex flex-col gap-2">
        {list.data?.map((l) => (
          <li key={l.id} className="flex items-start gap-2 rounded-lg bg-slate-50 p-3">
            <div className="min-w-0 flex-1 text-sm">
              <p className="font-semibold">
                {l.name}
                {l.number && <span className="font-normal text-slate-600"> · Nr. {l.number}</span>}
              </p>
              <p className="text-slate-600">
                {l.issued_on && `seit ${formatDate(l.issued_on)}`}
                {l.issued_on && l.valid_until && ' · '}
                {l.valid_until && `gültig bis ${formatDate(l.valid_until)}`}
              </p>
              {l.note && <p className="text-slate-600">{l.note}</p>}
            </div>
            <Button
              variant="ghost"
              aria-label={`Lizenz ${l.name} löschen`}
              disabled={del.isPending}
              onClick={() => window.confirm(`Lizenz „${l.name}“ löschen?`) && del.mutate(l)}
            >
              🗑
            </Button>
          </li>
        ))}
      </ul>
      <form
        className="space-y-3 rounded-lg ring-1 ring-slate-200 p-3"
        aria-label="Lizenz hinzufügen"
        onSubmit={(e) => {
          e.preventDefault()
          if (!name.trim()) return
          add.mutate(
            {
              profile_id: profileId,
              name: name.trim(),
              number: orNull(number),
              issued_on: issued || null,
              valid_until: valid || null,
              note: orNull(note),
            },
            {
              onSuccess: () => {
                setName('')
                setNumber('')
                setIssued('')
                setValid('')
                setNote('')
              },
            },
          )
        }}
      >
        <div className="grid gap-3 md:grid-cols-2">
          <Field label="Lizenz (z. B. UEFA C)">
            <input
              className={inputClass}
              maxLength={120}
              value={name}
              onChange={(e) => setName(e.target.value)}
            />
          </Field>
          <Field label="Nummer">
            <input
              className={inputClass}
              maxLength={60}
              value={number}
              onChange={(e) => setNumber(e.target.value)}
            />
          </Field>
          <Field label="Erworben am">
            <input
              type="date"
              className={inputClass}
              value={issued}
              onChange={(e) => setIssued(e.target.value)}
            />
          </Field>
          <Field label="Gültig bis">
            <input
              type="date"
              className={inputClass}
              value={valid}
              onChange={(e) => setValid(e.target.value)}
            />
          </Field>
        </div>
        <Field label="Notiz">
          <input
            className={inputClass}
            maxLength={500}
            value={note}
            onChange={(e) => setNote(e.target.value)}
          />
        </Field>
        <ErrorText>{add.error?.message || del.error?.message}</ErrorText>
        <Button type="submit" variant="secondary" disabled={add.isPending || !name.trim()}>
          Lizenz hinzufügen
        </Button>
      </form>
    </Card>
  )
}

export function HistoryCard({ profileId }: { profileId: string }) {
  const list = useHistory(profileId)
  const add = useAddStation()
  const del = useDeleteRow('trainer_history')
  const [period, setPeriod] = useState('')
  const [club, setClub] = useState('')
  const [team, setTeam] = useState('')
  const [fn, setFn] = useState('')
  const [note, setNote] = useState('')
  return (
    <Card className="mb-4">
      <h2 className="mb-3 font-semibold">Trainerhistorie</h2>
      {list.data?.length === 0 && (
        <p className="mb-3 text-sm text-slate-600">Noch keine Station eingetragen.</p>
      )}
      <ul className="mb-3 flex flex-col gap-2">
        {list.data?.map((h) => (
          <li key={h.id} className="flex items-start gap-2 rounded-lg bg-slate-50 p-3">
            <div className="min-w-0 flex-1 text-sm">
              <p className="font-semibold">
                {h.period}
                {h.club && ` · ${h.club}`}
              </p>
              <p className="text-slate-600">{[h.team, h.function].filter(Boolean).join(' · ')}</p>
              {h.note && <p className="text-slate-600">{h.note}</p>}
            </div>
            <Button
              variant="ghost"
              aria-label={`Station ${h.period} löschen`}
              disabled={del.isPending}
              onClick={() => window.confirm(`Station „${h.period}“ löschen?`) && del.mutate(h)}
            >
              🗑
            </Button>
          </li>
        ))}
      </ul>
      <form
        className="space-y-3 rounded-lg ring-1 ring-slate-200 p-3"
        aria-label="Station hinzufügen"
        onSubmit={(e) => {
          e.preventDefault()
          if (!period.trim()) return
          add.mutate(
            {
              profile_id: profileId,
              period: period.trim(),
              club: orNull(club),
              team: orNull(team),
              function: orNull(fn),
              note: orNull(note),
            },
            {
              onSuccess: () => {
                setPeriod('')
                setClub('')
                setTeam('')
                setFn('')
                setNote('')
              },
            },
          )
        }}
      >
        <div className="grid gap-3 md:grid-cols-2">
          <Field label="Zeitraum (z. B. 2023/24)">
            <input
              className={inputClass}
              maxLength={40}
              value={period}
              onChange={(e) => setPeriod(e.target.value)}
            />
          </Field>
          <Field label="Verein">
            <input
              className={inputClass}
              maxLength={120}
              value={club}
              onChange={(e) => setClub(e.target.value)}
            />
          </Field>
          <Field label="Mannschaft">
            <input
              className={inputClass}
              maxLength={120}
              value={team}
              onChange={(e) => setTeam(e.target.value)}
            />
          </Field>
          <Field label="Funktion (z. B. Cheftrainer)">
            <input
              className={inputClass}
              maxLength={120}
              value={fn}
              onChange={(e) => setFn(e.target.value)}
            />
          </Field>
        </div>
        <Field label="Notiz">
          <input
            className={inputClass}
            maxLength={500}
            value={note}
            onChange={(e) => setNote(e.target.value)}
          />
        </Field>
        <ErrorText>{add.error?.message || del.error?.message}</ErrorText>
        <Button type="submit" variant="secondary" disabled={add.isPending || !period.trim()}>
          Station hinzufügen
        </Button>
      </form>
    </Card>
  )
}
