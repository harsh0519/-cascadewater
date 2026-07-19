'use client'
import React, { useEffect, useState, useRef } from 'react'
import { FileText, Download, Edit3, Save, Eye, EyeOff, TrendingUp, Droplets, Leaf } from 'lucide-react'
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Skeleton } from '@/components/ui/skeleton'
import { Tabs, TabsList, TabsTrigger, TabsContent } from '@/components/ui/tabs'
import { Textarea } from '@/components/ui/textarea'
import { TierBadge } from '@/components/TierBadge'
import { TIER_STANDARDS } from '@/lib/tier-standards'
import { formatKLD, estimateSavings } from '@/lib/utils'
import type { Entity, Match, Stats } from '@/types'

const DEFAULT_POLICY = `# Reuse Policy Guidelines

## Cascading Water Use Framework

This platform implements the **6-tier cascading water reuse framework** based on CPHEEO Manual on Water Supply and Treatment (MoUD, GoI) and WHO Sanitation Safety Planning guidelines.

### Tier Classification

| Tier | Name | Primary Use | BOD (mg/L) | TSS (mg/L) | Pathogen (MPN/100mL) |
|------|------|-------------|------------|------------|----------------------|
| T1 | Potable | Drinking / Cooking | ≤ 2 | ≤ 5 | 0 (ND) |
| T2 | Non-Potable High | Flushing / Food Processing | ≤ 10 | ≤ 20 | ≤ 10 |
| T3 | Non-Potable Medium | Cooling / Industrial | ≤ 30 | ≤ 50 | ≤ 100 |
| T4 | Unrestricted Irrigation | Parks / Agriculture | ≤ 100 | ≤ 100 | ≤ 1,000 |
| T5 | Restricted Reuse | Groundwater Recharge | ≤ 300 | ≤ 200 | ≤ 10,000 |
| T6 | Environmental Discharge | Surface Discharge | ≤ 30 | ≤ 100 | — |

### Standards Referenced
- **CPHEEO Manual on Sewerage and Sewage Treatment** (MoUD, 2013)
- **WHO Guidelines for the Safe Use of Wastewater, Excreta and Greywater** (2006)
- **IS 2490:1981** — Tolerance limits for industrial effluents discharged into surface water
- **National Green Tribunal** (NGT) directives on Zero Liquid Discharge for industries

### Key Principles
1. **Fitness for Purpose**: Water quality must meet the minimum requirement of the end use — not necessarily potable quality.
2. **Proximity Priority**: Shorter distances reduce pumping costs and transmission losses.
3. **Treatment Economy**: Matching source quality as closely as possible to end-use requirements minimises treatment costs.
4. **Cascade Efficiency**: Each unit of water is reused at the highest possible tier before stepping down.

### Regulatory Framework (India)
- CPCB/SPCB effluent standards apply at all discharge points
- STP operators must maintain Tier 3 minimum for unrestricted industrial reuse
- Municipal STPs designated for reuse must achieve Tier 2 under AMRUT 2.0 norms

> *This tool is for planning and decision support only. All actual reuse schemes must obtain regulatory clearance from the relevant State Pollution Control Board.*`

