'use client'

import { useState, useEffect, useRef, useCallback, useMemo } from 'react'
import Link from 'next/link'
import { Dices, ChefHat, Loader2, CloudOff, RefreshCw } from 'lucide-react'
import type {
  Meal,
  SelectionHistory,
  EligibilityResult,
  AppSettings,
  NoEligibleMealsResponse,
  SideDish,
} from '@/types'
import SpinWheel, { SpinWheelRef } from '@/components/SpinWheel'
import MealReveal from '@/components/MealReveal'
import HistoryPanel from '@/components/HistoryPanel'
import EligibilityStatus from '@/components/EligibilityStatus'
import NoEligibleMealsPanel from '@/components/NoEligibleMealsPanel'
import { buildPlateSlices, sliceCategoryFor } from '@/lib/plate'

const SPIN_DURATION_MS = 4200
// Pause on the landed slice before the reveal, so everyone sees where it stopped.
const LANDED_PAUSE_MS = 700

function Header() {
  return (
    <header className="flex items-center justify-between h-14">
      <Link href="/" className="font-display italic text-2xl font-semibold text-tomato" aria-label="MealSpin home">
        MealSpin
      </Link>
      <Link href="/meals" className="btn-secondary !min-h-[44px] !px-4 !text-base">
        <ChefHat size={18} className="text-teal" />
        Meals
      </Link>
    </header>
  )
}

