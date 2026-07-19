import type { Entity, Match, TierLevel } from '@/types'
import { classifySourceTier, classifyUserTier } from './tier-standards'

export function haversineDistance(lat1: number, lng1: number, lat2: number, lng2: number): number {
  const R = 6371
  const dLat = ((lat2 - lat1) * Math.PI) / 180
  const dLng = ((lng2 - lng1) * Math.PI) / 180
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos((lat1 * Math.PI) / 180) *
      Math.cos((lat2 * Math.PI) / 180) *
      Math.sin(dLng / 2) ** 2
  return R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a))
}

export function treatmentStepsNeeded(sourceTier: TierLevel, targetTier: TierLevel): string[] {
  if (sourceTier <= targetTier) return []
  const gap = sourceTier - targetTier
  const steps: string[] = []
  if (gap >= 3) steps.push('Secondary Treatment (ASP)')
  if (gap >= 2) steps.push('Tertiary Filtration')
  if (targetTier === 1) steps.push('RO / Advanced Treatment')
  else if (targetTier === 2) steps.push('Chlorination', 'Coagulation-Flocculation')
  else if (targetTier === 3) steps.push('Polishing Filter', 'UV Disinfection')
  else if (targetTier === 4) steps.push('Chlorination')
  else if (targetTier === 5) steps.push('Settling Pond')
  return steps
}

export function computeMatches(entities: Entity[], radiusKm: number): Match[] {
  const sources = entities.filter(e => e.type === 'source' && e.quality)
  const users = entities.filter(e => e.type === 'user' && e.end_use)

  const matches: Match[] = []

  for (const source of sources) {
    const sourceTier = source.quality
      ? classifySourceTier(source.quality)
      : (source.tier ?? 6)

    for (const user of users) {
      const dist = haversineDistance(source.lat, source.lng, user.lat, user.lng)
      if (dist > radiusKm) continue

      const userTier = user.end_use ? classifyUserTier(user.end_use) : (user.tier ?? 1)

      // Source can serve user only if source tier ≤ user's required tier (lower tier = higher quality)
      if (sourceTier > userTier + 2) continue // too big a gap to bridge cheaply

      const volumeMatch = Math.min(source.volume_kld, user.volume_kld)
      const volumeMatchPct = Math.round((volumeMatch / user.volume_kld) * 100)
      const gap = Math.max(0, sourceTier - userTier)
      const steps = treatmentStepsNeeded(sourceTier as TierLevel, userTier as TierLevel)

      matches.push({
        id: `${source.id}-${user.id}`,
        source_id: source.id,
        user_id: user.id,
        distance_km: Math.round(dist * 100) / 100,
        volume_match_pct: volumeMatchPct,
        treatment_gap: gap / 5,
        treatment_steps: steps,
        source,
        user,
      })
    }
  }

  // Sort: distance asc, then volume match desc
  return matches.sort((a, b) => a.distance_km - b.distance_km || b.volume_match_pct - a.volume_match_pct)
}
