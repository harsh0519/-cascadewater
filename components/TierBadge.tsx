import type { TierLevel } from '@/types'
import { getTierStandard } from '@/lib/tier-standards'

export function TierBadge({ tier, showName = false }: { tier: TierLevel; showName?: boolean }) {
  const std = getTierStandard(tier)
  return (
    <span
      className="inline-flex items-center gap-1.5 rounded-md px-2 py-0.5 text-xs font-semibold ring-1 ring-inset"
      style={{
        backgroundColor: std.bgColor + '33',
        color: std.color,
        border: `1px solid ${std.color}40`,
      }}
    >
      <span
        className="h-1.5 w-1.5 rounded-full flex-shrink-0"
        style={{ backgroundColor: std.color }}
      />
      Tier {tier}{showName ? ` — ${std.name}` : ''}
    </span>
  )
}