export default function ReportsPage() {
  const [entities, setEntities] = useState<Entity[]>([])
  const [matches, setMatches] = useState<Match[]>([])
  const [stats, setStats] = useState<Stats | null>(null)
  const [loading, setLoading] = useState(true)
  const [generating, setGenerating] = useState(false)
  const [reportReady, setReportReady] = useState(false)
  const [policy, setPolicy] = useState(() => {
    if (typeof window !== 'undefined') {
      return localStorage.getItem('cascade_policy') ?? DEFAULT_POLICY
    }
    return DEFAULT_POLICY
  })
  const [editingPolicy, setEditingPolicy] = useState(false)
  const reportRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    Promise.all([
      fetch('/api/entities').then(r => r.json()),
      fetch('/api/matches?radius=5').then(r => r.json()),
      fetch('/api/stats').then(r => r.json()),
    ]).then(([e, m, s]) => {
      setEntities(e)
      setMatches(m)
      setStats(s)
      setLoading(false)
    })
  }, [])

  function savePolicy() {
    localStorage.setItem('cascade_policy', policy)
    setEditingPolicy(false)
  }

  async function generateAndDownload() {
    setGenerating(true)
    setReportReady(true)
    await new Promise(r => setTimeout(r, 300))

    const { default: html2canvas } = await import('html2canvas')
    const { jsPDF } = await import('jspdf')

    if (!reportRef.current) { setGenerating(false); return }

    const canvas = await html2canvas(reportRef.current, {
      backgroundColor: '#ffffff',
      scale: 1.5,
      useCORS: true,
    })

    const pdf = new jsPDF({ unit: 'mm', format: 'a4', orientation: 'portrait' })
    const imgW = 210
    const imgH = (canvas.height * imgW) / canvas.width
    let y = 0
    while (y < imgH) {
      if (y > 0) pdf.addPage()
      pdf.addImage(canvas.toDataURL('image/png'), 'PNG', 0, -y, imgW, imgH)
      y += 297
    }
    pdf.save('CascadeWater-Pilot-Report.pdf')
    setGenerating(false)
  }

  const sources = entities.filter(e => e.type === 'source')
  const users = entities.filter(e => e.type === 'user')
  const totalMatchedKLD = matches.reduce((sum, m) => {
    const src = entities.find(e => e.id === m.source_id)
    const usr = entities.find(e => e.id === m.user_id)
    return sum + Math.min(src?.volume_kld ?? 0, usr?.volume_kld ?? 0)
  }, 0)
  const savings = estimateSavings(totalMatchedKLD)
  const directMatches = matches.filter(m => m.treatment_steps.length === 0).length

  function renderPolicyMd(md: string) {
    return md
      .replace(/^### (.+)$/gm, '<h3 style="color:#0d9488;font-size:13px;font-weight:700;margin:14px 0 6px">$1</h3>')
      .replace(/^## (.+)$/gm, '<h2 style="color:#111827;font-size:15px;font-weight:700;margin:16px 0 8px">$1</h2>')
      .replace(/^# (.+)$/gm, '<h1 style="color:#111827;font-size:18px;font-weight:800;margin:0 0 12px">$1</h1>')
      .replace(/\*\*(.+?)\*\*/g, '<strong style="color:#111827">$1</strong>')
      .replace(/^> (.+)$/gm, '<blockquote style="border-left:3px solid #e5e7eb;margin:10px 0;padding:8px 12px;color:#6b7280;font-style:italic;background:#f9fafb;border-radius:4px">$1</blockquote>')
      .replace(/\|(.+)\|/g, (row) => {
        const cells = row.split('|').filter(c => c.trim())
        const isHeader = cells.every(c => /^[-\s]+$/.test(c.trim()))
        if (isHeader) return ''
        return `<tr>${cells.map(c => `<td style="padding:5px 8px;border:1px solid #e5e7eb;color:#374151;font-size:11px">${c.trim()}</td>`).join('')}</tr>`
      })
      .replace(/(<tr>[\s\S]*?<\/tr>)/gm, (match) => `<table style="border-collapse:collapse;width:100%;margin:8px 0">${match}</table>`)
      .replace(/^- (.+)$/gm, '<li style="color:#374151;font-size:12px;margin:3px 0;padding-left:4px">$1</li>')
      .replace(/\n{2,}/g, '</p><p style="color:#4b5563;font-size:12px;margin:6px 0">')
      .replace(/^(?!<[h|b|l|t|p])(.+)$/gm, '<p style="color:#4b5563;font-size:12px;margin:6px 0">$1</p>')
  }

  return (
    <div className="p-6 space-y-6">
      {/* Header */}
      <div className="flex items-start justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-900 flex items-center gap-2">
            <FileText className="h-6 w-6 text-teal-700" />
            Reports & Deliverables
          </h1>
          <p className="text-gray-500 mt-1 text-sm">Generate the pilot area report and view policy guidelines.</p>
        </div>
        <Button onClick={generateAndDownload} disabled={generating || loading} className="flex items-center gap-2">
          <Download className={`h-4 w-4 ${generating ? 'animate-bounce' : ''}`} />
          {generating ? 'Generating PDF...' : 'Download Pilot Report (PDF)'}
        </Button>
      </div>

      <Tabs defaultValue="report">
        <TabsList>
          <TabsTrigger value="report">Pilot Area Report</TabsTrigger>
          <TabsTrigger value="policy">Reuse Policy Guidelines</TabsTrigger>
        </TabsList>

        <TabsContent value="report">
          {loading ? (
            <div className="space-y-4 mt-4">
              {Array.from({ length: 4 }).map((_, i) => <Skeleton key={i} className="h-32 w-full" />)}
            </div>
          ) : (
            <div ref={reportRef} className="mt-4 space-y-6 rounded-xl bg-white p-6 border border-gray-200">
              {/* Report header */}
              <div className="text-center border-b border-gray-200 pb-6">
                <div className="inline-flex items-center gap-2 bg-teal-700/10 border border-teal-600/30 rounded-full px-4 py-1.5 text-teal-700 text-xs font-medium mb-3">
                  INDICATIVE ESTIMATES — FOR PLANNING PURPOSES ONLY
                </div>
                <h1 className="text-2xl font-bold text-gray-900">Pilot Area Water Cascade Report</h1>
                <p className="text-gray-500 mt-1">Peenya Industrial Estate, Bengaluru · {new Date().toLocaleDateString('en-IN', { year: 'numeric', month: 'long', day: 'numeric' })}</p>
                <p className="text-gray-500 text-xs mt-1">Generated by CascadeWater Platform v1.0 · CPHEEO / WHO Tier Standards</p>
              </div>

              {/* Executive Summary */}
              <section>
                <h2 className="text-base font-bold text-teal-700 mb-3 uppercase tracking-wider text-sm">Executive Summary</h2>
                <p className="text-gray-700 text-sm leading-relaxed">
                  This report presents the findings of a cascading water reuse assessment for the Peenya Industrial Estate
                  pilot zone, Bengaluru. The analysis covers {entities.length} registered entities including {sources.length} water
                  sources and {users.length} demand users. The matching engine identified <strong className="text-gray-900">{matches.length} viable
                  source-user pairs</strong> within a 5km radius, of which {directMatches} require no additional treatment.
                  The estimated freshwater savings are <strong className="text-teal-700">{formatKLD(totalMatchedKLD)}/day</strong>,
                  representing an indicative annual cost avoidance of <strong className="text-green-600">₹{(savings.costSaved / 100000).toFixed(1)} lakh</strong>.
                </p>
              </section>

              {/* Water Balance */}
              <section>
                <h2 className="text-base font-bold text-teal-700 mb-3 uppercase tracking-wider text-sm">Water Balance Summary</h2>
                {stats && (
                  <div className="grid grid-cols-3 gap-4">
                    <StatBox label="Total Supply" value={formatKLD(stats.total_supply_kld)} sub="Available/day" color="teal" />
                    <StatBox label="Total Demand" value={formatKLD(stats.total_demand_kld)} sub="Required/day" color="blue" />
                    <StatBox label="Total Effluent" value={formatKLD(stats.total_effluent_kld)} sub="Generated/day" color="amber" />
                  </div>
                )}
              </section>

              {/* Tier Classification */}
              <section>
                <h2 className="text-base font-bold text-teal-700 mb-3 uppercase tracking-wider text-sm">Tier Classification — All Entities</h2>
                <div className="rounded-lg border border-gray-200 overflow-hidden">
                  <table className="w-full text-xs">
                    <thead>
                      <tr className="bg-gray-50 border-b border-gray-200">
                        <th className="text-left px-4 py-2.5 text-gray-500 font-medium">Entity</th>
                        <th className="text-left px-4 py-2.5 text-gray-500 font-medium">Type</th>
                        <th className="text-left px-4 py-2.5 text-gray-500 font-medium">Volume</th>
                        <th className="text-left px-4 py-2.5 text-gray-500 font-medium">Tier</th>
                      </tr>
                    </thead>
                    <tbody>
                      {entities.map((e, i) => (
                        <tr key={e.id} className={`border-b border-gray-200 ${i % 2 === 0 ? '' : 'bg-gray-50'}`}>
                          <td className="px-4 py-2 text-gray-800 font-medium">{e.name}</td>
                          <td className="px-4 py-2 text-gray-500 capitalize">{e.type}{e.end_use ? ` · ${e.end_use}` : ''}</td>
                          <td className="px-4 py-2 text-gray-700">{formatKLD(e.volume_kld)}</td>
                          <td className="px-4 py-2">{e.tier ? <TierBadge tier={e.tier} showName /> : <span className="text-gray-500">—</span>}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </section>

              {/* Match Results */}
              <section>
                <h2 className="text-base font-bold text-teal-700 mb-3 uppercase tracking-wider text-sm">Match Results</h2>
                <div className="rounded-lg border border-gray-200 overflow-hidden">
                  <table className="w-full text-xs">
                    <thead>
                      <tr className="bg-gray-50 border-b border-gray-200">
                        <th className="text-left px-4 py-2.5 text-gray-500 font-medium">Source</th>
                        <th className="text-left px-4 py-2.5 text-gray-500 font-medium">→ User</th>
                        <th className="text-left px-4 py-2.5 text-gray-500 font-medium">Distance</th>
                        <th className="text-left px-4 py-2.5 text-gray-500 font-medium">Vol. Match</th>
                        <th className="text-left px-4 py-2.5 text-gray-500 font-medium">Treatment</th>
                      </tr>
                    </thead>
                    <tbody>
                      {matches.map((m, i) => {
                        const src = entities.find(e => e.id === m.source_id)
                        const usr = entities.find(e => e.id === m.user_id)
                        return (
                          <tr key={m.id} className={`border-b border-gray-200 ${i % 2 === 0 ? '' : 'bg-gray-50'}`}>
                            <td className="px-4 py-2 text-teal-700 font-medium">{src?.name ?? '—'}</td>
                            <td className="px-4 py-2 text-blue-600">{usr?.name ?? '—'}</td>
                            <td className="px-4 py-2 text-gray-700">{m.distance_km.toFixed(2)} km</td>
                            <td className="px-4 py-2 text-gray-700">{Math.round(m.volume_match_pct)}%</td>
                            <td className="px-4 py-2 text-gray-500">
                              {m.treatment_steps.length === 0 ? (
                                <span className="text-green-600">Direct reuse</span>
                              ) : m.treatment_steps.join(' + ')}
                            </td>
                          </tr>
                        )
                      })}
                    </tbody>
                  </table>
                </div>
              </section>

              {/* Savings Estimate */}
              <section>
                <h2 className="text-base font-bold text-teal-700 mb-3 uppercase tracking-wider text-sm">Freshwater Savings Estimate (Indicative)</h2>
                <div className="grid grid-cols-3 gap-4">
                  <StatBox
                    label="Water Saved"
                    value={`${(savings.litersSaved / 1e7).toFixed(2)} Cr L/yr`}
                    sub={`${formatKLD(totalMatchedKLD)}/day matched`}
                    color="teal"
                    icon={<Droplets className="h-5 w-5 text-teal-700" />}
                  />
                  <StatBox
                    label="Cost Avoided"
                    value={`₹${(savings.costSaved / 100000).toFixed(1)} Lakh/yr`}
                    sub="@ ₹45/KL freshwater cost"
                    color="green"
                    icon={<TrendingUp className="h-5 w-5 text-green-600" />}
                  />
                  <StatBox
                    label="CO₂ Avoided"
                    value={`${(savings.co2Avoided / 1000).toFixed(1)} tCO₂/yr`}
                    sub="@ 0.3 kg/KL treatment+pumping"
                    color="green"
                    icon={<Leaf className="h-5 w-5 text-green-600" />}
                  />
                </div>
                <p className="text-xs text-gray-500 mt-3 italic">
                  * All savings are indicative estimates. Actual figures depend on finalised infrastructure design,
                  treatment technology selection, and operational parameters. Freshwater cost of ₹45/KL is a representative
                  average for Bengaluru industrial users; actual tariffs vary. CO₂ factor based on energy-equivalent
                  treatment intensity for secondary effluent.
                </p>
              </section>

              {/* Recommendations */}
              <section>
                <h2 className="text-base font-bold text-teal-700 mb-3 uppercase tracking-wider text-sm">Key Recommendations</h2>
                <ol className="space-y-2 text-sm text-gray-700">
                  <li><span className="font-semibold text-gray-900">1. Prioritise direct-reuse matches ({directMatches} identified).</span> These require no additional treatment investment and offer the fastest return on pilot investment.</li>
                  <li><span className="font-semibold text-gray-900">2. Upgrade Peenya STP to Tier 2 standards.</span> The largest single source (3,000 KLD) currently outputs Tier 3 quality. A polishing step (sand filtration + chlorination) would unlock Tier 2 reuse for flushing and food processing users.</li>
                  <li><span className="font-semibold text-gray-900">3. Establish a shared transmission pipeline along the Peenya industrial corridor.</span> Multiple matches fall within 1–2 km, making a shared backbone economically viable.</li>
                  <li><span className="font-semibold text-gray-900">4. Implement a digital water registry.</span> This platform's registry module should be operationalised with verified user accounts to enable formal exchange agreements.</li>
                  <li><span className="font-semibold text-gray-900">5. Conduct water quality testing.</span> All source quality data in this report is indicative. Laboratory verification before any physical connection is mandatory.</li>
                </ol>
              </section>
            </div>
          )}
        </TabsContent>

        <TabsContent value="policy">
          <div className="mt-4 space-y-3">
            <div className="flex justify-end gap-2">
              <Button
                variant="outline"
                size="sm"
                onClick={() => setEditingPolicy(!editingPolicy)}
                className="flex items-center gap-1.5"
              >
                {editingPolicy ? <EyeOff className="h-4 w-4" /> : <Edit3 className="h-4 w-4" />}
                {editingPolicy ? 'Preview' : 'Edit Guidelines'}
              </Button>
              {editingPolicy && (
                <Button size="sm" onClick={savePolicy} className="flex items-center gap-1.5">
                  <Save className="h-4 w-4" />
                  Save
                </Button>
              )}
            </div>

            {editingPolicy ? (
              <Textarea
                value={policy}
                onChange={e => setPolicy(e.target.value)}
                className="font-mono text-xs min-h-[600px]"
              />
            ) : (
              <div
                className="rounded-xl border border-gray-200 bg-white p-6"
                dangerouslySetInnerHTML={{ __html: renderPolicyMd(policy) }}
              />
            )}
          </div>
        </TabsContent>
      </Tabs>
    </div>
  )
}

function StatBox({ label, value, sub, color, icon }: { label: string; value: string; sub: string; color: string; icon?: React.ReactNode }) {
  const colorMap: Record<string, string> = { teal: 'text-teal-700', blue: 'text-blue-600', amber: 'text-amber-600', green: 'text-green-600' }
  return (
    <div className="rounded-lg border border-gray-200 bg-white p-4">
      {icon && <div className="mb-2">{icon}</div>}
      <p className={`text-lg font-bold ${colorMap[color] ?? 'text-gray-900'}`}>{value}</p>
      <p className="text-xs font-medium text-gray-700 mt-0.5">{label}</p>
      <p className="text-[10px] text-gray-500 mt-0.5">{sub}</p>
    </div>
  )
}
