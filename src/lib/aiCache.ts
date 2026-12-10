import { prisma } from '@/lib/prisma'
import type { Recipe, SideDish } from '@/types'

// Per-meal store for Claude output. Reads tolerate bad JSON (treated as a
// miss); writes never throw, so a cache problem can't break the feature.

function parse<T>(value: string | null | undefined): T | null {
  if (!value) return null
  try {
    return JSON.parse(value) as T
  } catch {
    return null
  }
}

export async function getActiveMealWithCache(mealId: string) {
  return prisma.meal.findFirst({
    where: { id: mealId, deletedAt: null },
    include: { aiCache: true },
  })
}

export function cachedSides(cache: { sides: string | null } | null | undefined): SideDish[] | null {
  const sides = parse<SideDish[]>(cache?.sides)
  return Array.isArray(sides) && sides.length ? sides : null
}

export function cachedRecipe(cache: { recipe: string | null } | null | undefined): Recipe | null {
  const recipe = parse<Recipe>(cache?.recipe)
  return recipe && Array.isArray(recipe.steps) && recipe.steps.length ? recipe : null
}

export async function saveSides(mealId: string, sides: SideDish[]) {
  const value = JSON.stringify(sides)
  try {
    await prisma.mealAiCache.upsert({
      where: { mealId },
      create: { mealId, sides: value },
      update: { sides: value },
    })
  } catch (err) {
    console.error('[aiCache] Failed to save sides', err)
  }
}

export async function saveRecipe(mealId: string, recipe: Recipe) {
  const value = JSON.stringify(recipe)
  try {
    await prisma.mealAiCache.upsert({
      where: { mealId },
      create: { mealId, recipe: value },
      update: { recipe: value },
    })
  } catch (err) {
    console.error('[aiCache] Failed to save recipe', err)
  }
}

export async function clearMealCache(mealId: string) {
  try {
    await prisma.mealAiCache.deleteMany({ where: { mealId } })
  } catch (err) {
    console.error('[aiCache] Failed to clear cache', err)
  }
}

export function parseTags(tags: string | null): string[] {
  const parsed = parse<unknown>(tags)
  return Array.isArray(parsed) ? parsed.filter((t): t is string => typeof t === 'string') : []
}
