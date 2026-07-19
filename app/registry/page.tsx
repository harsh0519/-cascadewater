'use client'
import React, { useEffect, useState } from 'react'
import { Store, Search, Filter, ArrowRight, MessageSquare, Check, Clock, Inbox } from 'lucide-react'
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Select } from '@/components/ui/select'
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter } from '@/components/ui/dialog'
import { Textarea } from '@/components/ui/textarea'
import { Skeleton } from '@/components/ui/skeleton'
import { TierBadge } from '@/components/TierBadge'
import { formatKLD } from '@/lib/utils'
import { END_USE_LABEL } from '@/lib/tier-standards'
import type { Entity, ConnectionRequest, TierLevel } from '@/types'

export default function RegistryPage() {
  const [entities, setEntities] = useState<Entity[]>([])
  const [requests, setRequests] = useState<ConnectionRequest[]>([])
  const [loading, setLoading] = useState(true)
  const [tierFilter, setTierFilter] = useState('all')
  const [search, setSearch] = useState('')
  const [interestDialog, setInterestDialog] = useState<{ supplier?: Entity; seeker?: Entity } | null>(null)
  const [message, setMessage] = useState('')
  const [submitting, setSubmitting] = useState(false)
  const [submitted, setSubmitted] = useState(false)

  async function load() {
    const [eRes, rRes] = await Promise.all([fetch('/api/entities'), fetch('/api/registry')])
    const [e, r] = await Promise.all([eRes.json(), rRes.json()])
    setEntities(e)
    setRequests(r)
    setLoading(false)
  }

  useEffect(() => { load() }, [])

  const suppliers = entities.filter(e => e.type === 'source')
  const seekers = entities.filter(e => e.type === 'user')

  function filtered<T extends Entity>(list: T[]) {
    return list.filter(e => {
      const matchTier = tierFilter === 'all' || String(e.tier) === tierFilter
      const matchSearch = search === '' || e.name.toLowerCase().includes(search.toLowerCase())
      return matchTier && matchSearch
    })
  }

  async function submitInterest() {
    if (!interestDialog?.supplier || !interestDialog?.seeker) return
    setSubmitting(true)
    await fetch('/api/registry', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        supplier_id: interestDialog.supplier.id,
        seeker_id: interestDialog.seeker.id,
        supplier_name: interestDialog.supplier.name,
        seeker_name: interestDialog.seeker.name,
        message,
        status: 'pending',
      }),
    })
    await load()
    setSubmitting(false)
    setSubmitted(true)
    setTimeout(() => {
      setInterestDialog(null)
      setMessage('')
      setSubmitted(false)
    }, 1500)
  }

  const statusColor = {
    pending: 'text-yellow-600 bg-yellow-600/10 border-yellow-600/30',
    reviewed: 'text-blue-600 bg-blue-600/10 border-blue-600/30',
    connected: 'text-green-600 bg-green-600/10 border-green-600/30',
  }

  return (
    <div className="p-6 space-y-6">
      {/* Header */}
      <div>
        <h1 className="text-2xl font-bold text-gray-900 flex items-center gap-2">
          <Store className="h-6 w-6 text-teal-700" />
          Water Exchange Registry
        </h1>
        <p className="text-gray-500 mt-1 text-sm">Connect water suppliers with seekers. Express interest to initiate a pilot exchange.</p>
      </div>

      {/* Filters */}
      <div className="flex gap-3 flex-wrap">
        <div className="relative flex-1 min-w-[200px]">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-gray-500" />
          <Input
            value={search}
            onChange={e => setSearch(e.target.value)}
            placeholder="Search by name..."
            className="pl-9"
          />
        </div>
        <Select
          value={tierFilter}
          onChange={e => setTierFilter(e.target.value)}
          className="w-40"
        >
          <option value="all">All Tiers</option>
          {[1, 2, 3, 4, 5, 6].map(t => (
            <option key={t} value={String(t)}>Tier {t}</option>
          ))}
        </Select>
      </div>

      {/* Two-column marketplace */}
      <div className="grid grid-cols-2 gap-6">
        {/* Suppliers */}
        <div>
          <h2 className="text-sm font-semibold text-gray-700 mb-3 flex items-center gap-2">
            <div className="h-2 w-2 rounded-full bg-teal-500" />
            Suppliers ({filtered(suppliers).length})
          </h2>
          {loading ? (
            Array.from({ length: 4 }).map((_, i) => <Skeleton key={i} className="h-36 w-full mb-3" />)
          ) : filtered(suppliers).length === 0 ? (
            <EmptyState type="suppliers" />
          ) : (
            <div className="space-y-3">
              {filtered(suppliers).map(s => (
                <SupplierCard key={s.id} entity={s} seekers={filtered(seekers)} onExpress={(seeker) => setInterestDialog({ supplier: s, seeker })} />
              ))}
            </div>
          )}
        </div>

        {/* Seekers */}
        <div>
          <h2 className="text-sm font-semibold text-gray-700 mb-3 flex items-center gap-2">
            <div className="h-2 w-2 rounded-full bg-blue-500" />
            Seekers ({filtered(seekers).length})
          </h2>
          {loading ? (
            Array.from({ length: 4 }).map((_, i) => <Skeleton key={i} className="h-36 w-full mb-3" />)
          ) : filtered(seekers).length === 0 ? (
            <EmptyState type="seekers" />
          ) : (
            <div className="space-y-3">
              {filtered(seekers).map(u => (
                <SeekerCard key={u.id} entity={u} suppliers={filtered(suppliers)} onExpress={(supplier) => setInterestDialog({ supplier, seeker: u })} />
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Admin Inbox */}
      <div>
        <h2 className="text-base font-semibold text-gray-800 flex items-center gap-2 mb-3">
          <Inbox className="h-5 w-5 text-gray-500" />
          Admin Inbox — Connection Requests
          {requests.length > 0 && (
            <span className="ml-1 px-2 py-0.5 rounded-full bg-teal-700/10 text-teal-700 text-xs border border-teal-600/30">
              {requests.filter(r => r.status === 'pending').length} pending
            </span>
          )}
        </h2>
        {loading ? (
          <Skeleton className="h-32 w-full" />
        ) : requests.length === 0 ? (
          <div className="rounded-xl border border-gray-200 p-6 text-center text-gray-500">
            <Inbox className="h-8 w-8 mx-auto mb-2 opacity-30" />
            <p className="text-sm">No connection requests yet. Express interest on a supplier or seeker card above.</p>
          </div>
        ) : (
          <div className="rounded-xl border border-gray-200 overflow-hidden">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-gray-200 bg-gray-50">
                  <th className="text-left px-4 py-3 text-xs font-medium text-gray-500">Supplier</th>
                  <th className="text-left px-4 py-3 text-xs font-medium text-gray-500">Seeker</th>
                  <th className="text-left px-4 py-3 text-xs font-medium text-gray-500">Message</th>
                  <th className="text-left px-4 py-3 text-xs font-medium text-gray-500">Status</th>
                  <th className="text-left px-4 py-3 text-xs font-medium text-gray-500">Date</th>
                </tr>
              </thead>
              <tbody>
                {requests.map((req, i) => (
                  <tr key={req.id} className={`border-b border-gray-200 hover:bg-gray-50 ${i % 2 === 0 ? '' : 'bg-gray-50'}`}>
                    <td className="px-4 py-3 text-gray-800 font-medium text-xs">{req.supplier_name ?? req.supplier_id}</td>
                    <td className="px-4 py-3 text-gray-700 text-xs">{req.seeker_name ?? req.seeker_id}</td>
                    <td className="px-4 py-3 text-gray-500 text-xs max-w-[200px] truncate">{req.message || '—'}</td>
                    <td className="px-4 py-3">
                      <span className={`text-xs font-medium px-2 py-0.5 rounded border ${statusColor[req.status]}`}>
                        {req.status}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-xs text-gray-500">{new Date(req.created_at).toLocaleDateString('en-IN')}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Express Interest Dialog */}
      <Dialog open={!!interestDialog} onOpenChange={() => { setInterestDialog(null); setMessage('') }}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Express Interest</DialogTitle>
            <DialogDescription>
              Log a connection request between{' '}
              <strong className="text-gray-800">{interestDialog?.supplier?.name}</strong>
              {' '}and{' '}
              <strong className="text-gray-800">{interestDialog?.seeker?.name}</strong>.
            </DialogDescription>
          </DialogHeader>
          {submitted ? (
            <div className="py-8 text-center">
              <Check className="h-10 w-10 text-green-600 mx-auto mb-3" />
              <p className="text-gray-700 font-medium">Interest logged!</p>
              <p className="text-gray-500 text-sm mt-1">The request has been saved to the admin inbox.</p>
            </div>
          ) : (
            <>
              <div className="space-y-4 py-2">
                <div className="flex items-center gap-3 rounded-lg bg-gray-50 px-4 py-3 text-sm">
                  <span className="text-teal-700 font-medium">{interestDialog?.supplier?.name}</span>
                  <ArrowRight className="h-4 w-4 text-gray-500 shrink-0" />
                  <span className="text-blue-600 font-medium">{interestDialog?.seeker?.name}</span>
                </div>
                <div className="space-y-1.5">
                  <label className="text-xs text-gray-500">Message (optional)</label>
                  <Textarea
                    value={message}
                    onChange={e => setMessage(e.target.value)}
                    placeholder="Add context or specific requirements..."
                    rows={3}
                  />
                </div>
              </div>
              <DialogFooter>
                <Button variant="ghost" onClick={() => setInterestDialog(null)}>Cancel</Button>
                <Button onClick={submitInterest} disabled={submitting}>
                  {submitting ? 'Logging...' : 'Log Interest'}
                </Button>
              </DialogFooter>
            </>
          )}
        </DialogContent>
      </Dialog>
    </div>
  )
}

function SupplierCard({ entity, seekers, onExpress }: { entity: Entity; seekers: Entity[]; onExpress: (seeker: Entity) => void }) {
  const [showMatch, setShowMatch] = useState(false)
  return (
    <div className="rounded-xl border border-gray-200 bg-white p-4 hover:border-teal-600/40 transition-colors">
      <div className="flex items-start justify-between gap-3">
        <div>
          <p className="font-semibold text-gray-800 text-sm">{entity.name}</p>
          <p className="text-xs text-gray-500 capitalize mt-0.5">{entity.subtype?.replace(/_/g, ' ') ?? entity.type}</p>
        </div>
        {entity.tier && <TierBadge tier={entity.tier} showName />}
      </div>
      <div className="mt-3 grid grid-cols-2 gap-2 text-xs text-gray-500">
        <span>Volume: <span className="text-gray-800 font-medium">{formatKLD(entity.volume_kld)}/day</span></span>
        {entity.quality && (
          <>
            <span>BOD: <span className="text-gray-800">{entity.quality.bod} mg/L</span></span>
            <span>TSS: <span className="text-gray-800">{entity.quality.tss} mg/L</span></span>
            <span>Salinity: <span className="text-gray-800">{entity.quality.salinity} ppm</span></span>
          </>
        )}
      </div>
      <div className="mt-3 pt-3 border-t border-gray-200">
        <button
          onClick={() => setShowMatch(!showMatch)}
          className="text-xs text-teal-700 hover:text-teal-700 font-medium"
        >
          {showMatch ? 'Hide' : 'Contact Supplier'} →
        </button>
        {showMatch && (
          <div className="mt-2 space-y-1.5">
            <p className="text-xs text-gray-500">Express interest on behalf of:</p>
            {seekers.slice(0, 4).map(s => (
              <button
                key={s.id}
                onClick={() => onExpress(s)}
                className="block w-full text-left text-xs rounded-lg bg-gray-100 hover:bg-gray-200 px-3 py-1.5 text-gray-700 transition-colors"
              >
                {s.name} {s.end_use && `(${END_USE_LABEL[s.end_use]})`}
              </button>
            ))}
          </div>
        )}
      </div>
    </div>
  )
}

function SeekerCard({ entity, suppliers, onExpress }: { entity: Entity; suppliers: Entity[]; onExpress: (supplier: Entity) => void }) {
  const [showMatch, setShowMatch] = useState(false)
  return (
    <div className="rounded-xl border border-gray-200 bg-white p-4 hover:border-blue-500/40 transition-colors">
      <div className="flex items-start justify-between gap-3">
        <div>
          <p className="font-semibold text-gray-800 text-sm">{entity.name}</p>
          <p className="text-xs text-gray-500 capitalize mt-0.5">{entity.type}{entity.end_use ? ` · ${END_USE_LABEL[entity.end_use]}` : ''}</p>
        </div>
        {entity.tier && <TierBadge tier={entity.tier} showName />}
      </div>
      <div className="mt-3 grid grid-cols-2 gap-2 text-xs text-gray-500">
        <span>Needs: <span className="text-gray-800 font-medium">{formatKLD(entity.volume_kld)}/day</span></span>
        {entity.end_use && (
          <span>For: <span className="text-gray-800">{END_USE_LABEL[entity.end_use]}</span></span>
        )}
      </div>
      <div className="mt-3 pt-3 border-t border-gray-200">
        <button
          onClick={() => setShowMatch(!showMatch)}
          className="text-xs text-blue-600 hover:text-blue-700 font-medium"
        >
          {showMatch ? 'Hide' : 'Express Interest'} →
        </button>
        {showMatch && (
          <div className="mt-2 space-y-1.5">
            <p className="text-xs text-gray-500">Choose a supplier:</p>
            {suppliers.slice(0, 4).map(s => (
              <button
                key={s.id}
                onClick={() => onExpress(s)}
                className="block w-full text-left text-xs rounded-lg bg-gray-100 hover:bg-gray-200 px-3 py-1.5 text-gray-700 transition-colors"
              >
                {s.name} {s.tier && `(Tier ${s.tier})`}
              </button>
            ))}
          </div>
        )}
      </div>
    </div>
  )
}

function EmptyState({ type }: { type: string }) {
  return (
    <div className="rounded-xl border border-gray-200 p-8 text-center text-gray-500">
      <Store className="h-8 w-8 mx-auto mb-2 opacity-30" />
      <p className="text-sm">No {type} match the current filter.</p>
    </div>
  )
}
