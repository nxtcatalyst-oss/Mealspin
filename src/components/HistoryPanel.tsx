'use client'

import { useState } from 'react'
import { ChevronDown, ChevronUp } from 'lucide-react'
import { format, formatDistanceToNow } from 'date-fns'
import type { SelectionHistory } from '@/types'
import { iconForCategory } from '@/lib/plate'

interface HistoryPanelProps {
  history: SelectionHistory[]
  onRefresh?: () => void
  loading?: boolean
}

function parseSideNames(sides: string | null | undefined): string[] {
  if (!sides) return []
  try {
    const parsed = JSON.parse(sides)
    return Array.isArray(parsed)
      ? parsed.map((s) => (typeof s?.name === 'string' ? s.name : '')).filter(Boolean)
      : []
  } catch {
    return []
  }
}

/** Compact "Last pick" card, with earlier weeks one tap away. */
export default function HistoryPanel({ history }: HistoryPanelProps) {
  const [showPast, setShowPast] = useState(false)

  if (history.length === 0) {
    return (
      <section className="card-glass px-6 py-5 text-center">
        <p className="menu-label mb-1">Last pick</p>
        <p className="text-base text-ink-soft">Nothing yet. Spin to pick your first dinner.</p>
      </section>
    )
  }

  const [latest, ...past] = history
  const latestDate = new Date(latest.selectedAt)
  const latestSides = parseSideNames(latest.sides)
  const Icon = iconForCategory(latest.meal?.category)

  return (
    <section className="card-glass overflow-hidden">
      <div className="flex items-start gap-4 px-5 py-4">
        <div className="w-12 h-12 rounded-full bg-mustard-light flex items-center justify-center flex-shrink-0">
          <Icon size={24} className="text-tomato" />
        </div>
        <div className="min-w-0 flex-1">
          <p className="menu-label">Last pick</p>
          <p className="font-display text-xl font-semibold leading-tight text-ink truncate">
            {latest.meal?.name ?? 'Unknown meal'}
          </p>
          <p className="text-sm text-ink-soft mt-0.5">
            {format(latestDate, 'EEE, MMM d')} · {formatDistanceToNow(latestDate, { addSuffix: true })}
          </p>
          {latestSides.length > 0 && (
            <p className="text-sm text-ink-soft mt-1">with {latestSides.join(', ')}</p>
          )}
        </div>
      </div>

      {past.length > 0 && (
        <>
          {showPast && (
            <ul className="border-t border-line px-5 py-2">
              {past.map((item) => {
                const date = new Date(item.selectedAt)
                const sides = parseSideNames(item.sides)
                return (
                  <li key={item.id} className="py-2 flex items-baseline justify-between gap-4">
                    <div className="min-w-0">
                      <p className="text-base font-medium text-ink truncate">{item.meal?.name ?? 'Unknown meal'}</p>
                      {sides.length > 0 && (
                        <p className="text-sm text-ink-soft truncate">with {sides.join(', ')}</p>
                      )}
                    </div>
                    <span className="text-sm text-ink-faint flex-shrink-0">{format(date, 'MMM d')}</span>
                  </li>
                )
              })}
            </ul>
          )}
          <button
            onClick={() => setShowPast(!showPast)}
            aria-expanded={showPast}
            className="w-full flex items-center justify-center gap-1 min-h-[48px] border-t border-line text-base font-medium text-teal hover:bg-cream transition-colors"
          >
            {showPast ? (
              <>
                Hide past weeks <ChevronUp size={16} />
              </>
            ) : (
              <>
                Past weeks ({past.length}) <ChevronDown size={16} />
              </>
            )}
          </button>
        </>
      )}
    </section>
  )
}