export default function HomePage() {
  const wheelRef = useRef<SpinWheelRef>(null)
  const [wheelSize, setWheelSize] = useState(300)

  const [spinning, setSpinning] = useState(false)
  const [selectedMeal, setSelectedMeal] = useState<Meal | null>(null)
  const [eligibilityResult, setEligibilityResult] = useState<EligibilityResult | null>(null)
  const [sessionRejectedIds, setSessionRejectedIds] = useState<string[]>([])
  const [history, setHistory] = useState<SelectionHistory[]>([])
  const [settings, setSettings] = useState<AppSettings | null>(null)
  const [noEligibleMeals, setNoEligibleMeals] = useState<NoEligibleMealsResponse | null>(null)
  const [confirmLoading, setConfirmLoading] = useState(false)
  const [initialLoading, setInitialLoading] = useState(true)
  const [loadError, setLoadError] = useState(false)
  const [actionError, setActionError] = useState<string | null>(null)
  const [historyLoading, setHistoryLoading] = useState(false)
  const [cooldownOverride, setCooldownOverride] = useState<number | null>(null)

  const effectiveCooldown = cooldownOverride ?? settings?.cooldownDays ?? 21

  // Size the plate so it and the Spin button fit in the first view on a phone.
  const wheelCleanupRef = useRef<(() => void) | null>(null)
  const wheelContainerRef = useCallback((el: HTMLDivElement | null) => {
    wheelCleanupRef.current?.()
    wheelCleanupRef.current = null
    if (!el) return
    const update = () => {
      const byHeight = window.innerHeight - 330
      setWheelSize(Math.max(232, Math.min(el.clientWidth, 360, byHeight)))
    }
    update()
    const observer = new ResizeObserver(update)
    observer.observe(el)
    window.addEventListener('resize', update)
    wheelCleanupRef.current = () => {
      observer.disconnect()
      window.removeEventListener('resize', update)
    }
  }, [])

  // All active meals, whatever their eligibility, decide the plate's slices.
  const plateSlices = useMemo(() => {
    if (!eligibilityResult) return buildPlateSlices([])
    const meals = [
      ...eligibilityResult.eligibleMeals,
      ...eligibilityResult.blockedMeals.map((b) => b.meal),
      ...eligibilityResult.sessionRejectedMeals,
    ]
    return buildPlateSlices(meals.map((m) => m.category))
  }, [eligibilityResult])

  const loadHistory = useCallback(async () => {
    setHistoryLoading(true)
    try {
      const res = await fetch('/api/selections?days=all')
      if (!res.ok) throw new Error(`History request failed: ${res.status}`)
      const data = await res.json()
      setHistory(Array.isArray(data) ? data : [])
    } catch {
      console.error('Failed to load history')
    } finally {
      setHistoryLoading(false)
    }
  }, [])

  // First load: if the database can't be reached, show a clear error with a
  // retry button instead of spinning forever.
  const loadInitial = useCallback(async () => {
    setInitialLoading(true)
    setLoadError(false)
    try {
      const res = await fetch('/api/settings', { signal: AbortSignal.timeout(20000) })
      if (!res.ok) throw new Error(`Settings request failed: ${res.status}`)
      setSettings(await res.json())
      await loadHistory()
    } catch (err) {
      console.error('Initial load failed', err)
      setLoadError(true)
    } finally {
      setInitialLoading(false)
    }
  }, [loadHistory])

  const checkEligibility = useCallback(async (cooldownDays: number, rejectedIds: string[]) => {
    try {
      const res = await fetch('/api/spin', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ sessionRejectedIds: rejectedIds, cooldownDays }),
      })
      if (!res.ok) throw new Error(`Eligibility request failed: ${res.status}`)
      const data = await res.json()
      setNoEligibleMeals(data.noEligibleMeals ? data : null)
      setEligibilityResult(data.eligibilityResult)
    } catch {
      console.error('Failed to check eligibility')
    }
  }, [])

  useEffect(() => {
    loadInitial()
  }, [loadInitial])

  useEffect(() => {
    if (!initialLoading && !loadError) checkEligibility(effectiveCooldown, sessionRejectedIds)
  }, [effectiveCooldown, sessionRejectedIds, initialLoading, loadError, checkEligibility])

  const handleSpin = async (rejectedIds: string[] = sessionRejectedIds) => {
    if (spinning) return
    setSpinning(true)
    setNoEligibleMeals(null)
    setActionError(null)
    try {
      const res = await fetch('/api/spin', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ sessionRejectedIds: rejectedIds, cooldownDays: effectiveCooldown }),
      })
      if (!res.ok) throw new Error(`Spin request failed: ${res.status}`)
      const data = await res.json()
      if (data.noEligibleMeals) {
        setNoEligibleMeals(data)
        setEligibilityResult(data.eligibilityResult)
        return
      }
      // The meal is chosen up front; the plate then lands on its category.
      const pendingMeal: Meal = data.selectedMeal
      await wheelRef.current?.spin(SPIN_DURATION_MS, sliceCategoryFor(pendingMeal.category, plateSlices))
      await new Promise((r) => setTimeout(r, LANDED_PAUSE_MS))
      setEligibilityResult(data.eligibilityResult)
      setSelectedMeal(pendingMeal)
    } catch (err) {
      console.error('Spin failed', err)
      setActionError("Couldn't reach the meal list. Check your connection and spin again.")
    } finally {
      setSpinning(false)
    }
  }

  const handleConfirm = async (sides: SideDish[]) => {
    if (!selectedMeal) return
    setConfirmLoading(true)
    setActionError(null)
    try {
      const res = await fetch('/api/selections', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ mealId: selectedMeal.id, sides }),
      })
      if (!res.ok) throw new Error(`Confirm request failed: ${res.status}`)
      setSelectedMeal(null)
      wheelRef.current?.reset()
      setSessionRejectedIds([])
      setCooldownOverride(null)
      await loadHistory()
      await checkEligibility(effectiveCooldown, [])
    } catch (err) {
      console.error('Confirm failed', err)
      setSelectedMeal(null)
      wheelRef.current?.reset()
      setActionError("That pick didn't save. Spin again, or try confirming in a moment.")
    } finally {
      setConfirmLoading(false)
    }
  }

  // "Skip and spin again": leave this meal out for now and spin straight away.
  const handleReject = () => {
    if (!selectedMeal) return
    const next = [...sessionRejectedIds, selectedMeal.id]
    setSessionRejectedIds(next)
    setSelectedMeal(null)
    wheelRef.current?.reset()
    setTimeout(() => handleSpin(next), 300)
  }

  const handleCooldownChange = async (days: number) => {
    setCooldownOverride(days)
    try {
      await fetch('/api/settings', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ cooldownDays: days }),
      })
      setSettings((prev) => (prev ? { ...prev, cooldownDays: days } : prev))
      setCooldownOverride(null)
    } catch {
      /* keep override */
    }
  }

  const handleReduceCooldown = (days: number) => {
    setCooldownOverride(days)
    setNoEligibleMeals(null)
  }

  const handleResetSession = () => {
    setSessionRejectedIds([])
    setNoEligibleMeals(null)
  }

  const shell = 'w-full max-w-md mx-auto px-4'

  if (initialLoading) {
    return (
      <div className={shell}>
        <Header />
        <div className="flex flex-col items-center justify-center gap-4 min-h-[70dvh]">
          <Loader2 className="w-8 h-8 text-tomato animate-spin" />
          <p className="text-base text-ink-soft">Setting the table…</p>
        </div>
      </div>
    )
  }

  if (loadError) {
    return (
      <div className={shell}>
        <Header />
        <div className="flex items-center justify-center min-h-[70dvh]">
          <div className="card-glass flex flex-col items-center gap-4 text-center px-6 py-8 max-w-sm">
            <CloudOff className="w-10 h-10 text-tomato" />
            <h1 className="font-display text-2xl font-semibold text-ink">Can&apos;t reach the meal list</h1>
            <p className="text-base text-ink-soft">
              The database didn&apos;t respond. If it was asleep, it can take a minute to wake up.
            </p>
            <button onClick={loadInitial} className="btn-spin w-full">
              <RefreshCw size={18} />
              Try again
            </button>
          </div>
        </div>
      </div>
    )
  }

  const isEligible = !!eligibilityResult && eligibilityResult.eligibleMeals.length > 0

  return (
    <>
      <MealReveal meal={selectedMeal} onConfirm={handleConfirm} onReject={handleReject} loading={confirmLoading} />

      <div className={shell} style={{ paddingBottom: 'max(2rem, env(safe-area-inset-bottom))' }}>
        <Header />

        <div className="text-center pt-2 pb-2">
          <h1
            className="font-display font-semibold text-ink leading-tight"
            style={{ fontSize: 'clamp(2rem, 9vw, 2.5rem)' }}
          >
            What&apos;s for dinner?
          </h1>
          <div className="mt-1">
            <EligibilityStatus
              eligibilityResult={eligibilityResult}
              sessionRejectedCount={sessionRejectedIds.length}
              cooldownDays={effectiveCooldown}
              onCooldownChange={handleCooldownChange}
            />
          </div>
        </div>

        {noEligibleMeals ? (
          <div className="mt-4">
            <NoEligibleMealsPanel
              response={noEligibleMeals}
              currentCooldownDays={effectiveCooldown}
              onReduceCooldown={handleReduceCooldown}
              onResetSession={handleResetSession}
              sessionRejectedCount={sessionRejectedIds.length}
            />
          </div>
        ) : (
          <>
            <div ref={wheelContainerRef} className="w-full flex justify-center mt-2">
              <SpinWheel ref={wheelRef} slices={plateSlices} size={wheelSize} />
            </div>

            <div className="mt-6 flex flex-col items-center gap-2">
              <button
                onClick={() => handleSpin()}
                disabled={spinning || !isEligible}
                className="btn-spin w-full"
                style={{ maxWidth: 360 }}
              >
                <Dices size={22} style={{ animation: spinning ? 'spin-idle 0.6s linear infinite' : 'none' }} />
                {spinning ? 'Spinning…' : 'Spin the wheel'}
              </button>

              {actionError && (
                <p role="alert" className="text-base text-tomato text-center">
                  {actionError}
                </p>
              )}

              {sessionRejectedIds.length > 0 && (
                <p className="text-sm text-ink-soft text-center">
                  {sessionRejectedIds.length} skipped this time ·{' '}
                  <button onClick={handleResetSession} className="underline text-teal font-medium min-h-[44px]">
                    bring them back
                  </button>
                </p>
              )}
            </div>
          </>
        )}

        <div className="mt-8">
          <HistoryPanel history={history} onRefresh={loadHistory} loading={historyLoading} />
        </div>
      </div>
    </>
  )
}
