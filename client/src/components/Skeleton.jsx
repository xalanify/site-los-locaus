/* ============================================================
   SKELETONS — blocos animados que imitam o conteúdo enquanto
   os dados chegam. Substituem os "a carregar…" espalhados.
   ============================================================ */

export function Skeleton({ className = '', style }) {
  return <span className={`skel ${className}`} style={style} aria-hidden="true" />
}

export function SkeletonLinhas({ n = 5, className = '' }) {
  return (
    <div className={`space-y-2 ${className}`} aria-hidden="true">
      {Array.from({ length: n }).map((_, i) => (
        <div
          key={i}
          className="flex items-center gap-3 rounded-xl border border-white/[0.04] bg-white/[0.012] px-3 py-3"
        >
          <Skeleton className="h-10 w-10 shrink-0 rounded-xl" />
          <div className="min-w-0 flex-1 space-y-2">
            <Skeleton className="h-3 w-[46%]" />
            <Skeleton className="h-2.5 w-[28%]" />
          </div>
          <Skeleton className="h-3 w-12 shrink-0" />
        </div>
      ))}
    </div>
  )
}

export function SkeletonPagina({ linhas = 6 }) {
  return (
    <div className="mx-auto w-full max-w-[1100px] px-4 py-8" aria-busy="true" aria-label="A carregar">
      <Skeleton className="h-7 w-52" />
      <Skeleton className="mt-3 h-3.5 w-80 max-w-full" />
      <div className="mt-6 flex gap-2">
        <Skeleton className="h-9 w-24 rounded-full" />
        <Skeleton className="h-9 w-24 rounded-full" />
        <Skeleton className="h-9 w-24 rounded-full" />
      </div>
      <div className="mt-6 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {Array.from({ length: linhas }).map((_, i) => (
          <div
            key={i}
            className="rounded-2xl border border-white/[0.05] bg-white/[0.012] p-4"
          >
            <Skeleton className="h-32 w-full rounded-xl" />
            <Skeleton className="mt-3 h-3.5 w-2/3" />
            <Skeleton className="mt-2 h-2.5 w-1/3" />
          </div>
        ))}
      </div>
    </div>
  )
}
