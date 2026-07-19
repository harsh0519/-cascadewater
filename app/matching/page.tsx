'use client'
import React, { useEffect, useState } from 'react'
import { Zap, CheckCircle, AlertTriangle, Info } from 'lucide-react'
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card'
import { Skeleton } from '@/components/ui/skeleton'
import { Select } from '@/components/ui/select'
import { TierBadge } from '@/components/TierBadge'
import { TIER_STANDARDS } from '@/lib/tier-standards'
import { END_USE_LABEL } from '@/lib/tier-standards'
import { formatKLD } from '@/lib/utils'
import type { Entity, TierLevel } from '@/types'

export default function MatchingPage() {
  const [entities, setEntities] = useState<Entity[]>([])
  const [loading, setLoading] = useState(true)
  const [typeFilter, setTypeFilter] = useState('all')
  const [tierFilter, setTierFilter] = useState('all')

  useEffect(() => {
    fetch('/api/entities')
      .then(r => r.json())
      .then(d => { setEntities(d); setLoading(false) })
  }, [])

  const filtered = entities.filter(e => {
    const matchType = typeFilter === 'all' || e.type === typeFilter
    const matchTier = tierFilter === 'all' || String(e.tier) === tierFilter
    return matchType && matchTier
  })

  const directMatches = entities.filter(e => e.type === 'source' && e.tier && e.tier <= 2).length
  const totalSources = entities.filter(e => e.type === 'source').length
  const totalUsers = entities.filter(e => e.type === 'user').length

  return (
    <div className="p-8">
      <div className="mb-6">
        <h1 className="text-2xl font-bold text-gray-900">Quality–Demand Matching</h1>
        <p className="text-sm text-gray-500 mt-0.5">Classify sources and users by tier · identify treatment gaps</p>
      </div>

      {/* Tier standards reference */}
      <Card className="mb-6">
        <CardHeader>
          <CardTitle>Tier Standards Reference</CardTitle>
          <CardDescription>CPHEEO Manual / WHO 2006 — quality thresholds by cascade tier</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="overflow-x-auto">
            <table className="w-full text-xs">
              <thead>
                <tr className="border-b border-gray-200 text-gray-500 uppercase tracking-wider">
                  {['Tier', 'Name', 'BOD max (mg/L)', 'TSS max (mg/L)', 'Pathogen (MPN/100mL)', 'Salinity (ppm)', 'Suitable For'].map(h => (
                    <th key={h} className="px-3 py-2 text-left font-medium">{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {TIER_STANDARDS.map(std => (
                  <tr key={std.tier} className="hover:bg-gray-100/20 transition-colors">
                    <td className="px-3 py-2.5">
                      <TierBadge tier={std.tier as TierLevel} showName={false} />
                    </td>
                    <td className="px-3 py-2.5 font-medium text-gray-900">{std.name}</td>
                    <td className="px-3 py-2.5 font-mono text-gray-700">≤ {std.max_bod}</td>
                    <td className="px-3 py-2.5 font-mono text-gray-700">≤ {std.max_tss}</td>
                    <td className="px-3 py-2.5 font-mono text-gray-700">
                      {std.max_pathogen === 999999 ? 'n/a' : `≤ ${std.max_pathogen}`}
                    </td>
                    <td className="px-3 py-2.5 font-mono text-gray-700">
                      {std.max_salinity === 99999 ? 'any' : `≤ ${std.max_salinity}`}
                    </td>
                    <td className="px-3 py-2.5 text-gray-500">
                      {std.suitable_for.join(', ')}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </CardContent>
      </Card>

      {/* Summary */}
      <div className="grid grid-cols-3 gap-4 mb-6">
        <Card>
          <CardContent className="pt-4 flex items-center gap-3">
            <div className="h-9 w-9 rounded-lg bg-green-600/10 flex items-center justify-center flex-shrink-0">
              <CheckCircle className="h-5 w-5 text-green-600" />
            </div>
            <div>
              <p className="text-xl font-bold text-gray-900">{directMatches}</p>
              <p className="text-xs text-gray-500">Sources at Tier 1–2 (no treatment needed for flushing/below)</p>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="pt-4 flex items-center gap-3">
            <div className="h-9 w-9 rounded-lg bg-amber-600/10 flex items-center justify-center flex-shrink-0">
              <AlertTriangle className="h-5 w-5 text-amber-600" />
            </div>
            <div>
              <p className="text-xl font-bold text-gray-900">{totalSources}</p>
              <p className="text-xs text-gray-500">Total sources classified</p>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="pt-4 flex items-center gap-3">
            <div className="h-9 w-9 rounded-lg bg-blue-600/10 flex items-center justify-center flex-shrink-0">
              <Zap className="h-5 w-5 text-blue-600" />
            </div>
            <div>
              <p className="text-xl font-bold text-gray-900">{totalUsers}</p>
              <p className="text-xs text-gray-500">Users classified by tier requirement</p>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Entity tier table */}
      <Card>
        <CardHeader>
          <div className="flex items-center justify-between">
            <div>
              <CardTitle>Entity Tier Classification</CardTitle>
              <CardDescription>Auto-classified from quality parameters (sources) and end use (users)</CardDescription>
            </div>
            <div className="flex gap-2">
              <Select value={typeFilter} onChange={e => setTypeFilter(e.target.value)} className="w-32">
                <option value="all">All types</option>
                <option value="source">Sources</option>
                <option value="user">Users</option>
                <option value="discharger">Dischargers</option>
              </Select>
              <Select value={tierFilter} onChange={e => setTierFilter(e.target.value)} className="w-32">
                <option value="all">All tiers</option>
                {[1, 2, 3, 4, 5, 6].map(t => <option key={t} value={String(t)}>Tier {t}</option>)}
              </Select>
            </div>
          </div>
        </CardHeader>
        <CardContent>
          {loading ? (
            <div className="space-y-2">{Array.from({ length: 8 }).map((_, i) => <Skeleton key={i} className="h-12" />)}</div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b border-gray-200 text-xs text-gray-500 uppercase tracking-wider">
                    {['Entity', 'Type', 'Volume', 'Tier', 'BOD', 'TSS', 'Pathogen', 'End Use / Output', 'Status'].map(h => (
                      <th key={h} className="px-3 py-2 text-left font-medium">{h}</th>
                    ))}
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100">
                  {filtered.map(entity => {
                    const isSource = entity.type === 'source'
                    const gap = isSource && entity.quality && entity.tier
                      ? entity.tier > 2 ? 'gap' : 'ok'
                      : entity.type === 'user' && entity.tier && entity.tier <= 2 ? 'ok' : 'ok'

                    return (
                      <tr key={entity.id} className="hover:bg-gray-100/20 transition-colors">
                        <td className="px-3 py-2.5 font-medium text-gray-900">{entity.name}</td>
                        <td className="px-3 py-2.5 text-gray-500 capitalize text-xs">{entity.type}</td>
                        <td className="px-3 py-2.5 font-mono text-xs text-gray-700">{formatKLD(entity.volume_kld)}</td>
                        <td className="px-3 py-2.5">
                          {entity.tier ? <TierBadge tier={entity.tier as TierLevel} /> : <span className="text-gray-400 text-xs">—</span>}
                        </td>
                        <td className="px-3 py-2.5 font-mono text-xs text-gray-500">{entity.quality?.bod ?? '—'}</td>
                        <td className="px-3 py-2.5 font-mono text-xs text-gray-500">{entity.quality?.tss ?? '—'}</td>
                        <td className="px-3 py-2.5 font-mono text-xs text-gray-500">{entity.quality?.pathogen_count ?? '—'}</td>
                        <td className="px-3 py-2.5 text-xs text-gray-500">
                          {entity.end_use ? END_USE_LABEL[entity.end_use] : entity.type === 'source' ? 'Supplier' : '—'}
                        </td>
                        <td className="px-3 py-2.5">
                          {isSource && entity.tier ? (
                            entity.tier <= 3 ? (
                              <span className="flex items-center gap-1 text-xs text-green-600"><CheckCircle className="h-3 w-3" />Reusable</span>
                            ) : (
                              <span className="flex items-center gap-1 text-xs text-amber-600"><AlertTriangle className="h-3 w-3" />Upgrade needed</span>
                            )
                          ) : (
                            <span className="flex items-center gap-1 text-xs text-sky-600"><Info className="h-3 w-3" />User</span>
                          )}
                        </td>
                      </tr>
                    )
                  })}
                </tbody>
              </table>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  )
}
