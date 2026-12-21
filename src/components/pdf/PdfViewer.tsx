import { useEffect, useRef, useState } from 'react'

/**
 * Zeigt ein PDF direkt in der Seite (alle Seiten untereinander, auf Bildschirmbreite), auch am
 * Handy, wo eingebettete PDFs sonst nicht angezeigt werden. pdf.js wird erst bei Bedarf geladen.
 */
export function PdfViewer({ url, title }: { url: string; title: string }) {
  const box = useRef<HTMLDivElement>(null)
  const [width, setWidth] = useState(0)
  const [status, setStatus] = useState<'loading' | 'ready' | 'error'>('loading')

  // Breite beobachten (Drehen des Handys, Fenstergröße), gerundet gegen ständiges Neuzeichnen
  useEffect(() => {
    const el = box.current
    if (!el) return
    const update = () => setWidth(Math.round(el.clientWidth / 50) * 50 || el.clientWidth)
    update()
    const ro = new ResizeObserver(update)
    ro.observe(el)
    return () => ro.disconnect()
  }, [])

  useEffect(() => {
    const el = box.current
    if (!el || !width) return
    let cancelled = false
    let destroy: (() => void) | undefined
    void (async () => {
      try {
        setStatus('loading')
        const pdfjs = await import('pdfjs-dist')
        const worker = await import('pdfjs-dist/build/pdf.worker.min.mjs?url')
        pdfjs.GlobalWorkerOptions.workerSrc = worker.default
        const task = pdfjs.getDocument({ url })
        destroy = () => void task.destroy()
        const doc = await task.promise
        if (cancelled) return
        const pages = document.createElement('div')
        pages.className = 'space-y-3'
        const ratio = Math.min(window.devicePixelRatio || 1, 2)
        for (let n = 1; n <= doc.numPages; n++) {
          const page = await doc.getPage(n)
          if (cancelled) return
          const base = page.getViewport({ scale: 1 })
          const viewport = page.getViewport({ scale: (width / base.width) * ratio })
          const canvas = document.createElement('canvas')
          canvas.width = Math.floor(viewport.width)
          canvas.height = Math.floor(viewport.height)
          canvas.style.width = '100%'
          canvas.className = 'rounded-lg bg-white shadow-sm ring-1 ring-slate-200'
          canvas.setAttribute('aria-label', `${title}, Seite ${n} von ${doc.numPages}`)
          canvas.setAttribute('role', 'img')
          await page.render({ canvas, viewport }).promise
          if (n === 1) {
            el.replaceChildren(pages)
            setStatus('ready')
          }
          pages.appendChild(canvas)
        }
      } catch {
        if (!cancelled) setStatus('error')
      }
    })()
    return () => {
      cancelled = true
      destroy?.()
    }
  }, [url, width, title])

  return (
    <div>
      {status === 'loading' && <p className="text-sm text-slate-600">PDF wird geladen …</p>}
      {status === 'error' && (
        <p className="text-sm text-red-700">
          Das PDF konnte nicht angezeigt werden. Bitte über „PDF öffnen“ ansehen.
        </p>
      )}
      <div ref={box} className="w-full" />
    </div>
  )
}
