import { clsx, type ClassValue } from 'clsx'
import { twMerge } from 'tailwind-merge'
import type { TierLevel } from '@/types'

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs))
}

export function formatKLD(value: number): string {
  if (value >= 1000) return `${(value / 1000).toFixed(1)}MLD`
  return `${value} KLD`
}

export function formatDistance(km: number): string {
  if (km < 1) return `${Math.round(km * 1000)}m`
  return `${km.toFixed(1)}km`
}

export function tierColor(tier: TierLevel): string {
  const colors: Record<TierLevel, string> = {
    1: '#1D4ED8',
    2: '#0284C7',
    3: '#0D9488',
    4: '#16A34A',
    5: '#CA8A04',
    6: '#9A3412',
  }
  return colors[tier]
}

export function tierBgColor(tier: TierLevel): string {
  const colors: Record<TierLevel, string> = {
    1: '#EFF6FF',
    2: '#F0F9FF',
    3: '#F0FDFA',
    4: '#F0FDF4',
    5: '#FEFCE8',
    6: '#FFF7ED',
  }
  return colors[tier]
}

export function tierLabel(tier: TierLevel): string {
  const labels: Record<TierLevel, string> = {
    1: 'Tier 1 — Potable',
    2: 'Tier 2 — Non-Potable High',
    3: 'Tier 3 — Non-Potable Med',
    4: 'Tier 4 — Unrestricted Irrig.',
    5: 'Tier 5 — Restricted Reuse',
    6: 'Tier 6 — Env. Discharge',
  }
  return labels[tier]
}

export function entityTypeColor(type: string): string {
  if (type === 'source') return '#0D9488'
  if (type === 'user') return '#1D4ED8'
  return '#9A3412'
}

export function estimateSavings(matchedKLD: number): {
  litersSaved: number
  costSaved: number
  co2Avoided: number
} {
  const annualKL = matchedKLD * 365
  return {
    litersSaved: annualKL * 1000,
    costSaved: annualKL * 45, // ₹45/KL average freshwater cost
    co2Avoided: annualKL * 0.3, // 0.3 kg CO2 per KL treatment/pumping
  }
}
