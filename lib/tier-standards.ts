import type { TierStandard, TierLevel, WaterQuality, UserEndUse } from '@/types'

export const TIER_STANDARDS: TierStandard[] = [
  {
    tier: 1,
    name: 'Potable',
    description: 'Drinking water quality — meets IS:10500 / WHO standards',
    max_bod: 2,
    max_tss: 5,
    max_pathogen: 0,
    max_salinity: 500,
    suitable_for: ['drinking'],
    color: '#1D4ED8',
    bgColor: '#EFF6FF',
    textColor: '#1D4ED8',
  },
  {
    tier: 2,
    name: 'Non-Potable High',
    description: 'Food-grade reuse — flushing, food processing, hospitals',
    max_bod: 10,
    max_tss: 20,
    max_pathogen: 10,
    max_salinity: 1000,
    suitable_for: ['drinking', 'flushing'],
    color: '#0284C7',
    bgColor: '#F0F9FF',
    textColor: '#0284C7',
  },
  {
    tier: 3,
    name: 'Non-Potable Medium',
    description: 'Industrial reuse — cooling towers, process water',
    max_bod: 30,
    max_tss: 50,
    max_pathogen: 100,
    max_salinity: 2000,
    suitable_for: ['drinking', 'flushing', 'cooling'],
    color: '#0D9488',
    bgColor: '#F0FDFA',
    textColor: '#0D9488',
  },
  {
    tier: 4,
    name: 'Unrestricted Irrigation',
    description: 'Parks, agriculture, landscaping — WHO Class A',
    max_bod: 100,
    max_tss: 100,
    max_pathogen: 1000,
    max_salinity: 2000,
    suitable_for: ['drinking', 'flushing', 'cooling', 'irrigation'],
    color: '#16A34A',
    bgColor: '#F0FDF4',
    textColor: '#16A34A',
  },
  {
    tier: 5,
    name: 'Restricted Reuse',
    description: 'Restricted irrigation, groundwater recharge, dust suppression',
    max_bod: 300,
    max_tss: 200,
    max_pathogen: 10000,
    max_salinity: 3000,
    suitable_for: ['drinking', 'flushing', 'cooling', 'irrigation', 'recharge'],
    color: '#CA8A04',
    bgColor: '#FEFCE8',
    textColor: '#CA8A04',
  },
  {
    tier: 6,
    name: 'Environmental Discharge',
    description: 'Surface water discharge — CPCB standards for inland waters',
    max_bod: 30,
    max_tss: 100,
    max_pathogen: 999999,
    max_salinity: 99999,
    suitable_for: ['drinking', 'flushing', 'cooling', 'irrigation', 'recharge', 'discharge'],
    color: '#9A3412',
    bgColor: '#FFF7ED',
    textColor: '#9A3412',
  },
]

export function getTierStandard(tier: TierLevel): TierStandard {
  return TIER_STANDARDS[tier - 1]
}

export function classifySourceTier(quality: WaterQuality): TierLevel {
  for (const std of TIER_STANDARDS) {
    if (
      quality.bod <= std.max_bod &&
      quality.tss <= std.max_tss &&
      quality.pathogen_count <= std.max_pathogen &&
      quality.salinity <= std.max_salinity
    ) {
      return std.tier as TierLevel
    }
  }
  return 6
}

export function classifyUserTier(endUse: UserEndUse): TierLevel {
  const map: Record<UserEndUse, TierLevel> = {
    drinking: 1,
    flushing: 2,
    cooling: 3,
    irrigation: 4,
    recharge: 5,
    discharge: 6,
  }
  return map[endUse]
}

export const END_USE_LABEL: Record<UserEndUse, string> = {
  drinking: 'Drinking / Potable',
  flushing: 'Toilet Flushing',
  cooling: 'Cooling / Industrial',
  irrigation: 'Irrigation / Landscape',
  recharge: 'Groundwater Recharge',
  discharge: 'Environmental Discharge',
}
