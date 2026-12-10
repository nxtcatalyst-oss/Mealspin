import {
  Beef,
  Cookie,
  CookingPot,
  Croissant,
  Drumstick,
  Egg,
  Fish,
  Flame,
  Pizza,
  Salad,
  Sandwich,
  Soup,
  Carrot,
  Utensils,
  type LucideIcon,
} from 'lucide-react'

// The wheel is drawn as a dinner plate with one slice per meal category, so
// it stays readable however many meals there are. The full meal name is only
// shown on the reveal.

export const OTHER_CATEGORY = 'Other'

// Slice colors cycle through the diner palette. `icon` is the color drawn on top.
export const SLICE_COLORS = [
  { fill: '#C8412C', icon: '#FFF6E8' }, // tomato
  { fill: '#E9B23F', icon: '#2A211C' }, // mustard
  { fill: '#1E6B68', icon: '#FFF6E8' }, // teal
  { fill: '#F3DFB8', icon: '#A63322' }, // butter
]

const ICON_RULES: { match: RegExp; icon: LucideIcon }[] = [
  { match: /ital|pizza|pasta/i, icon: Pizza },
  { match: /asia|thai|chin|japan|korea|indian|curry|ramen/i, icon: Soup },
  { match: /mediterr|greek|salad|middle/i, icon: Salad },
  { match: /mexic|tex|spicy|latin/i, icon: Flame },
  { match: /quick|sandwich|lunch|deli/i, icon: Sandwich },
  { match: /americ|grill|bbq|burger|steak/i, icon: Beef },
  { match: /comfort|stew|casserole|slow/i, icon: CookingPot },
  { match: /fish|sea|sushi/i, icon: Fish },
  { match: /chicken|wing/i, icon: Drumstick },
  { match: /breakfast|brunch|egg/i, icon: Egg },
  { match: /dessert|sweet|bake/i, icon: Cookie },
  { match: /bread|french|pastry/i, icon: Croissant },
  { match: /veg|plant/i, icon: Carrot },
]

export function iconForCategory(category: string | null | undefined): LucideIcon {
  if (!category) return Utensils
  return ICON_RULES.find((r) => r.match.test(category))?.icon ?? Utensils
}

export interface PlateSlice {
  category: string
  icon: LucideIcon
  fill: string
  iconColor: string
}

const MIN_SLICES = 10
const MAX_SLICES = 16
const MAX_CATEGORIES = 8

/** Category a meal lands on: its own, or "Other" if it isn't on the plate. */
export function sliceCategoryFor(category: string | null | undefined, slices: PlateSlice[]): string {
  const name = category?.trim()
  if (name && slices.some((s) => s.category === name)) return name
  return OTHER_CATEGORY
}

/**
 * Builds the plate's slices from the meals' categories: the most common
 * categories (up to 8), everything else grouped as "Other", repeated around
 * the plate so it always has 10–16 slices.
 */
export function buildPlateSlices(categories: (string | null | undefined)[]): PlateSlice[] {
  const counts = new Map<string, number>()
  let hasOther = false
  for (const c of categories) {
    const name = c?.trim()
    if (!name) {
      hasOther = true
      continue
    }
    counts.set(name, (counts.get(name) ?? 0) + 1)
  }

  const sorted = Array.from(counts.entries())
    .sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]))
    .map(([name]) => name)

  let names = sorted.slice(0, MAX_CATEGORIES)
  if (sorted.length > MAX_CATEGORIES) hasOther = true
  if (hasOther || names.length === 0) names = [...names, OTHER_CATEGORY]

  const repeats = Math.max(1, Math.min(Math.ceil(MIN_SLICES / names.length), Math.floor(MAX_SLICES / names.length)))
  const order: string[] = []
  for (let r = 0; r < repeats; r++) order.push(...names)

  return order.map((category, i) => {
    let color = SLICE_COLORS[i % SLICE_COLORS.length]
    // Avoid the last slice matching the first one's color where they meet.
    if (i === order.length - 1 && i % SLICE_COLORS.length === 0 && order.length > 1) {
      color = SLICE_COLORS[2]
    }
    return {
      category,
      icon: category === OTHER_CATEGORY ? Utensils : iconForCategory(category),
      fill: color.fill,
      iconColor: color.icon,
    }
  })
}
