'use client'
import React, { useEffect, useState } from 'react'
import Link from 'next/link'
import {
  BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, Legend,
} from 'recharts'
import {
  Database, ArrowRight, Zap, TrendingUp, Network, FileText,
  GitBranch, Store,
} from 'lucide-react'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Skeleton } from '@/components/ui/skeleton'
import { formatKLD } from '@/lib/utils'
import type { Stats } from '@/types'

const ACCENT = '#0d9488'
const NEUTRAL = '#cbd5e1'

const TIER_FULL = [
  { t: 'T1', name: 'Potable', desc: 'Drinking / IS:10500' },
  { t: 'T2', name: 'Non-Pot. High', desc: 'Flushing / Food Proc.' },
  { t: 'T3', name: 'Non-Pot. Med', desc: 'Cooling / Industrial' },
  { t: 'T4', name: 'Irrigation', desc: 'Parks / Agriculture' },
  { t: 'T5', name: 'Rest. Reuse', desc: 'Recharge / Dust Sup.' },
  { t: 'T6', name: 'Env. Discharge', desc: 'CPCB Inland Waters' },
]

export default function OverviewPage() {
  const [stats, setStats] = useState<Stats | null>(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    fetch('/api/stats')
      .then(r => r.json())
      .then(d => { setStats(d); setLoading(false) })
      .catch(() => setLoading(false))
  }, [])

  const barData = [
    { name: 'T1', supply: 5000, demand: 250 },
    { name: 'T2', supply: 3000, demand: 1570 },
    { name: 'T3', supply: 1500, demand: 350 },
    { name: 'T4', supply: 400, demand: 405 },
    { name: 'T5', supply: 0, demand: 350 },
    { name: 'T6', supply: 1200, demand: 0 },
  ]

  return (
    <div className="min-h-screen">
      {/* Page header */}
      <div className="border-b border-gray-200 bg-white px-8 py-5">
        <p className="text-xs font-medium text-gray-500 uppercase tracking-wide mb-1">
          Pilot Zone · Peenya Industrial Estate, Bengaluru
        </p>
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-xl font-semibold text-gray-900 tracking-tight">Overview</h1>
            <p className="text-sm text-gray-500 mt-0.5">
              Map effluent sources, classify quality tiers, and match surplus treated water to end-users.
            </p>
          </div>
          <div className="flex gap-2">
            <Link href="/entities">
              <Button>
                <Database className="h-4 w-4" />
                Manage Entities
              </Button>
            </Link>
            <Link href="/symbiosis">
              <Button variant="outline">
                <Network className="h-4 w-4" />
                Find Matches
              </Button>
            </Link>
          </div>
        </div>
      </div>

      {/* KPI row */}
      <div className="px-8 py-6 grid grid-cols-2 lg:grid-cols-4 gap-4">
        {loading
          ? Array.from({ length: 4 }).map((_, i) => <Skeleton key={i} className="h-24 rounded-md" />)
          : (
            <>
              <StatCard label="Entities Mapped" value={stats?.total_entities ?? 0} sub={`${stats?.total_sources ?? 0} sources · ${stats?.total_users ?? 0} users`} />
              <StatCard label="Matches Found" value={stats?.total_matches ?? 0} sub="within 2 km radius" />
              <StatCard label="KLD Matchable / Day" value={formatKLD(stats?.estimated_savings_kld ?? 0)} sub="freshwater saved daily" />
              <StatCard label="Zones Mapped" value={stats?.zones?.length ?? 1} sub={stats?.zones?.[0] ?? 'Peenya'} />
            </>
          )}
      </div>

      <div className="px-8 pb-8 grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Chart */}
        <Card className="lg:col-span-2">
          <CardHeader>
            <CardTitle>Supply vs Demand by Tier (KLD)</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="h-56">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={barData} barGap={4} barSize={18}>
                  <XAxis dataKey="name" tick={{ fill: '#6b7280', fontSize: 11 }} axisLine={{ stroke: '#e5e7eb' }} tickLine={false} />
                  <YAxis tick={{ fill: '#9ca3af', fontSize: 10 }} axisLine={false} tickLine={false} unit=" KL" />
                  <Tooltip
                    contentStyle={{ background: '#ffffff', border: '1px solid #e5e7eb', borderRadius: 6, color: '#111827', fontSize: 12, boxShadow: '0 1px 2px rgba(0,0,0,0.04)' }}
                    cursor={{ fill: '#00000008' }}
                  />
                  <Legend wrapperStyle={{ fontSize: 11, color: '#6b7280' }} iconType="square" iconSize={9} />
                  <Bar dataKey="supply" name="Supply" fill={ACCENT} />
                  <Bar dataKey="demand" name="Demand" fill={NEUTRAL} />
                </BarChart>
              </ResponsiveContainer>
            </div>
            <p className="text-xs text-gray-400 mt-2">Teal = supply available · Gray = demand required · Gap = matching opportunity</p>
          </CardContent>
        </Card>

        {/* Quick actions */}
        <Card>
          <CardHeader>
            <CardTitle>Quick Actions</CardTitle>
          </CardHeader>
          <CardContent className="space-y-0.5">
            {[
              { href: '/entities', icon: Database, label: 'Add Entity', sub: 'Register source or user' },
              { href: '/symbiosis', icon: Network, label: 'Run Matching', sub: 'Find proximity matches' },
              { href: '/visualizer', icon: GitBranch, label: 'View Cascade', sub: 'Flow diagram' },
              { href: '/registry', icon: Store, label: 'Browse Registry', sub: 'Suppliers & seekers' },
              { href: '/reports', icon: FileText, label: 'Generate Report', sub: 'Download PDF' },
            ].map(({ href, icon: Icon, label, sub }) => (
              <Link key={href} href={href}>
                <div className="group flex items-center gap-3 rounded-md p-2.5 hover:bg-gray-50 transition-colors cursor-pointer">
                  <Icon className="h-4 w-4 text-gray-400 group-hover:text-teal-700 transition-colors flex-shrink-0" />
                  <div className="min-w-0">
                    <p className="text-sm font-medium text-gray-900">{label}</p>
                    <p className="text-xs text-gray-500">{sub}</p>
                  </div>
                  <ArrowRight className="ml-auto h-3.5 w-3.5 text-gray-300 group-hover:text-teal-700 transition-colors flex-shrink-0" />
                </div>
              </Link>
            ))}
          </CardContent>
        </Card>
      </div>

      {/* Tier explainer */}
      <div className="px-8 pb-10">
        <Card>
          <CardHeader>
            <CardTitle>The 6-Tier Cascade Framework</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-3 mb-4">
              {TIER_FULL.map(({ t, name, desc }, i) => (
                <div key={i} className="rounded-md p-3.5 border border-gray-200 bg-gray-50">
                  <div className="text-xl font-bold mb-1 text-gray-900 tnum">{t}</div>
                  <p className="text-xs font-semibold text-gray-900 mb-0.5">{name}</p>
                  <p className="text-[10px] text-gray-500 leading-snug">{desc}</p>
                </div>
              ))}
            </div>
            <p className="text-xs text-gray-500">
              Water quality decreases T1→T6. Treated effluent flows down the cascade, saving freshwater extraction.
            </p>
            <p className="text-xs text-gray-400 mt-2">
              Standards: CPHEEO Manual on Sewerage &amp; Sewage Treatment (2013) · WHO Guidelines for Reuse of Wastewater (2006)
            </p>
          </CardContent>
        </Card>
      </div>
    </div>
  )
}

function StatCard({ label, value, sub }: { label: string; value: string | number; sub: string }) {
  return (
    <Card>
      <CardContent className="pt-4">
        <p className="text-xs font-medium text-gray-500 uppercase tracking-wide">{label}</p>
        <p className="text-2xl font-bold text-gray-900 mt-2 tnum">{value}</p>
        <p className="text-xs text-gray-500 mt-0.5">{sub}</p>
      </CardContent>
    </Card>
  )
}
