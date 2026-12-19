export function Spinner({ label = 'Wird geladen …' }: { label?: string }) {
  return (
    <div role="status" className="flex items-center justify-center gap-2 p-6 text-slate-500">
      <span className="size-5 animate-spin rounded-full border-2 border-slate-300 border-t-primary" />
      <span>{label}</span>
    </div>
  )
}
