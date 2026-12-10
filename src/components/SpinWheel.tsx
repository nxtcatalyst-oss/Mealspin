'use client'

import { forwardRef, useImperativeHandle, useRef, useState } from 'react'
import { Utensils } from 'lucide-react'
import type { PlateSlice } from '@/lib/plate'

export interface SpinWheelRef {
  /** Spins and lands on a slice of the given category. Resolves once it has stopped. */
  spin: (durationMs: number, category: string) => Promise<void>
  /** Clears the highlight on the slice it last landed on. */
  reset: () => void
}

interface SpinWheelProps {
  slices: PlateSlice[]
  size?: number
}

// Angles are degrees clockwise from 12 o'clock.
function point(cx: number, cy: number, r: number, deg: number) {
  const rad = ((deg - 90) * Math.PI) / 180
  return { x: cx + r * Math.cos(rad), y: cy + r * Math.sin(rad) }
}

function slicePath(cx: number, cy: number, r: number, startDeg: number, endDeg: number) {
  const s = point(cx, cy, r, startDeg)
  const e = point(cx, cy, r, endDeg)
  const large = endDeg - startDeg > 180 ? 1 : 0
  return `M ${cx} ${cy} L ${s.x} ${s.y} A ${r} ${r} 0 ${large} 1 ${e.x} ${e.y} Z`
}

const EASING = 'cubic-bezier(0.12, 0.8, 0.22, 1)'

const SpinWheel = forwardRef<SpinWheelRef, SpinWheelProps>(({ slices, size = 320 }, ref) => {
  const [rotation, setRotation] = useState(0)
  const [isAnimating, setIsAnimating] = useState(false)
  const [landedIndex, setLandedIndex] = useState<number | null>(null)
  const rotRef = useRef(0)
  const durationRef = useRef(4000)

  const count = Math.max(slices.length, 1)
  const segAngle = 360 / count

  useImperativeHandle(ref, () => ({
    reset: () => setLandedIndex(null),
    spin: (durationMs: number, category: string) =>
      new Promise<void>((resolve) => {
        // Pick one of the slices for this category (each appears more than once).
        const matches = slices.map((s, i) => (s.category === category ? i : -1)).filter((i) => i >= 0)
        const target = matches.length
          ? matches[Math.floor(Math.random() * matches.length)]
          : Math.floor(Math.random() * count)

        // Bring the target slice's center (plus a little jitter) under the pointer at the top.
        const center = target * segAngle + segAngle / 2
        const jitter = (Math.random() - 0.5) * segAngle * 0.5
        const targetMod = (((360 - center + jitter) % 360) + 360) % 360
        const currentMod = ((rotRef.current % 360) + 360) % 360
        const delta = (targetMod - currentMod + 360) % 360
        const fullTurns = 5 + Math.floor(Math.random() * 3)

        rotRef.current += fullTurns * 360 + delta
        durationRef.current = durationMs
        setLandedIndex(null)
        setIsAnimating(true)
        setRotation(rotRef.current)

        setTimeout(() => {
          setIsAnimating(false)
          setLandedIndex(target)
          resolve()
        }, durationMs + 100)
      }),
  }))

  const cx = size / 2
  const cy = size / 2
  const plateR = size / 2 - 2
  const stripeR = plateR - size * 0.035
  const sliceR = plateR - size * 0.07
  const hubR = sliceR * 0.26
  const iconR = sliceR * 0.63
  const iconSize = Math.round(size * 0.095)
  const pointerW = Math.round(size * 0.09)
  const pointerH = Math.round(pointerW * 1.25)

  const categories = Array.from(new Set(slices.map((s) => s.category)))

  return (
    <div
      role="img"
      aria-label={`Dinner plate wheel with ${categories.join(', ')}`}
      style={{ position: 'relative', width: size, height: size + pointerH * 0.4 }}
    >
      {/* Pointer, fixed at the top */}
      <svg
        width={pointerW}
        height={pointerH}
        viewBox="0 0 24 30"
        aria-hidden="true"
        style={{
          position: 'absolute',
          top: 0,
          left: '50%',
          transform: 'translateX(-50%)',
          zIndex: 2,
          filter: 'drop-shadow(0 2px 2px rgba(42,33,28,0.25))',
        }}
      >
        <path d="M12 29 L2.5 9 A10 10 0 1 1 21.5 9 Z" fill="#C8412C" stroke="#FFFDF8" strokeWidth="2" strokeLinejoin="round" />
        <circle cx="12" cy="9.5" r="3.2" fill="#FFFDF8" />
      </svg>

      {/* The plate */}
      <div
        style={{
          position: 'absolute',
          top: pointerH * 0.4,
          left: 0,
          width: size,
          height: size,
          borderRadius: '50%',
          boxShadow: '0 2px 4px rgba(42,33,28,0.08), 0 14px 36px rgba(42,33,28,0.16)',
        }}
      >
        <div
          style={{
            width: size,
            height: size,
            transform: `rotate(${rotation}deg)`,
            transition: isAnimating ? `transform ${durationRef.current}ms ${EASING}` : 'none',
            willChange: 'transform',
          }}
        >
          <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`} aria-hidden="true">
            {/* Plate rim with a teal stripe, like diner crockery */}
            <circle cx={cx} cy={cy} r={plateR} fill="#FFFDF8" stroke="#E8DCC6" strokeWidth="1" />
            <circle cx={cx} cy={cy} r={stripeR} fill="none" stroke="#1E6B68" strokeWidth={Math.max(2, size * 0.008)} />

            {/* Slices */}
            {slices.map((slice, i) => {
              const start = i * segAngle
              const mid = start + segAngle / 2
              const p = point(cx, cy, iconR, mid)
              const Icon = slice.icon
              const dimmed = landedIndex !== null && landedIndex !== i
              return (
                <g key={i} style={{ opacity: dimmed ? 0.3 : 1, transition: 'opacity 0.35s ease' }}>
                  <path
                    d={slicePath(cx, cy, sliceR, start, start + segAngle)}
                    fill={slice.fill}
                    stroke="#FFFDF8"
                    strokeWidth={Math.max(2, size * 0.008)}
                    strokeLinejoin="round"
                  />
                  <g transform={`translate(${p.x} ${p.y}) rotate(${mid})`}>
                    <Icon
                      x={-iconSize / 2}
                      y={-iconSize / 2}
                      width={iconSize}
                      height={iconSize}
                      color={slice.iconColor}
                      strokeWidth={2}
                    />
                  </g>
                </g>
              )
            })}

            {/* Center of the plate */}
            <circle cx={cx} cy={cy} r={hubR} fill="#FFFDF8" stroke="#E8DCC6" strokeWidth="1" />
            <circle cx={cx} cy={cy} r={hubR - size * 0.014} fill="none" stroke="#E9B23F" strokeWidth={Math.max(1.5, size * 0.005)} />
            <Utensils
              x={cx - hubR * 0.5}
              y={cy - hubR * 0.5}
              width={hubR}
              height={hubR}
              color="#C8412C"
              strokeWidth={2}
            />
          </svg>
        </div>
      </div>
    </div>
  )
})

SpinWheel.displayName = 'SpinWheel'
export default SpinWheel
