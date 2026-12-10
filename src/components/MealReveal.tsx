'use client'

import { useCallback, useEffect, useState } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { Check, RotateCcw, Sparkles, BookOpen, Loader2, ChevronDown, ExternalLink, Shuffle } from 'lucide-react'
import type { Meal, SideDish, Recipe } from '@/types'

interface MealRevealProps {
  meal: Meal | null
  onConfirm: (sides: SideDish[]) => void
  onReject: () => void
  loading?: boolean
}

function fireConfetti() {
  import('canvas-confetti').then((module) => {
    const confetti = module.default
    confetti({ particleCount: 130, spread: 80, origin: { y: 0.55 }, colors: ['#f59e0b', '#fbbf24', '#a855f7', '#c084fc', '#ffffff'] })
    setTimeout(() => {
      confetti({ particleCount: 50, angle: 60, spread: 55, origin: { x: 0, y: 0.6 }, colors: ['#f59e0b', '#ffffff'] })
      confetti({ particleCount: 50, angle: 120, spread: 55, origin: { x: 1, y: 0.6 }, colors: ['#a855f7', '#ffffff'] })
    }, 220)
  })
}

export default function MealReveal({ meal, onConfirm, onReject, loading }: MealRevealProps) {
  const tags: string[] = meal?.tags ? (() => { try { return JSON.parse(meal.tags) } catch { return [] } })() : []

  // ── AI State ──
  const [sides, setSides] = useState<SideDish[]>([])
  const [sidesLoading, setSidesLoading] = useState(false)
  const [sidesError, setSidesError] = useState(false)

  const [recipe, setRecipe] = useState<Recipe | null>(null)
  const [recipeLoading, setRecipeLoading] = useState(false)
  const [recipeError, setRecipeError] = useState(false)
  const [recipeOpen, setRecipeOpen] = useState(false)

  const loadSides = useCallback(
    async (refresh = false) => {
      if (!meal) return
      setSidesLoading(true)
      setSidesError(false)
      try {
        const res = await fetch('/api/ai/sides', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ mealId: meal.id, refresh }),
        })
        const data = await res.json()
        const next: SideDish[] = Array.isArray(data.sides) ? data.sides : []
        setSides(next)
        if (!next.length) setSidesError(true)
      } catch {
        setSides([])
        setSidesError(true)
      } finally {
        setSidesLoading(false)
      }
    },
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [meal?.id]
  )

  // Fetch side dishes whenever a new meal is revealed
  useEffect(() => {
    setSides([])
    setSidesError(false)
    setRecipe(null)
    setRecipeError(false)
    setRecipeOpen(false)
    if (meal) loadSides()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [meal?.id])

  const handleFindRecipe = async () => {
    if (!meal || recipeLoading) return
    setRecipeLoading(true)
    setRecipeError(false)
    setRecipeOpen(true)

    try {
      const res = await fetch('/api/ai/recipe', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ mealId: meal.id }),
      })

      if (!res.ok) {
        setRecipeError(true)
        return
      }

      const data = await res.json()
      setRecipe(data.recipe ?? null)
      if (!data.recipe) setRecipeError(true)
    } catch {
      setRecipeError(true)
    } finally {
      setRecipeLoading(false)
    }
  }

  const handleConfirm = () => {
    fireConfetti()
    setTimeout(() => onConfirm(sides), 280)
  }

  useEffect(() => {
    document.body.style.overflow = meal ? 'hidden' : ''
    return () => { document.body.style.overflow = '' }
  }, [meal])

  return (
    <AnimatePresence>
      {meal && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.22 }}
          className="fixed inset-0 z-50 flex items-end sm:items-center justify-center"
          style={{ background: 'rgba(5,5,15,0.92)', backdropFilter: 'blur(10px)', WebkitBackdropFilter: 'blur(10px)' }}
        >
          {/* Radial spotlight */}
          <div
            className="absolute inset-0 pointer-events-none"
            style={{ background: 'radial-gradient(ellipse 500px 350px at 50% 50%, rgba(245,158,11,0.07) 0%, transparent 70%)' }}
          />

          <motion.div
            initial={{ y: 80, opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            exit={{ y: 60, opacity: 0 }}
            transition={{ type: 'spring', damping: 25, stiffness: 260 }}
            className="relative w-full sm:max-w-sm"
            style={{ maxWidth: '100vw' }}
          >
            <div
              style={{
                background: 'linear-gradient(170deg, #1c1a42 0%, #13132e 50%, #0d0d22 100%)',
                border: '1px solid rgba(245,158,11,0.3)',
                borderRadius: '1.5rem 1.5rem 0 0',
                boxShadow: '0 -20px 80px rgba(0,0,0,0.6), 0 0 60px rgba(245,158,11,0.12)',
                overflow: 'hidden',
                maxHeight: '85dvh',
                display: 'flex',
                flexDirection: 'column',
              }}
            >
              {/* Top handle bar (mobile sheet feel) */}
              <div className="flex justify-center pt-3 pb-1 shrink-0">
                <div style={{ width: 40, height: 4, borderRadius: 2, background: 'rgba(255,255,255,0.12)' }} />
              </div>

              {/* Top accent line */}
              <div className="shrink-0" style={{ height: 2, background: 'linear-gradient(90deg, transparent, #f59e0b, #a855f7, #f59e0b, transparent)', margin: '0 32px' }} />

              {/* Scrollable content area */}
              <div className="overflow-y-auto overscroll-contain" style={{ flex: '1 1 auto' }}>
                <div className="px-7 pb-8 pt-5 text-center">
                  {/* Label */}
                  <p
                    className="text-xs font-bold tracking-[0.28em] font-display uppercase mb-3"
                    style={{ color: 'rgba(251,133,0,0.6)' }}
                  >
                    This Week&apos;s Meal
                  </p>

                  {/* Slot icon */}
                  <div
                    className="flex justify-center mb-4"
                    style={{ animation: 'float 4s ease-in-out infinite' }}
                  >
                    <Sparkles size={36} className="text-gold" />
                  </div>

                  {/* Meal name */}
                  <h2
                    className="font-black mb-3 leading-tight font-display tracking-tight text-gradient-gold drop-shadow-md"
                    style={{
                      fontSize: 'clamp(1.75rem, 6vw, 2.5rem)',
                    }}
                  >
                    {meal.name}
                  </h2>

                  {/* Category */}
                  {meal.category && (
                    <div className="flex justify-center mb-3">
                      <span className="category-badge">{meal.category}</span>
                    </div>
                  )}

                  {/* Description */}
                  {meal.description && (
                    <p className="text-sm leading-relaxed mb-4 px-2" style={{ color: 'rgba(255,255,255,0.45)' }}>
                      {meal.description}
                    </p>
                  )}

                  {/* Tags */}
                  {tags.length > 0 && (
                    <div className="flex flex-wrap gap-1.5 justify-center mb-5">
                      {tags.map((tag) => (
                        <span
                          key={tag}
                          className="px-2.5 py-0.5 rounded-full text-xs font-medium"
                          style={{ background: 'rgba(245,158,11,0.1)', border: '1px solid rgba(245,158,11,0.2)', color: 'rgba(245,158,11,0.75)' }}
                        >
                          #{tag}
                        </span>
                      ))}
                    </div>
                  )}

                  {/* ── AI: Suggested Sides ── */}
                  <div className="mb-4">
                    <p
                      className="text-[10px] font-bold tracking-[0.2em] uppercase mb-2.5"
                      style={{ color: 'rgba(168,85,247,0.6)' }}
                    >
                      Suggested Sides
                    </p>

                    {sidesLoading ? (
                      <div className="space-y-2" aria-busy="true" aria-label="Loading side dishes">
                        {[1, 2, 3].map((i) => (
                          <div
                            key={i}
                            className="rounded-xl animate-pulse"
                            style={{ height: 44, background: 'rgba(168,85,247,0.08)' }}
                          />
                        ))}
                      </div>
                    ) : sides.length > 0 ? (
                      <>
                        <ul className="space-y-1.5 text-left">
                          {sides.map((side) => (
                            <li
                              key={side.name}
                              className="px-3.5 py-2 rounded-xl"
                              style={{
                                background: 'rgba(168,85,247,0.08)',
                                border: '1px solid rgba(168,85,247,0.18)',
                              }}
                            >
                              <p className="text-sm font-semibold" style={{ color: 'rgba(216,180,254,0.95)' }}>
                                {side.name}
                              </p>
                              {side.description && (
                                <p className="text-xs leading-snug mt-0.5" style={{ color: 'rgba(255,255,255,0.5)' }}>
                                  {side.description}
                                </p>
                              )}
                            </li>
                          ))}
                        </ul>
                        <button
                          onClick={() => loadSides(true)}
                          className="inline-flex items-center gap-1.5 mt-2.5 px-3 py-1.5 rounded-lg text-xs font-medium transition-colors hover:bg-white/5"
                          style={{ color: 'rgba(192,132,252,0.75)' }}
                        >
                          <Shuffle size={13} />
                          Different sides
                        </button>
                      </>
                    ) : sidesError ? (
                      <p className="text-xs" style={{ color: 'rgba(255,255,255,0.35)' }}>
                        Couldn&apos;t come up with sides right now.{' '}
                        <button
                          onClick={() => loadSides()}
                          className="underline"
                          style={{ color: 'rgba(192,132,252,0.75)' }}
                        >
                          Try again
                        </button>
                      </p>
                    ) : null}
                  </div>

                  {/* ── AI: Find Recipe ── */}
                  {!recipeOpen ? (
                    <button
                      onClick={handleFindRecipe}
                      disabled={recipeLoading}
                      className="flex items-center justify-center gap-2 mx-auto mb-4 px-4 py-2 rounded-xl text-xs font-medium transition-all duration-200 hover:scale-[1.03] active:scale-[0.97]"
                      style={{
                        background: 'rgba(245,158,11,0.08)',
                        border: '1px solid rgba(245,158,11,0.2)',
                        color: 'rgba(245,158,11,0.7)',
                      }}
                    >
                      <BookOpen size={14} />
                      Find Recipe
                    </button>
                  ) : (
                    <div
                      className="mb-4 rounded-xl text-left"
                      style={{
                        background: 'rgba(245,158,11,0.04)',
                        border: '1px solid rgba(245,158,11,0.15)',
                      }}
                    >
                      {/* Recipe header — collapsible */}
                      <button
                        onClick={() => setRecipeOpen(!recipeOpen)}
                        className="w-full flex items-center justify-between px-4 py-2.5"
                      >
                        <span
                          className="text-[10px] font-bold tracking-[0.2em] uppercase"
                          style={{ color: 'rgba(245,158,11,0.6)' }}
                        >
                          Recipe
                        </span>
                        <ChevronDown
                          size={14}
                          style={{
                            color: 'rgba(245,158,11,0.4)',
                            transform: recipeOpen ? 'rotate(180deg)' : 'none',
                            transition: 'transform 0.2s',
                          }}
                        />
                      </button>

                      {recipeLoading && (
                        <div className="flex items-center justify-center gap-2 px-4 pb-4">
                          <Loader2 size={16} className="animate-spin" style={{ color: 'rgba(245,158,11,0.5)' }} />
                          <span className="text-xs" style={{ color: 'rgba(255,255,255,0.35)' }}>
                            Writing a recipe…
                          </span>
                        </div>
                      )}

                      {recipeError && !recipeLoading && (
                        <p className="text-xs px-4 pb-4" style={{ color: 'rgba(255,255,255,0.3)' }}>
                          Couldn&apos;t find a recipe.{' '}
                          <a
                            href={`https://www.google.com/search?q=${encodeURIComponent(`${meal.name} recipe`)}`}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="underline"
                            style={{ color: 'rgba(245,158,11,0.7)' }}
                          >
                            Search the web
                          </a>{' '}
                          or{' '}
                          <button onClick={handleFindRecipe} className="underline" style={{ color: 'rgba(245,158,11,0.7)' }}>
                            try again
                          </button>
                        </p>
                      )}

                      {recipe && !recipeLoading && (
                        <div className="px-4 pb-4 space-y-3" style={{ maxHeight: '40vh', overflowY: 'auto' }}>
                          {/* Title + source */}
                          <div>
                            <p className="text-sm font-semibold" style={{ color: 'rgba(255,255,255,0.85)' }}>
                              {recipe.title}
                            </p>
                            {recipe.sourceUrl && (
                              <a
                                href={recipe.sourceUrl}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="inline-flex items-center gap-1 text-[11px] mt-0.5 hover:underline"
                                style={{ color: 'rgba(245,158,11,0.6)' }}
                              >
                                {recipe.source || 'Source'}
                                <ExternalLink size={10} />
                              </a>
                            )}
                          </div>

                          {/* Meta */}
                          <div className="flex gap-3 text-[11px]" style={{ color: 'rgba(255,255,255,0.35)' }}>
                            {recipe.prepTime && <span>Prep: {recipe.prepTime}</span>}
                            {recipe.cookTime && <span>Cook: {recipe.cookTime}</span>}
                            {recipe.servings && <span>{recipe.servings}</span>}
                          </div>

                          {/* Ingredients */}
                          {recipe.ingredients?.length > 0 && (
                            <div>
                              <p
                                className="text-[10px] font-bold tracking-[0.15em] uppercase mb-1.5"
                                style={{ color: 'rgba(168,85,247,0.5)' }}
                              >
                                Ingredients
                              </p>
                              <ul className="space-y-0.5">
                                {recipe.ingredients.map((item, i) => (
                                  <li
                                    key={i}
                                    className="text-xs leading-relaxed"
                                    style={{ color: 'rgba(255,255,255,0.55)' }}
                                  >
                                    &bull; {item}
                                  </li>
                                ))}
                              </ul>
                            </div>
                          )}

                          {/* Steps */}
                          {recipe.steps?.length > 0 && (
                            <div>
                              <p
                                className="text-[10px] font-bold tracking-[0.15em] uppercase mb-1.5"
                                style={{ color: 'rgba(168,85,247,0.5)' }}
                              >
                                Steps
                              </p>
                              <ol className="space-y-1.5">
                                {recipe.steps.map((step, i) => (
                                  <li
                                    key={i}
                                    className="text-xs leading-relaxed"
                                    style={{ color: 'rgba(255,255,255,0.55)' }}
                                  >
                                    <span className="font-semibold" style={{ color: 'rgba(245,158,11,0.6)' }}>
                                      {i + 1}.
                                    </span>{' '}
                                    {step}
                                  </li>
                                ))}
                              </ol>
                            </div>
                          )}
                        </div>
                      )}
                    </div>
                  )}

                  {/* Divider */}
                  <div style={{ height: 1, background: 'linear-gradient(90deg, transparent, rgba(245,158,11,0.25), transparent)', marginBottom: '1.25rem' }} />

                  {/* Buttons */}
                  <div className="flex flex-col gap-3">
                    <button
                      onClick={handleConfirm}
                      disabled={loading}
                      className="w-full flex items-center justify-center gap-2 font-display font-medium uppercase tracking-widest rounded-2xl transition-all duration-300 hover:scale-[1.02] active:scale-[0.98]"
                      style={{
                        background: 'linear-gradient(135deg, #FB8500, #A35200)',
                        color: '#020205',
                        padding: '1rem',
                        fontSize: '0.85rem',
                        boxShadow: '0 8px 24px rgba(251,133,0,0.3)',
                        minHeight: 54,
                      }}
                    >
                      <Check size={18} strokeWidth={2.5} />
                      Confirm — Let&apos;s Eat!
                    </button>

                    <button
                      onClick={onReject}
                      disabled={loading}
                      className="w-full flex items-center justify-center gap-2 rounded-2xl font-display uppercase tracking-widest transition-all duration-300 hover:bg-white/5 active:scale-[0.98]"
                      style={{
                        background: 'rgba(255,255,255,0.03)',
                        border: '1px solid rgba(255,255,255,0.08)',
                        color: 'rgba(255,255,255,0.4)',
                        padding: '0.875rem',
                        fontSize: '0.8rem',
                        minHeight: 50,
                      }}
                    >
                      <RotateCcw size={15} />
                      Reject &amp; Re-spin
                    </button>
                  </div>
                </div>
              </div>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  )
}
