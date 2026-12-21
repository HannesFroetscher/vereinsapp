import { useEffect, useState } from 'react'
import { Button } from '../../components/ui/Button'

/** Einfache Rundenuhr: zählt die Minuten pro Runde herunter. */
export function RoundTimer({ minutes }: { minutes: number }) {
  const total = Math.round(minutes * 60)
  const [left, setLeft] = useState(total)
  const [running, setRunning] = useState(false)

  useEffect(() => {
    if (!running) return
    const id = setInterval(() => {
      setLeft((l) => {
        if (l <= 1) {
          setRunning(false)
          navigator.vibrate?.(500)
          return 0
        }
        return l - 1
      })
    }, 1000)
    return () => clearInterval(id)
  }, [running])

  const mm = String(Math.floor(left / 60)).padStart(2, '0')
  const ss = String(left % 60).padStart(2, '0')
  return (
    <div className="mb-4 flex flex-wrap items-center gap-3 rounded-lg bg-white p-3 ring-1 ring-slate-200 print:hidden">
      <span className="text-sm font-semibold text-slate-600">Rundenuhr</span>
      <span
        className={`font-mono text-2xl font-bold tabular-nums ${left === 0 ? 'text-red-700' : ''}`}
        aria-live="polite"
      >
        {mm}:{ss}
      </span>
      <Button variant="secondary" onClick={() => setRunning(!running)} disabled={left === 0}>
        {running ? 'Pause' : 'Start'}
      </Button>
      <Button
        variant="ghost"
        onClick={() => {
          setRunning(false)
          setLeft(total)
        }}
      >
        Neue Runde
      </Button>
    </div>
  )
}
