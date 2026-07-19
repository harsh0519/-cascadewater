import { NextRequest, NextResponse } from 'next/server'
import { getMatches, recomputeMatches } from '@/lib/store'

export async function GET(req: NextRequest) {
  const { searchParams } = new URL(req.url)
  const radius = parseFloat(searchParams.get('radius') ?? '2')
  const recompute = searchParams.get('recompute') === 'true'

  const matches = recompute ? recomputeMatches(radius) : getMatches(radius)
  return NextResponse.json(matches)
}
