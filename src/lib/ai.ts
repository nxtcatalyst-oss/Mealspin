import Anthropic from '@anthropic-ai/sdk'
import type { SideDish, Recipe } from '@/types'

// ── Claude Haiku — side dish suggestions ──────────────────────────

const SIDES_MODEL = 'claude-haiku-5-5'

// Created on first use so a missing key fails one request, not the import.
let anthropic: Anthropic | null = null
function getClient(): Anthropic {
  anthropic ??= new Anthropic() // reads ANTHROPIC_API_KEY from env
  return anthropic
}

// Structured outputs: the API guarantees the reply matches this schema.
const SIDES_SCHEMA = {
  type: 'object',
  properties: {
    sides: {
      type: 'array',
      items: {
        type: 'object',
        properties: {
          name: { type: 'string' },
          description: { type: 'string' },
        },
        required: ['name', 'description'],
        additionalProperties: false,
      },
    },
  },
  required: ['sides'],
  additionalProperties: false,
}

export async function getSideDishSuggestions(
  mealName: string,
  category?: string | null,
  description?: string | null,
  tags?: string[] | null,
  exclude: string[] = []
): Promise<SideDish[] | null> {
  if (!process.env.ANTHROPIC_API_KEY) {
    console.error('[AI] ANTHROPIC_API_KEY not set')
    return null
  }

  const context = [
    category && `Cuisine/category: ${category}`,
    description && `About the dish: ${description}`,
    tags?.length && `Tags: ${tags.join(', ')}`,
  ]
    .filter(Boolean)
    .join('\n')

  try {
    const message = await getClient().messages.create({
      model: SIDES_MODEL,
      max_tokens: 2048,
      output_config: {
        effort: 'low',
        format: { type: 'json_schema', schema: SIDES_SCHEMA },
      },
      system:
        'You suggest side dishes for a group of friends who share a meal together once a week. ' +
        'Favor sides that pair well with the main, feed a group, and are realistic to make or bring alongside it.',
      messages: [
        {
          role: 'user',
          content:
            `Suggest 3 or 4 side dishes for "${mealName}".` +
            (context ? `\n\n${context}` : '') +
            (exclude.length ? `\n\nSuggest different sides than these: ${exclude.join(', ')}.` : '') +
            '\n\nFor each side, give a short name (2–4 words) and a one-sentence description of 12 words or fewer.',
        },
      ],
    })

    if (message.stop_reason === 'refusal' || message.stop_reason === 'max_tokens') {
      console.error('[AI] Side dish suggestion stopped early:', message.stop_reason)
      return null
    }

    const text = message.content.find((b) => b.type === 'text')
    if (!text || text.type !== 'text') return null

    const parsed = JSON.parse(text.text) as { sides?: SideDish[] }
    const sides = (parsed.sides ?? []).filter((s) => s.name?.trim()).slice(0, 4)
    return sides.length ? sides : null
  } catch (err) {
    if (err instanceof Anthropic.APIError) {
      console.error('[AI] Side dish suggestion failed:', err.status, err.message)
    } else {
      console.error('[AI] Side dish suggestion failed:', err)
    }
    return null
  }
}

// ── Claude Haiku — recipe ─────────────────────────────────────────

const RECIPE_MODEL = 'claude-haiku-5-5'

const RECIPE_SCHEMA = {
  type: 'object',
  properties: {
    title: { type: 'string' },
    prepTime: { type: 'string' },
    cookTime: { type: 'string' },
    servings: { type: 'string' },
    ingredients: { type: 'array', items: { type: 'string' } },
    steps: { type: 'array', items: { type: 'string' } },
  },
  required: ['title', 'prepTime', 'cookTime', 'servings', 'ingredients', 'steps'],
  additionalProperties: false,
}

function asString(v: unknown): string {
  return typeof v === 'string' ? v.trim() : ''
}

function asStringList(v: unknown): string[] {
  return Array.isArray(v) ? v.map(asString).filter(Boolean) : []
}

// Written from Claude's own cooking knowledge (no web search), so there is
// no source link; the UI offers a "Search the web" link alongside it.
export async function getRecipe(
  mealName: string,
  category?: string | null,
  tags?: string[] | null
): Promise<Recipe | null> {
  if (!process.env.ANTHROPIC_API_KEY) {
    console.error('[AI] ANTHROPIC_API_KEY not set')
    return null
  }

  const context = [
    category && `Cuisine/category: ${category}`,
    tags?.length && `Tags: ${tags.join(', ')}`,
  ]
    .filter(Boolean)
    .join('\n')

  try {
    const message = await getClient().messages.create({
      model: RECIPE_MODEL,
      max_tokens: 8000,
      output_config: {
        effort: 'low',
        format: { type: 'json_schema', schema: RECIPE_SCHEMA },
      },
      system:
        'You write clear, reliable home-cooking recipes for a group of friends who share a meal once a week. ' +
        'Use common ingredients and standard techniques, with exact quantities.',
      messages: [
        {
          role: 'user',
          content:
            `Write a recipe for "${mealName}" that serves 6–8 people.` +
            (context ? `\n\n${context}` : '') +
            '\n\nGive prep and cook times like "20 min", servings like "8 servings", ' +
            'one ingredient with its quantity per list item, and one instruction per step without leading numbers.',
        },
      ],
    })

    if (message.stop_reason === 'refusal' || message.stop_reason === 'max_tokens') {
      console.error('[AI] Recipe stopped early:', message.stop_reason)
      return null
    }

    const text = message.content.find((b) => b.type === 'text')
    if (!text || text.type !== 'text') return null

    const raw = JSON.parse(text.text) as Record<string, unknown>
    const recipe: Recipe = {
      title: asString(raw.title) || mealName,
      source: '',
      sourceUrl: '',
      prepTime: asString(raw.prepTime),
      cookTime: asString(raw.cookTime),
      servings: asString(raw.servings),
      ingredients: asStringList(raw.ingredients),
      // Strip any "1." / "Step 1:" prefixes; the UI numbers the steps itself.
      steps: asStringList(raw.steps).map((s) => s.replace(/^(step\s*)?\d+[.):]\s*/i, '')),
    }

    if (!recipe.ingredients.length || !recipe.steps.length) return null
    return recipe
  } catch (err) {
    if (err instanceof Anthropic.APIError) {
      console.error('[AI] Recipe failed:', err.status, err.message)
    } else {
      console.error('[AI] Recipe failed:', err)
    }
    return null
  }
}
