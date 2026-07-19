'use client'
import React, { useEffect, useState, useCallback } from 'react'
import { Network, RefreshCw, ArrowRight, Zap, MapPin, Droplets, ChevronUp, ChevronDown } from 'lucide-react'
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Skeleton } from '@/components/ui/skeleton'
import { Slider } from '@/components/ui/slider'
import { TierBadge } from '@/components/TierBadge'
import { formatKLD, formatDistance, estimateSavings } from '@/lib/utils'
import type { Match, Entity } from '@/types'

type SortKey = 'distance' | 'volume' | 'gap'

export default function SymbiosisPage() {
  const [matches, setMatches] = useState<Match[]>([])
  const [entities, setEntities] = useState<Entity[]>([])
  const [loading, setLoading] = useState(true)
  const [radius, setRadius] = useState([2])
  const [sortKey, setSortKey] = useState<SortKey>('distance')
  const [mapReady, setMapReady] = useState(false)
  const mapRef = React.useRef<HTMLDivElement>(null)
  const leafletMap = React.useRef<import('leaflet').Map | null>(null)
  const layerGroup = React.useRef<import('leaflet').LayerGroup | null>(null)

  const fetchMatches = useCallback(async (r: number, recompute = false) => {
    setLoading(true)
    const [mRes, eRes] = await Promise.all([
      fetch(`/api/matches?radius=${r}&recompute=${recompute}`),
      fetch('/api/entities'),
    ])
    const [m, e] = await Promise.all([mRes.json(), eRes.json()])
    setMatches(m)
    setEntities(e)
    setLoading(false)
  }, [])

  useEffect(() => { fetchMatches(2) }, [fetchMatches])

  // Map setup
  useEffect(() => {
    let mounted = true
    ;(async () => {
      const L = await import('leaflet')
      await import('leaflet/dist/leaflet.css')
      if (!mounted || !mapRef.current || leafletMap.current) return
      const map = L.map(mapRef.current, { center: [13.032, 77.522], zoom: 13 })
      L.tileLayer('https://{s}.basemaps.cartocdn.com/light_all/{z}/{x}/{y}{r}.png', {
        attribution: '© OpenStreetMap © CARTO', subdomains: 'abcd', maxZoom: 19,
      }).addTo(map)
      leafletMap.current = map
      layerGroup.current = L.layerGroup().addTo(map)
      setMapReady(true)
    })()
    return () => { mounted = false }
  }, [])

  // Draw entities + match lines
  useEffect(() => {
    if (!mapReady || !leafletMap.current || !layerGroup.current) return
    ;(async () => {
      const L = await import('leaflet')
      layerGroup.current!.clearLayers()
      const entityMap = new Map(entities.map(e => [e.id, e]))

      // Draw entities
      entities.forEach(entity => {
        const color = entity.type === 'source' ? '#0D9488' : entity.type === 'user' ? '#1D4ED8' : '#9A3412'
        L.circleMarker([entity.lat, entity.lng], {
          radius: Math.max(6, Math.min(16, Math.log(entity.volume_kld + 1) * 2)),
          fillColor: color, color: color, weight: 2, opacity: 0.9, fillOpacity: 0.5,
        }).bindTooltip(entity.name, { direction: 'top', className: 'leaflet-tooltip' })
         .addTo(layerGroup.current!)
      })

      // Draw match lines
      matches.forEach((match, idx) => {
        const src = entityMap.get(match.source_id)
        const usr = entityMap.get(match.user_id)
        if (!src || !usr) return
        const hue = `hsl(${(idx * 47) % 360}, 70%, 45%)`
        L.polyline([[src.lat, src.lng], [usr.lat, usr.lng]], {
          color: hue, weight: 2, opacity: 0.7, dashArray: '4 4',
        }).bindTooltip(`${src.name} → ${usr.name} (${formatDistance(match.distance_km)})`)
         .addTo(layerGroup.current!)
      })
    })()
  }, [mapReady, entities, matches])

  const sorted = [...matches].sort((a, b) => {
    if (sortKey === 'distance') return a.distance_km - b.distance_km
    if (sortKey === 'volume') return b.volume_match_pct - a.volume_match_pct
    return a.treatment_gap - b.treatment_gap
  })

  const totalKLD = matches.reduce((sum, m) => {
    const src = entities.find(e => e.id === m.source_id)
    return sum + (src ? Math.min(src.volume_kld, (entities.find(e => e.id === m.user_id)?.volume_kld ?? 0)) : 0)
  }, 0)

  const savings = estimateSavings(totalKLD)

  return (
    <div className="p-6 space-y-6">
      {/* Header */}
      <div className="flex items-start justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-900 flex items-center gap-2">
            <Network className="h-6 w-6 text-teal-700" />
            Industrial Symbiosis
          </h1>
          <p className="text-gray-500 mt-1 text-sm">Proximity-based cascade matching — find ideal source→user pairs in your pilot zone.</p>
        </div>
        <Button
          onClick={() => fetchMatches(radius[0], true)}
          disabled={loading}
          className="flex items-center gap-2"
        >
          <RefreshCw className={`h-4 w-4 ${loading ? 'animate-spin' : ''}`} />
          Recompute
        </Button>
      </div>

      {/* Controls */}
      <Card>
        <CardContent className="pt-5">
          <div className="flex items-center gap-6 flex-wrap">
            <div className="flex-1 min-w-[200px]">
              <label className="text-xs text-gray-500 mb-2 block">Search Radius: <span className="text-teal-700 font-semibold">{radius[0]} km</span></label>
              <Slider
                value={radius}
                onValueChange={setRadius}
                min={0.5}
                max={10}
                step={0.5}
              />
            </div>
            <div className="flex gap-2">
              <span className="text-xs text-gray-500 self-center">Sort by:</span>
              {(['distance', 'volume', 'gap'] as SortKey[]).map(k => (
                <button
                  key={k}
                  onClick={() => setSortKey(k)}
                  className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-colors ${
                    sortKey === k
                      ? 'bg-teal-700 text-white'
                      : 'bg-gray-100 text-gray-500 hover:bg-gray-200'
                  }`}
                >
                  {k === 'distance' ? 'Distance' : k === 'volume' ? 'Volume Fit' : 'Treatment Gap'}
                </button>
              ))}
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Summary bar */}
      {!loading && (
        <div className="grid grid-cols-3 gap-4">
          <Card>
            <CardContent className="pt-4 pb-4 flex items-center gap-3">
              <Network className="h-8 w-8 text-teal-700 shrink-0" />
              <div>
                <p className="text-2xl font-bold text-gray-900">{matches.length}</p>
                <p className="text-xs text-gray-500">Matches Found</p>
              </div>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="pt-4 pb-4 flex items-center gap-3">
              <Droplets className="h-8 w-8 text-blue-600 shrink-0" />
              <div>
                <p className="text-2xl font-bold text-gray-900">{formatKLD(totalKLD)}</p>
                <p className="text-xs text-gray-500">Matchable Volume/Day</p>
              </div>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="pt-4 pb-4 flex items-center gap-3">
              <Zap className="h-8 w-8 text-green-600 shrink-0" />
              <div>
                <p className="text-2xl font-bold text-gray-900">₹{(savings.costSaved / 100000).toFixed(1)}L</p>
                <p className="text-xs text-gray-500">Est. Annual Savings</p>
              </div>
            </CardContent>
          </Card>
        </div>
      )}

      {/* Main content: list + map */}
      <div className="grid grid-cols-2 gap-6">
        {/* Match list */}
        <div className="space-y-3">
          <h2 className="text-sm font-semibold text-gray-700">Ranked Matches</h2>
          {loading ? (
            Array.from({ length: 5 }).map((_, i) => (
              <Skeleton key={i} className="h-32 w-full" />
            ))
          ) : sorted.length === 0 ? (
            <div className="rounded-xl border border-gray-200 p-8 text-center text-gray-500">
              <Network className="h-10 w-10 mx-auto mb-3 opacity-30" />
              <p className="text-sm">No matches within {radius[0]}km. Try increasing the radius.</p>
            </div>
          ) : (
            sorted.map((match, i) => {
              const src = entities.find(e => e.id === match.source_id)
              const usr = entities.find(e => e.id === match.user_id)
              if (!src || !usr) return null
              return (
                <MatchCard key={match.id} match={match} source={src} user={usr} rank={i + 1} />
              )
            })
          )}
        </div>

        {/* Map */}
        <div className="space-y-3">
          <h2 className="text-sm font-semibold text-gray-700">Spatial View</h2>
          <div className="relative rounded-xl overflow-hidden border border-gray-200" style={{ height: 520 }}>
            <div ref={mapRef} style={{ height: '100%', width: '100%' }} />
            <div className="absolute bottom-4 left-4 z-[1000] flex gap-2">
              {[
                { type: 'source', label: 'Source', color: '#0D9488' },
                { type: 'user', label: 'User', color: '#1D4ED8' },
              ].map(({ label, color }) => (
                <div key={label} className="flex items-center gap-1.5 rounded-lg bg-white px-2.5 py-1.5 text-xs text-gray-700 border border-gray-300">
                  <div className="h-2 w-2 rounded-full" style={{ backgroundColor: color }} />
                  {label}
                </div>
              ))}
            </div>
          </div>
          <p className="text-xs text-gray-500">Dashed lines = matched source→user pairs. Click any line for details.</p>
        </div>
      </div>
    </div>
  )
}

function MatchCard({ match, source, user, rank }: { match: Match; source: Entity; user: Entity; rank: number }) {
  const [expanded, setExpanded] = useState(false)
  const gapPct = Math.round(match.treatment_gap * 100)

  return (
    <div className="rounded-xl border border-gray-200 bg-white p-4 hover:border-gray-300 transition-colors">
      <div className="flex items-start justify-between gap-3">
        <div className="flex items-center gap-2 min-w-0">
          <span className="text-xs font-mono text-gray-500 shrink-0">#{rank}</span>
          <div className="min-w-0">
            <div className="flex items-center gap-1.5 text-sm font-medium text-gray-800 flex-wrap">
              <span className="truncate max-w-[120px]">{source.name}</span>
              <ArrowRight className="h-3 w-3 text-teal-500 shrink-0" />
              <span className="truncate max-w-[120px]">{user.name}</span>
            </div>
            <div className="flex items-center gap-3 mt-1">
              {source.tier && <TierBadge tier={source.tier} />}
              <span className="text-xs text-gray-500">→</span>
              {user.tier && <TierBadge tier={user.tier} />}
            </div>
          </div>
        </div>
        <button onClick={() => setExpanded(!expanded)} className="shrink-0 text-gray-500 hover:text-gray-700 p-1">
          {expanded ? <ChevronUp className="h-4 w-4" /> : <ChevronDown className="h-4 w-4" />}
        </button>
      </div>

      <div className="grid grid-cols-3 gap-3 mt-3">
        <Metric label="Distance" value={formatDistance(match.distance_km)} icon={<MapPin className="h-3 w-3" />} />
        <Metric label="Volume Fit" value={`${Math.round(match.volume_match_pct)}%`} icon={<Droplets className="h-3 w-3" />} />
        <Metric label="Treatment Gap" value={`${gapPct}%`} icon={<Zap className="h-3 w-3" />} color={gapPct < 20 ? 'green' : gapPct < 60 ? 'yellow' : 'red'} />
      </div>

      {expanded && (
        <div className="mt-3 pt-3 border-t border-gray-200 space-y-2">
          <div>
            <p className="text-xs text-gray-500 mb-1">Treatment steps needed:</p>
            {match.treatment_steps.length === 0 ? (
              <span className="text-xs text-green-600 font-medium">✓ Direct reuse — no treatment required</span>
            ) : (
              <div className="flex flex-wrap gap-1.5">
                {match.treatment_steps.map((step, i) => (
                  <span key={i} className="text-xs bg-amber-600/10 text-amber-700 border border-amber-600/30 rounded px-2 py-0.5">{step}</span>
                ))}
              </div>
            )}
          </div>
          <div className="flex gap-4 text-xs text-gray-500">
            <span>Source: <span className="text-gray-800 font-medium">{formatKLD(source.volume_kld)}/day</span></span>
            <span>User needs: <span className="text-gray-800 font-medium">{formatKLD(user.volume_kld)}/day</span></span>
          </div>
        </div>
      )}
    </div>
  )
}

function Metric({ label, value, icon, color = 'default' }: { label: string; value: string; icon: React.ReactNode; color?: string }) {
  const textColor = color === 'green' ? 'text-green-600' : color === 'yellow' ? 'text-yellow-600' : color === 'red' ? 'text-red-600' : 'text-teal-700'
  return (
    <div className="bg-gray-50 rounded-lg p-2">
      <div className={`flex items-center gap-1 text-xs mb-0.5 ${textColor}`}>
        {icon}
        <span>{value}</span>
      </div>
      <p className="text-[10px] text-gray-500">{label}</p>
    </div>
  )
}
