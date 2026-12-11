import { ModeSwitcher } from '@/components/ModeSwitcher'
import { PhotoModeEditor } from '@/photo-mode/PhotoModeEditor'
import { SceneModeRoot } from '@/scene-mode/SceneModeRoot'
import { useUIStore } from '@/ui-store/useUIStore'

export default function App() {
  const mode = useUIStore((s) => s.mode)

  return (
    <div className="flex h-screen w-screen flex-col overflow-hidden bg-neutral-950">
      <header className="flex h-14 shrink-0 items-center justify-between border-b border-neutral-800 px-6">
        <div className="flex items-center gap-3">
          <span className="font-semibold text-white">stage_ai_v2</span>
          <span className="text-xs text-neutral-500">舞美效果图 AI</span>
        </div>
        <ModeSwitcher />
        <div className="w-[200px]" aria-hidden />
      </header>

      <main className="min-h-0 flex-1 overflow-hidden">
        {mode === 'photo' ? <PhotoModeEditor /> : <SceneModeRoot />}
      </main>
    </div>
  )
}
