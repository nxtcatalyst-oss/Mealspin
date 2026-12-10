import { NextRequest, NextResponse } from 'next/server'
import { getSideDishSuggestions } from '@/lib/ai'
import { cachedSides, getActiveMealWithCache, parseTags, saveSides } from '@/lib/aiCache'

// Give the model call room beyond Vercel's default function timeout.
export const maxDuration = 60

// POST { mealId, refresh? }
// Returns the meal's saved sides when there are any. Claude is only called
// the first time a meal comes up, or when refresh is true ("Different sides"),
// in which case the new set replaces the saved one.
export async function POST(request: NextRequest) {
  try {
    const body = await request.json().catch(() => ({}))
    const mealId: unknown = body.mealId
    const refresh = body.refresh === true

    if (typeof mealId !== 'string' || !mealId) {
      return NextResponse.json({ error: 'mealId is required' }, { status: 400 })
    }

    const meal = await getActiveMealWithCache(mealId)
    if (!meal) {
      return NextResponse.json({ error: 'Meal not found' }, { status: 404 })
    }

    const saved = cachedSides(meal.aiCache)
    if (saved && !refresh) {
      return NextResponse.json({ sides: saved, cached: true })
    }

    const sides = await getSideDishSuggestions(
      meal.name,
      meal.category,
      meal.description,
      parseTags(meal.tags),
      refresh && saved ? saved.map((s) => s.name) : []
    )

    if (!sides) {
      // Generation failed: fall back to what we had, if anything.
      return NextResponse.json({ sides: saved ?? [], cached: !!saved })
    }

    await saveSides(meal.id, sides)
    return NextResponse.json({ sides, cached: false })
  } catch (error) {
    console.error('[POST /api/ai/sides]', error)
    return NextResponse.json({ sides: [] })
  }
}
