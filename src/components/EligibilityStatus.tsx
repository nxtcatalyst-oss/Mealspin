'use client'

import { useEffect, useRef, useState } from 'react'
import { Check, ChevronDown } from 'lucide-react'
import type { EligibilityResult } from '@/types'
import { COOLDOWN_OPTIONS, cooldownLabel } from '@/lib/cooldown'

interface EligibilityStatusProps {
  eligibilityResult: EligibilityResult | null
  sessionRejectedCount: number
  cooldownDays: number
  onCooldownChange?: (days: number) => void
}

export default function EligibilityStatus({
  eligibilityResult,
  cooldownDays,
  onCooldownChange,
}: EligibilityStatusProps) {
  const [open, setOpen] = useState(false)
  const menuRef = useRef<HTMLDivElement>(null)

  // Close the menu on an outside tap or Escape.
  useEffect(() => {
    if (!open) return
    const onDown = (e: MouseEvent | TouchEvent) => {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) setOpen(false)
    }
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && setOpen(false)
    document.addEventListener('mousedown', onDown)
    document.addEventListener('touchstart', onDown)
    document.addEventListener('keydown', onKey)
    return () => {
      document.removeEventListener('mousedown', onDown)
      document.removeEventListener('touchstart', onDown)
      document.removeEventListener('keydown', onKey)
    }
  }, [open])

  if (!eligibilityResult) {
    return <div className="h-10 w-56 mx-auto rounded-full bg-line/60 animate-pulse" />
  }

  const ready = eligibilityResult.eligibleMeals.length

  return (
    <div className="flex flex-wrap items-center justify-center gap-x-2 gap-y-1 text-base text-ink-soft">
      <span>
        <strong className="font-semibold text-ink">{ready}</strong> {ready === 1 ? 'meal' : 'meals'} ready
      </span>
      <span aria-hidden="true">·</span>

      {onCooldownChange ? (
        <div className="relative" ref={menuRef}>
          <button
            onClick={() => setOpen(!open)}
            aria-haspopup="listbox"
            aria-expanded={open}
            className="inline-flex items-center gap-1 min-h-[44px] px-2 -mx-2 rounded-lg font-medium text-teal hover:bg-teal-light transition-colors"
          >
            No repeats for {cooldownLabel(cooldownDays)}
            <ChevronDown size={16} className={`transition-transform ${open ? 'rotate-180' : ''}`} />
          </button>

          {open && (
            <div
              role="listbox"
              aria-label="How long before a meal can come up again"
              className="absolute top-full mt-1 left-1/2 -translate-x-1/2 z-30 w-64 rounded-2xl bg-paper border border-line shadow-card overflow-hidden text-left"
            >
              <p className="px-4 pt-3 pb-2 text-sm text-ink-soft">
                A confirmed meal sits out for:
              </p>
              {COOLDOWN_OPTIONS.map((days) => {
                const selected = days === cooldownDays
                return (
                  <button
                    key={days}
                    role="option"
                    aria-selected={selected}
                    onClick={() => {
                      onCooldownChange(days)
                      setOpen(false)
                    }}
                    className={`w-full flex items-center justify-between px-4 min-h-[44px] text-base transition-colors ${
                      selected ? 'bg-teal-light text-teal font-semibold' : 'text-ink hover:bg-cream'
                    }`}
                  >
                    {cooldownLabel(days)}
                    {selected && <Check size={16} />}
                  </button>
                )
              })}
            </div>
          )}
        </div>
      ) : (
        <span>No repeats for {cooldownLabel(cooldownDays)}</span>
      )}
    </div>
  )
}
