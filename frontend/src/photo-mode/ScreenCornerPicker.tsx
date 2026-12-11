import { useEffect, useMemo, useRef, useState } from 'react'

export interface Corners {
  tl: { x: number; y: number }
  tr: { x: number; y: number }
  br: { x: number; y: number }
  bl: { x: number; y: number }
}

interface Props {
  imageBase64: string
  /** MIME for data URL (e.g. image/png) — scene upload may be PNG */
  imageMime?: string
  initialCorners?: Corners
  onChange?: (c: Corners) => void
}

/** 20%–80% centered quad (normalized) */
const DEFAULT_CORNERS: Corners = {
  tl: { x: 0.2, y: 0.2 },
  tr: { x: 0.8, y: 0.2 },
  br: { x: 0.8, y: 0.8 },
  bl: { x: 0.2, y: 0.8 },
}

const LABEL_INDEX: Record<keyof Corners, number> = {
  tl: 1,
  tr: 2,
  br: 3,
  bl: 4,
}

type Key = keyof Corners

/**
 * Returns true if the 4 points in TL/TR/BR/BL order form a non-self-intersecting
 * convex-ish quad — i.e. the cross product sign is consistent around the ring.
 * Used to reject drags that would fold the polygon into a bowtie.
 */
function isValidQuad(c: Corners): boolean {
  const pts = [c.tl, c.tr, c.br, c.bl]
  let sign = 0
  for (let i = 0; i < 4; i++) {
    const a = pts[i]
    const b = pts[(i + 1) % 4]
    const d = pts[(i + 2) % 4]
    const cross = (b.x - a.x) * (d.y - b.y) - (b.y - a.y) * (d.x - b.x)
    if (cross === 0) continue
    const s = cross > 0 ? 1 : -1
    if (sign === 0) sign = s
    else if (sign !== s) return false
  }
  return true
}

export function ScreenCornerPicker({ imageBase64, imageMime = 'image/jpeg', initialCorners, onChange }: Props) {
  const imgRef = useRef<HTMLImageElement>(null)
  const [corners, setCorners] = useState<Corners>(initialCorners ?? DEFAULT_CORNERS)
  const [dragging, setDragging] = useState<Key | null>(null)

  useEffect(() => {
    onChange?.(initialCorners ?? DEFAULT_CORNERS)
    // eslint-disable-next-line react-hooks/exhaustive-deps -- seed parent once on mount
  }, [])

  const polylinePoints = useMemo(
    () =>
      [corners.tl, corners.tr, corners.br, corners.bl, corners.tl]
        .map((c) => `${c.x * 100}%,${c.y * 100}%`)
        .join(' '),
    [corners],
  )

  const handlePointerMove = (e: React.PointerEvent<SVGSVGElement>) => {
    if (!dragging || !imgRef.current) return
    const rect = imgRef.current.getBoundingClientRect()
    const x = Math.max(0, Math.min(1, (e.clientX - rect.left) / rect.width))
    const y = Math.max(0, Math.min(1, (e.clientY - rect.top) / rect.height))
    const next: Corners = { ...corners, [dragging]: { x, y } }
    // Reject drags that fold the quad into a bowtie; snap back.
    if (!isValidQuad(next)) return
    setCorners(next)
    onChange?.(next)
  }

  const endDrag = () => setDragging(null)

  return (
    <div className="relative inline-block select-none">
      <img
        ref={imgRef}
        src={`data:${imageMime};base64,${imageBase64}`}
        alt="scene"
        className="block max-h-[70vh] max-w-full"
        draggable={false}
      />
      <svg
        className="absolute inset-0 h-full w-full"
        onPointerMove={handlePointerMove}
        onPointerUp={endDrag}
        onPointerLeave={endDrag}
      >
        <polyline
          points={polylinePoints}
          fill="rgba(59, 130, 246, 0.15)"
          stroke="#3b82f6"
          strokeWidth={2}
          strokeDasharray="6 4"
          style={{ pointerEvents: 'none' }}
        />
        {(Object.keys(corners) as Key[]).map((key) => (
          <g key={key}>
            <circle
              cx={`${corners[key].x * 100}%`}
              cy={`${corners[key].y * 100}%`}
              r={12}
              fill="#ef4444"
              stroke="white"
              strokeWidth={2}
              style={{ cursor: 'grab', pointerEvents: 'all' }}
              onPointerDown={(e) => {
                e.preventDefault()
                setDragging(key)
              }}
            />
            <text
              x={`${corners[key].x * 100}%`}
              y={`${corners[key].y * 100}%`}
              dy={-16}
              textAnchor="middle"
              fontSize="12"
              fill="#ffffff"
              fontWeight={700}
              style={{ pointerEvents: 'none', textShadow: '0 0 4px #000, 0 0 8px #000' }}
            >
              {LABEL_INDEX[key]}
            </text>
          </g>
        ))}
      </svg>
    </div>
  )
}
