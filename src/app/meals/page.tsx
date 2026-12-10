import Link from 'next/link'
import { ArrowLeft } from 'lucide-react'
import MealManager from '@/components/MealManager'

export const dynamic = 'force-dynamic'

export default function MealsPage() {
  return (
    <div className="w-full max-w-2xl mx-auto px-4 sm:px-6 pb-8">
      <header className="flex items-center justify-between h-14">
        <Link href="/" className="font-display italic text-2xl font-semibold text-tomato">
          MealSpin
        </Link>
        <Link href="/" className="btn-secondary !min-h-[44px] !px-4 !text-base">
          <ArrowLeft size={18} className="text-teal" />
          Back to spin
        </Link>
      </header>

      <div className="pt-2 pb-6">
        <h1 className="font-display font-semibold text-ink leading-tight text-[2rem]">The menu</h1>
        <p className="text-base text-ink-soft mt-1">Add, edit, or take meals off the wheel.</p>
      </div>

      <MealManager />
    </div>
  )
}
