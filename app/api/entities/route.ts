import { NextRequest, NextResponse } from 'next/server'
import { getEntities, addEntity } from '@/lib/store'
import { classifySourceTier, classifyUserTier } from '@/lib/tier-standards'
import type { Entity } from '@/types'

export async function GET() {
  return NextResponse.json(getEntities())
}

export async function POST(req: NextRequest) {
  const body = await req.json() as Omit<Entity, 'id' | 'created_at'>

  // Auto-classify tier
  let tier = body.tier
  if (!tier) {
    if (body.type === 'source' && body.quality) {
      tier = classifySourceTier(body.quality)
    } else if (body.type === 'user' && body.end_use) {
      tier = classifyUserTier(body.end_use)
    }
  }

  const entity = addEntity({ ...body, tier })
  return NextResponse.json(entity, { status: 201 })
}
