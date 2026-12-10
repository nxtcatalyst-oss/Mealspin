import { NextRequest, NextResponse } from 'next/server'
import { getRecipe } from '@/lib/ai'
import { cachedRecipe, getActiveMealWithCache, parseTags, saveRecipe } from '@/lib/aiCache'

// Give the model call room beyond Vercel's default function timeout.
export const maxDuration = 60

// POST { mealId }
// Only called when someone taps "Find Recipe". The first recipe written for
// a meal is saved and reused every time after that.
export async function POST(request: NextRequest) {
  try {
    const body = await request.json().catch(() => ({}))
    const mealId: unknown = body.mealId

    if (typeof mealId !== 'string' || !mealId) {
      return NextResponse.json({ error: 'mealId is required' }, { status: 400 })
    }

    const meal = await getActiveMealWithCache(mealId)
    if (!meal) {
      return NextResponse.json({ error: 'Meal not found' }, { status: 404 })
    }

    const saved = cachedRecipe(meal.aiCache)
    if (saved) {
      return NextResponse.json({ recipe: saved, cached: true })
    }

    const recipe = await getRecipe(meal.name, meal.category, parseTags(meal.tags))
    if (!recipe) {
      return NextResponse.json({ error: 'Could not find a recipe' }, { status: 404 })
    }

    await saveRecipe(meal.id, recipe)
    return NextResponse.json({ recipe, cached: false })
  } catch (error) {
    console.error('[POST /api/ai/recipe]', error)
    return NextResponse.json({ error: 'Recipe lookup failed' }, { status: 500 })
  }
}
