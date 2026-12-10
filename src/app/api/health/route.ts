import { NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'

// Hit once a day by the Vercel cron in vercel.json. A real query keeps the
// free-tier Supabase project from being paused for inactivity, and the same
// endpoint doubles as a quick "is the database reachable?" check.
export const dynamic = 'force-dynamic'

export async function GET() {
  try {
    const meals = await prisma.meal.count({ where: { deletedAt: null } })
    return NextResponse.json({ ok: true, meals, checkedAt: new Date().toISOString() })
  } catch (error) {
    console.error('[GET /api/health]', error)
    return NextResponse.json({ ok: false, error: 'Database unreachable' }, { status: 503 })
  }
}
