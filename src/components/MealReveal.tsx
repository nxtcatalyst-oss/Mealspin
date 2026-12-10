'use client'

import { useCallback, useEffect, useRef, useState } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { Check, RotateCcw, BookOpen, Loader2, ChevronDown, ExternalLink, Shuffle } from 'lucide-react'
import type { Meal, SideDish, Recipe } from '@/types'
import { iconForCategory } from '@/lib/plate'

interface MealRevealProps {
  meal: Meal | null
  onConfirm: (sides: SideDish[]) => void
  onReject: () => void
  loading?: boolean
}

function fireConfetti() {
  import('canvas-confetti').then((module) => {
    const confetti = module.default
    const colors = ['#C8412C', '#E9B23F', '#1E6B68', '#FFF6E8']
    confetti({ particleCount: 120, spread: 80, origin: { y: 0.6 }, colors })
    setTimeout(() => {
      confetti({ particleCount: 50, angle: 60, spread: 55, origin: { x: 0, y: 0.65 }, colors })
      confetti({ particleCount: 50, angle: 120, spread: 55, origin: { x: 1, y: 0.65 }, colors })
    }, 200)
  })
}

export default function MealReveal({ meal, onConfirm, onReject, loading }: MealRevealProps) {
  const tags: string[] = meal?.tags
    ? (() => {
        try {
          return JSON.parse(meal.tags)
        } catch {
          return []
        }
      })()
    : []

  const headingRef = useRef<HTMLHeadingElement>(null)

  // ── AI state ──
  const [sides, setSides] = useState<SideDish[]>([])
  const [sidesLoading, setSidesLoading] = useState(false)
  const [sidesError, setSidesError] = useState(false)

  const [recipe, setRecipe] = useState<Recipe | null>(null)
  const [recipeLoading, setRecipeLoading] = useState(false)
  const [recipeError, setRecipeError] = useState(false)
  const [recipeOpen, setRecipeOpen] = useState(false)

  // Saved sides come back instantly; Claude is only asked the first time a
  // meal comes up, or on "Different sides" (refresh).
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

  useEffect(() => {
    setSides([])
    setSidesError(false)
    setRecipe(null)
    setRecipeError(false)
    setRecipeOpen(false)
    if (meal) loadSides()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [meal?.id])

  // Only runs when someone taps the recipe button.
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

  // Lock page scroll and move focus to the meal name while open.
  useEffect(() => {
    document.body.style.overflow = meal ? 'hidden' : ''
    if (meal) setTimeout(() => headingRef.current?.focus(), 50)
    return () => {
      document.body.style.overflow = ''
    }
  }, [meal])

  const CategoryIcon = iconForCategory(meal?.category)

  return (
    <AnimatePresence>
      {meal && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.2 }}
          className="fixed inset-0 z-50 flex items-end sm:items-center justify-center"
          style={{ background: 'rgba(42,33,28,0.5)' }}
        >
          <motion.div
            role="dialog"
            aria-modal="true"
            aria-labelledby="reveal-meal-name"
            initial={{ y: 80, opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            exit={{ y: 60, opacity: 0 }}
            transition={{ type: 'spring', damping: 26, stiffness: 260 }}
            className="relative w-full sm:max-w-md bg-paper flex flex-col rounded-t-3xl sm:rounded-3xl overflow-hidden"
            style={{ maxHeight: '92dvh', boxShadow: '0 -8px 40px rgba(42,33,28,0.25)' }}
          >
            <div className="diner-trim" aria-hidden="true" />

            {/* Scrollable menu card */}
            <div className="overflow-y-auto overscroll-contain flex-1">
              <div className="px-6 pt-6 pb-4 text-center">
                <div className="flex items-center justify-center gap-3 mb-3" aria-hidden="true">
                  <span className="h-px w-8 bg-line" />
                  <span className="menu-label">This week&apos;s pick</span>
                  <span className="h-px w-8 bg-line" />
                </div>

                <motion.h2
                  id="reveal-meal-name"
                  ref={headingRef}
                  tabIndex={-1}
                  initial={{ scale: 0.85, opacity: 0 }}
                  animate={{ scale: 1, opacity: 1 }}
                  transition={{ delay: 0.12, type: 'spring', damping: 14, stiffness: 180 }}
                  className="font-display font-semibold text-ink leading-[1.05] outline-none"
                  style={{ fontSize: 'clamp(2.5rem, 12vw, 3.5rem)' }}
                >
                  {meal.name}
                </motion.h2>

                {meal.category && (
                  <div className="flex justify-center mt-4">
                    <span className="category-badge">
                      <CategoryIcon size={14} />
                      {meal.category}
                    </span>
                  </div>
                )}

                {meal.description && (
                  <p className="text-base text-ink-soft mt-4 leading-relaxed">{meal.description}</p>
                )}

                {tags.length > 0 && (
                  <div className="flex flex-wrap gap-2 justify-center mt-4">
                    {tags.map((tag) => (
                      <span key={tag} className="px-3 py-1 rounded-full text-sm bg-mustard-light text-ink-soft">
                        {tag}
                      </span>
                    ))}
                  </div>
                )}
              </div>

              {/* On the side */}
              <section className="px-6 py-4 border-t border-dashed border-line" aria-busy={sidesLoading}>
                <p className="menu-label text-center mb-3">On the side</p>

                {sidesLoading ? (
                  <div className="space-y-2" aria-label="Loading side dishes">
                    {[1, 2, 3].map((i) => (
                      <div key={i} className="h-14 rounded-xl bg-cream animate-pulse" />
                    ))}
                  </div>
                ) : sides.length > 0 ? (
                  <>
                    <ul className="divide-y divide-line">
                      {sides.map((side) => (
                        <li key={side.name} className="py-2 text-left">
                          <p className="text-base font-semibold text-ink">{side.name}</p>
                          {side.description && <p className="text-sm text-ink-soft leading-snug">{side.description}</p>}
                        </li>
                      ))}
                    </ul>
                    <div className="flex justify-center">
                      <button
                        onClick={() => loadSides(true)}
                        className="inline-flex items-center gap-2 min-h-[44px] px-3 mt-1 rounded-lg text-base font-medium text-teal hover:bg-teal-light transition-colors"
                      >
                        <Shuffle size={16} />
                        Different sides
                      </button>
                    </div>
                  </>
                ) : sidesError ? (
                  <p className="text-base text-ink-soft text-center">
                    Couldn&apos;t come up with sides right now.{' '}
                    <button onClick={() => loadSides()} className="underline text-teal font-medium">
                      Try again
                    </button>
                  </p>
                ) : null}
              </section>

              {/* Recipe, only on request */}
              <section className="px-6 pb-4">
                {!recipeOpen ? (
                  <button onClick={handleFindRecipe} disabled={recipeLoading} className="btn-secondary w-full">
                    <BookOpen size={18} className="text-teal" />
                    Get the recipe
                  </button>
                ) : (
                  <div className="rounded-2xl border border-line bg-cream text-left">
                    <button
                      onClick={() => setRecipeOpen(false)}
                      className="w-full flex items-center justify-between px-4 min-h-[48px]"
                      aria-expanded="true"
                    >
                      <span className="menu-label">Recipe</span>
                      <ChevronDown size={18} className="text-ink-soft rotate-180" />
                    </button>

                    {recipeLoading && (
                      <div className="flex items-center justify-center gap-2 px-4 pb-4 text-base text-ink-soft">
                        <Loader2 size={18} className="animate-spin text-tomato" />
                        Writing a recipe…
                      </div>
                    )}

                    {recipeError && !recipeLoading && (
                      <p className="text-base text-ink-soft px-4 pb-4">
                        Couldn&apos;t get a recipe.{' '}
                        <a
                          href={`https://www.google.com/search?q=${encodeURIComponent(`${meal.name} recipe`)}`}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="underline text-teal font-medium inline-flex items-center gap-1"
                        >
                          Search the web <ExternalLink size={14} />
                        </a>{' '}
                        or{' '}
                        <button onClick={handleFindRecipe} className="underline text-teal font-medium">
                          try again
                        </button>
                      </p>
                    )}

                    {recipe && !recipeLoading && (
                      <div className="px-4 pb-4 space-y-4">
                        <div>
                          <p className="font-display text-xl font-semibold text-ink">{recipe.title}</p>
                          <p className="text-sm text-ink-soft mt-1">
                            {[
                              recipe.prepTime && `Prep ${recipe.prepTime}`,
                              recipe.cookTime && `Cook ${recipe.cookTime}`,
                              recipe.servings,
                            ]
                              .filter(Boolean)
                              .join(' · ')}
                          </p>
                        </div>

                        {recipe.ingredients?.length > 0 && (
                          <div>
                            <p className="menu-label mb-2">Ingredients</p>
                            <ul className="space-y-1 list-disc pl-5 marker:text-tomato">
                              {recipe.ingredients.map((item, i) => (
                                <li key={i} className="text-base text-ink">
                                  {item}
                                </li>
                              ))}
                            </ul>
                          </div>
                        )}

                        {recipe.steps?.length > 0 && (
                          <div>
                            <p className="menu-label mb-2">Steps</p>
                            <ol className="space-y-2">
                              {recipe.steps.map((step, i) => (
                                <li key={i} className="flex gap-3 text-base text-ink">
                                  <span className="flex-shrink-0 w-6 h-6 rounded-full bg-tomato text-paper text-sm font-semibold flex items-center justify-center mt-0.5">
                                    {i + 1}
                                  </span>
                                  <span>{step}</span>
                                </li>
                              ))}
                            </ol>
                          </div>
                        )}
                      </div>
                    )}
                  </div>
                )}
              </section>
            </div>

            {/* Actions stay visible at the bottom of the sheet */}
            <div
              className="px-6 pt-4 border-t border-line bg-paper flex flex-col gap-2"
              style={{ paddingBottom: 'max(1rem, env(safe-area-inset-bottom))' }}
            >
              <button onClick={handleConfirm} disabled={loading} className="btn-spin w-full">
                <Check size={20} strokeWidth={2.5} />
                Let&apos;s eat this
              </button>
              <button onClick={onReject} disabled={loading} className="btn-secondary w-full">
                <RotateCcw size={18} className="text-ink-soft" />
                Skip and spin again
              </button>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  )
}
