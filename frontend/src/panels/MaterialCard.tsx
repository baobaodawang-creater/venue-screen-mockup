type MaterialCardProps = {
  name: string
  spec: string
  onAdd: () => void
}

export function MaterialCard({ name, spec, onAdd }: MaterialCardProps) {
  return (
    <div
      role="button"
      tabIndex={0}
      className="cursor-pointer rounded-md border border-neutral-700 bg-neutral-800/80 p-3 shadow-md shadow-black/30 transition-all duration-150 hover:scale-[1.02] hover:border-blue-400/80 hover:bg-neutral-700/90 hover:shadow-lg active:scale-100"
      onClick={onAdd}
      onKeyDown={(e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault()
          onAdd()
        }
      }}
    >
      <div className="text-sm font-semibold text-white">{name}</div>
      <div className="mt-1 text-xs text-neutral-400">{spec}</div>
      <button
        type="button"
        className="mt-2 w-full rounded bg-blue-600 py-1 text-xs text-white hover:bg-blue-500"
        onClick={(e) => {
          e.stopPropagation()
          onAdd()
        }}
      >
        + 添加
      </button>
    </div>
  )
}
