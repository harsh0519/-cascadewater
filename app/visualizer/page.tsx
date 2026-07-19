'use client'
import React, { useEffect, useState, useCallback, useRef } from 'react'
import {
  ReactFlow,
  ReactFlowProvider,
  Background,
  Controls,
  MiniMap,
  useNodesState,
  useEdgesState,
  useReactFlow,
  BackgroundVariant,
  type Node,
  type Edge,
} from '@xyflow/react'
import '@xyflow/react/dist/style.css'
import { GitBranch, Download, RefreshCw, Info } from 'lucide-react'
import { Card, CardContent } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Skeleton } from '@/components/ui/skeleton'
import { TierBadge } from '@/components/TierBadge'
import { getTierStandard, TIER_STANDARDS } from '@/lib/tier-standards'
import { formatKLD } from '@/lib/utils'
import type { Entity, Match, TierLevel } from '@/types'

// ─── Custom node ─────────────────────────────────────────────────────────────
function TierNode({ data }: { data: { entity: Entity; tier: TierLevel } }) {
  const std = getTierStandard(data.tier)
  const size = Math.max(80, Math.min(160, 40 + Math.log(data.entity.volume_kld + 1) * 12))
  return (
    <div
      style={{
        width: size,
        border: `1.5px solid ${std.color}`,
        backgroundColor: std.bgColor + '22',
        borderRadius: 12,
        padding: '10px 8px',
        textAlign: 'center',
        backdropFilter: 'blur(4px)',
        boxShadow: `0 0 16px ${std.color}33`,
      }}
    >
      <div style={{ fontSize: 18, marginBottom: 2 }}>💧</div>
      <div style={{ fontSize: 10, fontWeight: 700, color: std.color, marginBottom: 3 }}>
        Tier {data.tier}
      </div>
      <div style={{ fontSize: 9, color: '#111827', fontWeight: 600, lineHeight: 1.3, marginBottom: 3 }}>
        {data.entity.name}
      </div>
      <div style={{ fontSize: 9, color: '#6b7280' }}>{formatKLD(data.entity.volume_kld)}/day</div>
    </div>
  )
}

const nodeTypes = { tierNode: TierNode }

