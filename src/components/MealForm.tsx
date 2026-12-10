'use client'

import { useState } from 'react'
import { X, Plus, Loader2 } from 'lucide-react'
import type { Meal, MealFormData } from '@/types'

interface MealFormProps {
  meal?: Meal | null
  onSave: (meal: Meal) => void
  onCancel: () => void
}

const CATEGORIES = [
  'Italian',
  'Asian',
  'American',
  'Mexican',
  'Mediterranean',
  'Quick Bites',
  'Comfort',
  'Other',
]

export default function MealForm({ meal, onSave, onCancel }: MealFormProps) {
  const isEditing = !!meal
  const existingTags: string[] = meal?.tags
    ? (() => { try { return JSON.parse(meal.tags) } catch { return [] } })()
    : []

  const [name, setName] = useState(meal?.name ?? '')
  const [category, setCategory] = useState(meal?.category ?? '')
  const [description, setDescription] = useState(meal?.description ?? '')
  const [tags, setTags] = useState<string[]>(existingTags)
  const [tagInput, setTagInput] = useState('')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const addTag = (raw: string) => {
    const t = raw.trim().toLowerCase().replace(/[^a-z0-9-]/g, '')
    if (t && !tags.includes(t)) setTags((prev) => [...prev, t])
    setTagInput('')
  }

  const removeTag = (tag: string) => setTags((prev) => prev.filter((t) => t !== tag))

  const handleTagKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Enter' || e.key === ',') {
      e.preventDefault()
      addTag(tagInput)
    } else if (e.key === 'Backspace' && !tagInput && tags.length > 0) {
      removeTag(tags[tags.length - 1])
    }
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setError(null)

    const trimmedName = name.trim()
    if (!trimmedName) {
      setError('Meal name is required')
      return
    }

    setLoading(true)
    try {
      const payload: MealFormData = {
        name: trimmedName,
        category: category || undefined,
        description: description || undefined,
        tags: tags.length > 0 ? tags : undefined,
      }

      const url = isEditing ? `/api/meals/${meal.id}` : '/api/meals'
      const method = isEditing ? 'PATCH' : 'POST'

      const res = await fetch(url, {
        method,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      })

      const data = await res.json()

      if (!res.ok) {
        setError(data.error ?? 'Something went wrong')
        return
      }

      onSave(data)
    } catch {
      setError('Network error. Please try again.')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div
      className="rounded-2xl overflow-hidden bg-paper border border-line shadow-card"
    >
      {/* Header */}
      <div
        className="flex items-center justify-between px-6 py-4 border-b border-line"
      >
        <h3 className="font-display font-semibold text-xl text-ink">
          {isEditing ? 'Edit Meal' : 'Add New Meal'}
        </h3>
        <button
          onClick={onCancel}
          aria-label="Close"
          className="w-11 h-11 -mr-2 flex items-center justify-center rounded-lg text-ink-soft hover:text-ink hover:bg-cream transition-colors"
        >
          <X size={18} />
        </button>
      </div>

      <form onSubmit={handleSubmit} className="p-6 space-y-4">
        {/* Name */}
        <div>
          <label className="block text-sm font-medium text-ink mb-2">
            Name <span className="text-tomato">*</span>
          </label>
          <input
            type="text"
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="e.g. Chicken Tikka Masala"
            className="input-dark"
            autoFocus
          />
        </div>

        {/* Category */}
        <div>
          <label className="block text-sm font-medium text-ink mb-2">
            Category
          </label>
          <select
            value={category}
            onChange={(e) => setCategory(e.target.value)}
            className="input-dark"
            style={{ appearance: 'none' }}
          >
            <option value="">— Select category —</option>
            {CATEGORIES.map((c) => (
              <option key={c} value={c}>
                {c}
              </option>
            ))}
          </select>
        </div>

        {/* Description */}
        <div>
          <label className="block text-sm font-medium text-ink mb-2">
            Description
          </label>
          <textarea
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            placeholder="Brief description of the meal..."
            rows={2}
            className="input-dark resize-none"
          />
        </div>

        {/* Tags */}
        <div>
          <label className="block text-sm font-medium text-ink mb-2">
            Tags
          </label>
          <div
            className="flex flex-wrap gap-2 p-2 min-h-[48px] rounded-xl bg-paper border border-line transition-colors focus-within:border-teal"
          >
            {tags.map((tag) => (
              <span
                key={tag}
                className="flex items-center gap-1 pl-3 pr-1 py-0.5 rounded-full text-sm font-medium bg-mustard-light text-ink"
              >
                {tag}
                <button
                  type="button"
                  onClick={() => removeTag(tag)}
                  aria-label={`Remove ${tag}`}
                  className="w-6 h-6 flex items-center justify-center rounded-full text-ink-soft hover:text-ink hover:bg-mustard/30"
                >
                  <X size={12} />
                </button>
              </span>
            ))}
            <input
              type="text"
              value={tagInput}
              onChange={(e) => setTagInput(e.target.value)}
              onKeyDown={handleTagKeyDown}
              onBlur={() => tagInput && addTag(tagInput)}
              placeholder={tags.length === 0 ? 'Type tag + Enter...' : ''}
              className="flex-1 min-w-[100px] bg-transparent outline-none text-base text-ink placeholder:text-ink-faint px-2"
            />
          </div>
          <p className="text-sm text-ink-faint mt-1">Press Enter or comma to add a tag</p>
        </div>

        {/* Error */}
        {error && (
          <div
            role="alert"
            className="px-4 py-3 rounded-xl text-base bg-tomato-light border border-tomato/30 text-tomato-dark"
          >
            {error}
          </div>
        )}

        {/* Actions */}
        <div className="flex gap-3 pt-2">
          <button
            type="button"
            onClick={onCancel}
            className="btn-secondary flex-1"
          >
            Cancel
          </button>
          <button
            type="submit"
            disabled={loading}
            className="btn-spin flex-1 !min-h-[48px] !text-base"
          >
            {loading ? (
              <>
                <Loader2 size={16} className="animate-spin" />
                Saving...
              </>
            ) : (
              <>
                <Plus size={16} />
                {isEditing ? 'Save Changes' : 'Add Meal'}
              </>
            )}
          </button>
        </div>
      </form>
    </div>
  )
}
