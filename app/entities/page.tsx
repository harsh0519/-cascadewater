'use client'
import React, { useEffect, useState, useRef } from 'react'
import Papa from 'papaparse'
import { Plus, Upload, Search, Filter, Database, Droplets, Users, Trash2 } from 'lucide-react'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Select } from '@/components/ui/select'
import { Skeleton } from '@/components/ui/skeleton'
import { Tabs, TabsList, TabsTrigger, TabsContent } from '@/components/ui/tabs'
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter } from '@/components/ui/dialog'
import { TierBadge } from '@/components/TierBadge'
import { formatKLD } from '@/lib/utils'
import { END_USE_LABEL } from '@/lib/tier-standards'
import type { Entity, EntityType, SourceSubtype, UserEndUse, TierLevel } from '@/types'

const ENTITY_TYPE_COLOR: Record<EntityType, string> = {
  source: '#0D9488',
  user: '#1D4ED8',
  discharger: '#9A3412',
}

export default function EntitiesPage() {
  const [entities, setEntities] = useState<Entity[]>([])
  const [loading, setLoading] = useState(true)
  const [search, setSearch] = useState('')
  const [typeFilter, setTypeFilter] = useState<string>('all')
  const [showAddDialog, setShowAddDialog] = useState(false)
  const [showCsvDialog, setShowCsvDialog] = useState(false)
  const [csvPreview, setCsvPreview] = useState<Entity[]>([])
  const fileRef = useRef<HTMLInputElement>(null)

  const load = () => {
    fetch('/api/entities')
      .then(r => r.json())
      .then(d => { setEntities(d); setLoading(false) })
      .catch(() => setLoading(false))
  }

  useEffect(() => { load() }, [])

  const filtered = entities.filter(e => {
    const matchSearch = e.name.toLowerCase().includes(search.toLowerCase())
    const matchType = typeFilter === 'all' || e.type === typeFilter
    return matchSearch && matchType
  })

  const sources = entities.filter(e => e.type === 'source')
  const users = entities.filter(e => e.type === 'user')
  const dischargers = entities.filter(e => e.type === 'discharger')
  const totalSupply = sources.reduce((s, e) => s + e.volume_kld, 0)
  const totalDemand = users.reduce((s, e) => s + e.volume_kld, 0)

  const handleCsvFile = (file: File) => {
    Papa.parse(file, {
      header: true,
      skipEmptyLines: true,
      complete: result => {
        const rows = result.data as Record<string, string>[]
        const parsed: Entity[] = rows.map((r, i) => ({
          id: `csv-${i}`,
          name: r.name ?? '',
          type: (r.type as EntityType) ?? 'user',
          subtype: r.subtype as SourceSubtype | undefined,
          end_use: r.end_use as UserEndUse | undefined,
          lat: parseFloat(r.lat ?? '13.03'),
          lng: parseFloat(r.lng ?? '77.52'),
          volume_kld: parseFloat(r.volume_kld ?? '0'),
          quality: r.bod ? {
            bod: parseFloat(r.bod),
            tss: parseFloat(r.tss ?? '0'),
            pathogen_count: parseFloat(r.pathogen_count ?? '0'),
            salinity: parseFloat(r.salinity ?? '0'),
          } : undefined,
          zone: r.zone ?? 'Peenya Industrial Estate',
          created_at: new Date().toISOString(),
        }))
        setCsvPreview(parsed)
        setShowCsvDialog(true)
      },
    })
  }

  const handleCsvImport = async () => {
    for (const entity of csvPreview) {
      const { id, created_at, ...body } = entity
      await fetch('/api/entities', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) })
    }
    setShowCsvDialog(false)
    setCsvPreview([])
    load()
  }

  return (
    <div className="p-8">
      <div className="mb-6 flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Entities</h1>
          <p className="text-sm text-gray-500 mt-0.5">Water balance mapping — sources, users, dischargers</p>
        </div>
        <div className="flex gap-2">
          <input
            ref={fileRef}
            type="file"
            accept=".csv"
            className="hidden"
            onChange={e => e.target.files?.[0] && handleCsvFile(e.target.files[0])}
          />
          <Button variant="outline" onClick={() => fileRef.current?.click()}>
            <Upload className="h-4 w-4" />
            Import CSV
          </Button>
          <Button onClick={() => setShowAddDialog(true)}>
            <Plus className="h-4 w-4" />
            Add Entity
          </Button>
        </div>
      </div>

      {/* Stats bar */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-6">
        {[
          { label: 'Sources', value: sources.length, icon: <Droplets className="h-4 w-4 text-teal-700" />, sub: formatKLD(totalSupply) + ' supply' },
          { label: 'Users', value: users.length, icon: <Users className="h-4 w-4 text-sky-600" />, sub: formatKLD(totalDemand) + ' demand' },
          { label: 'Dischargers', value: dischargers.length, icon: <Database className="h-4 w-4 text-amber-600" />, sub: formatKLD(dischargers.reduce((s, e) => s + e.volume_kld, 0)) + ' effluent' },
          { label: 'Gap', value: formatKLD(Math.max(0, totalDemand - totalSupply)), icon: <Filter className="h-4 w-4 text-red-600" />, sub: 'unmet demand' },
        ].map(s => (
          <Card key={s.label}>
            <CardContent className="pt-4">
              <div className="flex items-center justify-between mb-1">{s.icon}<span className="text-xs text-gray-500">{s.label}</span></div>
              <p className="text-xl font-bold text-gray-900">{s.value}</p>
              <p className="text-xs text-gray-500 mt-0.5">{s.sub}</p>
            </CardContent>
          </Card>
        ))}
      </div>

      <Tabs defaultValue="list">
        <div className="flex items-center justify-between mb-4">
          <TabsList>
            <TabsTrigger value="list">Entity List</TabsTrigger>
            <TabsTrigger value="map">Map View</TabsTrigger>
          </TabsList>
          <div className="flex gap-2">
            <div className="relative">
              <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-gray-500" />
              <Input placeholder="Search entities…" value={search} onChange={e => setSearch(e.target.value)} className="pl-8 w-52" />
            </div>
            <Select value={typeFilter} onChange={e => setTypeFilter(e.target.value)} className="w-36">
              <option value="all">All types</option>
              <option value="source">Sources</option>
              <option value="user">Users</option>
              <option value="discharger">Dischargers</option>
            </Select>
          </div>
        </div>

        <TabsContent value="list">
          {loading ? (
            <div className="space-y-2">{Array.from({ length: 6 }).map((_, i) => <Skeleton key={i} className="h-14 rounded-lg" />)}</div>
          ) : filtered.length === 0 ? (
            <EmptyState onAdd={() => setShowAddDialog(true)} onImport={() => fileRef.current?.click()} />
          ) : (
            <Card>
              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead>
                    <tr className="border-b border-gray-200 text-xs text-gray-500 uppercase tracking-wider">
                      {['Name', 'Type', 'Volume', 'Tier', 'End Use / Output', 'Zone', ''].map(h => (
                        <th key={h} className="px-4 py-3 text-left font-medium">{h}</th>
                      ))}
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-100">
                    {filtered.map(entity => (
                      <tr key={entity.id} className="hover:bg-gray-50 transition-colors">
                        <td className="px-4 py-3">
                          <div className="flex items-center gap-2">
                            <div className="h-2 w-2 rounded-full flex-shrink-0" style={{ backgroundColor: ENTITY_TYPE_COLOR[entity.type] }} />
                            <span className="font-medium text-gray-900">{entity.name}</span>
                          </div>
                        </td>
                        <td className="px-4 py-3">
                          <span className="capitalize text-gray-500">{entity.subtype?.replace('_', ' ') ?? entity.type}</span>
                        </td>
                        <td className="px-4 py-3 text-gray-700 font-mono text-xs">{formatKLD(entity.volume_kld)}</td>
                        <td className="px-4 py-3">
                          {entity.tier ? <TierBadge tier={entity.tier as TierLevel} /> : <span className="text-gray-400">—</span>}
                        </td>
                        <td className="px-4 py-3 text-gray-500 text-xs">
                          {entity.end_use ? END_USE_LABEL[entity.end_use] : entity.quality ? `BOD ${entity.quality.bod} mg/L` : '—'}
                        </td>
                        <td className="px-4 py-3 text-xs text-gray-500">{entity.zone}</td>
                        <td className="px-4 py-3">
                          <button className="text-gray-400 hover:text-red-600 transition-colors">
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </Card>
          )}
        </TabsContent>

        <TabsContent value="map">
          <MapView entities={filtered} />
        </TabsContent>
      </Tabs>

      {/* Add Entity Dialog */}
      <AddEntityDialog open={showAddDialog} onClose={() => setShowAddDialog(false)} onSave={() => { setShowAddDialog(false); load() }} />

      {/* CSV Preview Dialog */}
      <Dialog open={showCsvDialog} onOpenChange={setShowCsvDialog}>
        <DialogContent className="max-w-2xl" onClose={() => setShowCsvDialog(false)}>
          <DialogHeader>
            <DialogTitle>Import CSV Preview</DialogTitle>
            <DialogDescription>{csvPreview.length} entities parsed. Review before importing.</DialogDescription>
          </DialogHeader>
          <div className="max-h-64 overflow-y-auto rounded-lg border border-gray-200">
            <table className="w-full text-xs">
              <thead className="sticky top-0 bg-white">
                <tr className="border-b border-gray-200">
                  {['Name', 'Type', 'Volume (KLD)', 'Zone'].map(h => <th key={h} className="px-3 py-2 text-left text-gray-500">{h}</th>)}
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {csvPreview.map((e, i) => (
                  <tr key={i}>
                    <td className="px-3 py-2 text-gray-900">{e.name}</td>
                    <td className="px-3 py-2 text-gray-500 capitalize">{e.type}</td>
                    <td className="px-3 py-2 text-gray-700">{e.volume_kld}</td>
                    <td className="px-3 py-2 text-gray-500">{e.zone}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <DialogFooter>
            <Button variant="ghost" onClick={() => setShowCsvDialog(false)}>Cancel</Button>
            <Button onClick={handleCsvImport}>Import {csvPreview.length} Entities</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  )
}

function AddEntityDialog({ open, onClose, onSave }: { open: boolean; onClose: () => void; onSave: () => void }) {
  const [form, setForm] = useState({
    name: '', type: 'user' as EntityType, subtype: '', end_use: '' as UserEndUse | '',
    lat: '13.0300', lng: '77.5220', volume_kld: '',
    bod: '', tss: '', pathogen_count: '', salinity: '',
    zone: 'Peenya Industrial Estate',
  })

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    const body: Record<string, unknown> = {
      name: form.name, type: form.type,
      lat: parseFloat(form.lat), lng: parseFloat(form.lng),
      volume_kld: parseFloat(form.volume_kld),
      zone: form.zone,
    }
    if (form.subtype) body.subtype = form.subtype
    if (form.end_use) body.end_use = form.end_use
    if (form.type === 'source' && form.bod) {
      body.quality = {
        bod: parseFloat(form.bod), tss: parseFloat(form.tss),
        pathogen_count: parseFloat(form.pathogen_count), salinity: parseFloat(form.salinity),
      }
    }
    await fetch('/api/entities', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) })
    onSave()
  }

  const set = (k: string) => (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) =>
    setForm(f => ({ ...f, [k]: e.target.value }))

  return (
    <Dialog open={open} onOpenChange={v => !v && onClose()}>
      <DialogContent className="max-w-lg" onClose={onClose}>
        <DialogHeader>
          <DialogTitle>Add Entity</DialogTitle>
          <DialogDescription>Register a new source, user, or discharger in the pilot zone.</DialogDescription>
        </DialogHeader>
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="grid grid-cols-2 gap-3">
            <div className="col-span-2 space-y-1">
              <Label>Name</Label>
              <Input value={form.name} onChange={set('name')} placeholder="Entity name" required />
            </div>
            <div className="space-y-1">
              <Label>Type</Label>
              <Select value={form.type} onChange={set('type')}>
                <option value="source">Source</option>
                <option value="user">User</option>
                <option value="discharger">Discharger</option>
              </Select>
            </div>
            {form.type === 'source' && (
              <div className="space-y-1">
                <Label>Source Subtype</Label>
                <Select value={form.subtype} onChange={set('subtype')}>
                  <option value="">Select subtype</option>
                  <option value="municipal_stp">Municipal STP</option>
                  <option value="industrial_stp">Industrial STP/ETP</option>
                  <option value="municipal_supply">Municipal Supply</option>
                  <option value="rainwater">Rainwater Harvesting</option>
                  <option value="groundwater">Groundwater</option>
                </Select>
              </div>
            )}
            {form.type === 'user' && (
              <div className="space-y-1">
                <Label>End Use</Label>
                <Select value={form.end_use} onChange={set('end_use')}>
                  <option value="">Select end use</option>
                  <option value="drinking">Drinking / Potable</option>
                  <option value="flushing">Toilet Flushing</option>
                  <option value="cooling">Cooling / Industrial</option>
                  <option value="irrigation">Irrigation / Landscape</option>
                  <option value="recharge">Groundwater Recharge</option>
                  <option value="discharge">Environmental Discharge</option>
                </Select>
              </div>
            )}
            <div className="space-y-1">
              <Label>Latitude</Label>
              <Input value={form.lat} onChange={set('lat')} type="number" step="0.0001" />
            </div>
            <div className="space-y-1">
              <Label>Longitude</Label>
              <Input value={form.lng} onChange={set('lng')} type="number" step="0.0001" />
            </div>
            <div className="col-span-2 space-y-1">
              <Label>Volume (KLD)</Label>
              <Input value={form.volume_kld} onChange={set('volume_kld')} type="number" placeholder="e.g. 500" required />
            </div>
            {(form.type === 'source' || form.type === 'discharger') && (
              <>
                <p className="col-span-2 text-xs text-gray-500 font-medium pt-2">Effluent Quality Parameters</p>
                <div className="space-y-1">
                  <Label>BOD (mg/L)</Label>
                  <Input value={form.bod} onChange={set('bod')} type="number" placeholder="e.g. 20" />
                </div>
                <div className="space-y-1">
                  <Label>TSS (mg/L)</Label>
                  <Input value={form.tss} onChange={set('tss')} type="number" placeholder="e.g. 30" />
                </div>
                <div className="space-y-1">
                  <Label>Pathogen (MPN/100mL)</Label>
                  <Input value={form.pathogen_count} onChange={set('pathogen_count')} type="number" placeholder="e.g. 50" />
                </div>
                <div className="space-y-1">
                  <Label>Salinity (ppm TDS)</Label>
                  <Input value={form.salinity} onChange={set('salinity')} type="number" placeholder="e.g. 800" />
                </div>
              </>
            )}
          </div>
          <DialogFooter>
            <Button type="button" variant="ghost" onClick={onClose}>Cancel</Button>
            <Button type="submit">Add Entity</Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}

function EmptyState({ onAdd, onImport }: { onAdd: () => void; onImport: () => void }) {
  return (
    <div className="flex flex-col items-center justify-center py-20 text-center">
      <div className="h-16 w-16 rounded-2xl bg-gray-50 flex items-center justify-center mb-4">
        <Database className="h-7 w-7 text-gray-400" />
      </div>
      <h3 className="text-base font-semibold text-gray-900 mb-1">No entities yet</h3>
      <p className="text-sm text-gray-500 mb-5 max-w-xs">
        Import a CSV with your utility billing data, or add your first source manually.
      </p>
      <div className="flex gap-3">
        <Button variant="outline" onClick={onImport}><Upload className="h-4 w-4" />Import CSV</Button>
        <Button onClick={onAdd}><Plus className="h-4 w-4" />Add Entity</Button>
      </div>
    </div>
  )
}

function MapView({ entities }: { entities: Entity[] }) {
  const [Map, setMap] = useState<React.ComponentType<{ entities: Entity[] }> | null>(null)
  useEffect(() => {
    import('@/components/EntityMap').then(m => setMap(() => m.EntityMap))
  }, [])

  if (!Map) return <div className="h-96 rounded-xl bg-white border border-gray-200 flex items-center justify-center"><Skeleton className="h-full w-full rounded-xl" /></div>
  return <Map entities={entities} />
}