// ─── Main visualizer inner component ─────────────────────────────────────────
function VisualizerInner() {
  const { fitView, toObject } = useReactFlow()
  const [nodes, setNodes, onNodesChange] = useNodesState<Node>([])
  const [edges, setEdges, onEdgesChange] = useEdgesState<Edge>([])
  const [loading, setLoading] = useState(true)
  const [selected, setSelected] = useState<{ type: 'node' | 'edge'; data: Node | Edge } | null>(null)
  const [entities, setEntities] = useState<Entity[]>([])
  const [matches, setMatches] = useState<Match[]>([])
  const flowRef = useRef<HTMLDivElement>(null)

  const buildGraph = useCallback((ents: Entity[], mats: Match[]) => {
    const LANE_WIDTH = 220
    const LANE_HEIGHT = 120
    const TIER_LANES: Record<TierLevel, number[]> = { 1: [], 2: [], 3: [], 4: [], 5: [], 6: [] }

    // Place entities in tier lanes
    ents.forEach(e => {
      const t = (e.tier ?? 3) as TierLevel
      TIER_LANES[t].push(1)
    })

    const tierCounts: Record<TierLevel, number> = { 1: 0, 2: 0, 3: 0, 4: 0, 5: 0, 6: 0 }
    const newNodes: Node[] = ents.map(e => {
      const t = (e.tier ?? 3) as TierLevel
      const col = tierCounts[t]++
      return {
        id: e.id,
        type: 'tierNode',
        position: { x: (t - 1) * LANE_WIDTH + 20, y: 60 + col * LANE_HEIGHT },
        data: { entity: e, tier: t },
      }
    })

    const newEdges: Edge[] = mats.map(m => ({
      id: m.id,
      source: m.source_id,
      target: m.user_id,
      animated: m.treatment_steps.length === 0,
      label: m.treatment_steps.length > 0 ? m.treatment_steps[0] : '✓ direct',
      style: { stroke: '#0d9488', strokeWidth: 1.5 },
      labelStyle: { fill: '#6b7280', fontSize: 9 },
      labelBgStyle: { fill: '#ffffff' },
      data: { match: m },
    }))

    setNodes(newNodes)
    setEdges(newEdges)
    setTimeout(() => fitView({ padding: 0.1 }), 100)
  }, [fitView, setNodes, setEdges])

  useEffect(() => {
    setLoading(true)
    Promise.all([fetch('/api/entities').then(r => r.json()), fetch('/api/matches?radius=5').then(r => r.json())])
      .then(([ents, mats]) => {
        setEntities(ents)
        setMatches(mats)
        buildGraph(ents, mats)
        setLoading(false)
      })
  }, [buildGraph])

  function handleExportPng() {
    const canvas = document.querySelector('.react-flow__renderer canvas') as HTMLCanvasElement
    if (canvas) {
      const link = document.createElement('a')
      link.download = 'cascade-diagram.png'
      link.href = canvas.toDataURL()
      link.click()
    } else {
      // Fallback: capture the container with html2canvas
      import('html2canvas').then(({ default: html2canvas }) => {
        if (!flowRef.current) return
        html2canvas(flowRef.current, { backgroundColor: '#ffffff' }).then(c => {
          const link = document.createElement('a')
          link.download = 'cascade-diagram.png'
          link.href = c.toDataURL()
          link.click()
        })
      })
    }
  }

  const selectedEntity = selected?.type === 'node'
    ? entities.find(e => e.id === (selected.data as Node).id)
    : null
  const selectedMatch = selected?.type === 'edge'
    ? matches.find(m => m.id === (selected.data as Edge).id)
    : null

  return (
    <div className="p-6 space-y-4" style={{ height: 'calc(100vh - 0px)' }}>
      {/* Header */}
      <div className="flex items-start justify-between shrink-0">
        <div>
          <h1 className="text-2xl font-bold text-gray-900 flex items-center gap-2">
            <GitBranch className="h-6 w-6 text-teal-700" />
            Cascade Design Visualizer
          </h1>
          <p className="text-gray-500 mt-1 text-sm">Interactive flow diagram — drag nodes to reassign, click for details.</p>
        </div>
        <div className="flex gap-2">
          <Button
            variant="outline"
            size="sm"
            onClick={() => buildGraph(entities, matches)}
            disabled={loading}
          >
            <RefreshCw className="h-4 w-4 mr-1.5" />
            Auto Layout
          </Button>
          <Button
            variant="outline"
            size="sm"
            onClick={handleExportPng}
          >
            <Download className="h-4 w-4 mr-1.5" />
            Export PNG
          </Button>
        </div>
      </div>

      {/* Tier lane labels */}
      <div className="grid grid-cols-6 gap-1 shrink-0">
        {TIER_STANDARDS.map(std => (
          <div
            key={std.tier}
            className="rounded-lg px-3 py-1.5 text-center border"
            style={{ borderColor: std.color + '44', backgroundColor: std.bgColor + '11' }}
          >
            <p className="text-[10px] font-bold" style={{ color: std.color }}>Tier {std.tier}</p>
            <p className="text-[9px] text-gray-500">{std.name}</p>
          </div>
        ))}
      </div>

      {/* Main content */}
      <div className="flex gap-4" style={{ height: 'calc(100vh - 220px)' }}>
        {loading ? (
          <Skeleton className="flex-1 rounded-xl" />
        ) : (
          <div ref={flowRef} className="flex-1 rounded-xl border border-gray-200 overflow-hidden">
            <ReactFlow
              nodes={nodes}
              edges={edges}
              onNodesChange={onNodesChange}
              onEdgesChange={onEdgesChange}
              nodeTypes={nodeTypes}
              onNodeClick={(_, node) => setSelected({ type: 'node', data: node })}
              onEdgeClick={(_, edge) => setSelected({ type: 'edge', data: edge })}
              fitView
              minZoom={0.2}
              maxZoom={2}
              colorMode="light"
            >
              <Background variant={BackgroundVariant.Dots} gap={20} size={1} color="#e5e7eb" />
              <Controls />
              <MiniMap
                nodeColor={n => {
                  const tier = (n.data as { tier: TierLevel })?.tier
                  return tier ? getTierStandard(tier).color : '#0d9488'
                }}
                style={{ backgroundColor: '#ffffff', border: '1px solid #e5e7eb' }}
              />
            </ReactFlow>
          </div>
        )}

        {/* Side panel */}
        {selected && (
          <div className="w-64 shrink-0 space-y-3">
            <Card>
              <CardContent className="pt-4 pb-4">
                <h3 className="text-sm font-semibold text-gray-800 flex items-center gap-2 mb-3">
                  <Info className="h-4 w-4 text-teal-700" />
                  {selected.type === 'node' ? 'Entity Details' : 'Match Details'}
                </h3>
                {selectedEntity && (
                  <div className="space-y-2 text-xs text-gray-500">
                    <p className="text-gray-800 font-semibold">{selectedEntity.name}</p>
                    <p className="capitalize">{selectedEntity.type} · {selectedEntity.subtype?.replace(/_/g, ' ')}</p>
                    <p>Volume: <span className="text-gray-800">{formatKLD(selectedEntity.volume_kld)}/day</span></p>
                    {selectedEntity.tier && <TierBadge tier={selectedEntity.tier} showName />}
                    {selectedEntity.quality && (
                      <div className="mt-2 space-y-1 bg-gray-50 rounded-lg p-2">
                        <p className="text-gray-500 text-[10px] font-semibold uppercase tracking-wider">Quality</p>
                        <p>BOD: <span className="text-gray-800">{selectedEntity.quality.bod} mg/L</span></p>
                        <p>TSS: <span className="text-gray-800">{selectedEntity.quality.tss} mg/L</span></p>
                        <p>Pathogen: <span className="text-gray-800">{selectedEntity.quality.pathogen_count} MPN/100mL</span></p>
                        <p>TDS: <span className="text-gray-800">{selectedEntity.quality.salinity} ppm</span></p>
                      </div>
                    )}
                  </div>
                )}
                {selectedMatch && (
                  <div className="space-y-2 text-xs text-gray-500">
                    <p className="text-gray-800 font-semibold">
                      {entities.find(e => e.id === selectedMatch.source_id)?.name} →{' '}
                      {entities.find(e => e.id === selectedMatch.user_id)?.name}
                    </p>
                    <p>Distance: <span className="text-gray-800">{selectedMatch.distance_km.toFixed(2)} km</span></p>
                    <p>Volume match: <span className="text-gray-800">{Math.round(selectedMatch.volume_match_pct)}%</span></p>
                    <p>Treatment gap: <span className="text-gray-800">{Math.round(selectedMatch.treatment_gap * 100)}%</span></p>
                    <div className="mt-2">
                      <p className="text-gray-500 text-[10px] font-semibold uppercase tracking-wider mb-1">Treatment Steps</p>
                      {selectedMatch.treatment_steps.length === 0 ? (
                        <span className="text-green-600">✓ Direct reuse</span>
                      ) : (
                        selectedMatch.treatment_steps.map((s, i) => (
                          <div key={i} className="text-amber-600">{i + 1}. {s}</div>
                        ))
                      )}
                    </div>
                  </div>
                )}
                <button
                  onClick={() => setSelected(null)}
                  className="mt-3 text-xs text-gray-500 hover:text-gray-700"
                >
                  Close ×
                </button>
              </CardContent>
            </Card>
          </div>
        )}
      </div>
    </div>
  )
}

export default function VisualizerPage() {
  return (
    <ReactFlowProvider>
      <VisualizerInner />
    </ReactFlowProvider>
  )
}
