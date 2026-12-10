'use client'

import { Plus, RotateCcw, Clock } from 'lucide-react'
import Link from 'next/link'
import type { NoEligibleMealsResponse } from '@/types'
import { cooldownLabel } from '@/lib/cooldown'

interface NoEligibleMealsPanelProps {
  response: NoEligibleMealsResponse
  currentCooldownDays: number
  onReduceCooldown: (days: number) => void
  onResetSession: () => void
  sessionRejectedCount: number
}

export default function NoEligibleMealsPanel({
  response,
  currentCooldownDays,
  onReduceCooldown,
  onResetSession,
  sessionRejectedCount,
}: NoEligibleMealsPanelProps) {
  const blocked = response.eligibilityResult.blockedMeals.slice(0, 6)

  return (
    <section className="card-glass w-full px-6 py-6 text-center">
      <h2 className="font-display text-2xl font-semibold text-ink mb-2">The kitchen&apos;s out of ideas</h2>
      <p className="text-base text-ink-soft mb-6">{response.reason}</p>

      {blocked.length > 0 && (
        <div className="mb-6 text-left">
          <p className="menu-label mb-2 text-center">Sitting out for now</p>
          <ul className="space-y-2">
            {blocked.map((b) => (
              <li key={b.meal.id} className="flex items-center justify-between gap-4 px-4 py-2 rounded-xl bg-cream">
                <span className="text-base text-ink truncate">{b.meal.name}</span>
                <span className="inline-flex items-center gap-1 text-sm text-ink-soft flex-shrink-0">
                  <Clock size={14} />
                  {b.daysUntilUnblocked} {b.daysUntilUnblocked === 1 ? 'day' : 'days'}
                </span>
              </li>
            ))}
          </ul>
        </div>
      )}

      <div className="flex flex-col gap-2">
        {currentCooldownDays > 14 && (
          <button onClick={() => onReduceCooldown(14)} className="btn-spin w-full">
            Allow repeats after {cooldownLabel(14)}
          </button>
        )}
        {currentCooldownDays > 7 && (
          <button onClick={() => onReduceCooldown(7)} className="btn-secondary w-full">
            Allow repeats after {cooldownLabel(7)}
          </button>
        )}
        {sessionRejectedCount > 0 && (
          <button onClick={onResetSession} className="btn-secondary w-full">
            <RotateCcw size={16} />
            Bring back skipped meals ({sessionRejectedCount})
          </button>
        )}
        <Link href="/meals" className="btn-secondary w-full">
          <Plus size={16} />
          Add more meals
        </Link>
      </div>
    </section>
  )
}
