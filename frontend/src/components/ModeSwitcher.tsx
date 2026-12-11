import { useUIStore } from '@/ui-store/useUIStore'

function tabCls(active: boolean) {
  return [
    'rounded-full px-4 py-1.5 text-sm font-medium transition-all duration-200',
    active ? 'bg-blue-600 text-white shadow-lg' : 'text-neutral-400 hover:text-white',
  ].join(' ')
}

export function ModeSwitcher() {
  const mode = useUIStore((s) => s.mode)
  const setMode = useUIStore((s) => s.setMode)

  return (
    <div className="flex items-center gap-1 rounded-full border border-neutral-800 bg-neutral-900 p-1 shadow-xl">
      <button type="button" className={tabCls(mode === 'photo')} onClick={() => setMode('photo')}>
        📸 现场合成
      </button>
      <button type="button" className={tabCls(mode === 'scene')} onClick={() => setMode('scene')}>
        🏗️ 3D 搭建 <span className="text-xs opacity-60">Beta</span>
      </button>
    </div>
  )
}
