// In-memory data store — initialised from seed data, persists within a server process
import type { Entity, Match, ConnectionRequest } from '@/types'
import { SEED_ENTITIES, SEED_MATCHES, SEED_CONNECTION_REQUESTS } from './seed-data'
import { computeMatches } from './matching-engine'

// Deep clone seed data so mutations don't affect the source
let entities: Entity[] = JSON.parse(JSON.stringify(SEED_ENTITIES))
let matches: Match[] = JSON.parse(JSON.stringify(SEED_MATCHES))
let connectionRequests: ConnectionRequest[] = JSON.parse(JSON.stringify(SEED_CONNECTION_REQUESTS))

let matchRadius = 2 // km

export function getEntities(): Entity[] {
  return entities
}

export function addEntity(entity: Omit<Entity, 'id' | 'created_at'>): Entity {
  const newEntity: Entity = {
    ...entity,
    id: `ent-${Date.now()}`,
    created_at: new Date().toISOString(),
  }
  entities.push(newEntity)
  // Recompute matches
  matches = computeMatches(entities, matchRadius)
  return newEntity
}

export function getMatches(radius?: number): Match[] {
  if (radius !== undefined && radius !== matchRadius) {
    matchRadius = radius
    matches = computeMatches(entities, matchRadius)
  }
  return matches
}

export function recomputeMatches(radius: number): Match[] {
  matchRadius = radius
  matches = computeMatches(entities, radius)
  return matches
}

export function getConnectionRequests(): ConnectionRequest[] {
  return connectionRequests
}

export function addConnectionRequest(req: Omit<ConnectionRequest, 'id' | 'created_at'>): ConnectionRequest {
  const newReq: ConnectionRequest = {
    ...req,
    id: `req-${Date.now()}`,
    created_at: new Date().toISOString(),
  }
  connectionRequests.push(newReq)
  return newReq
}

export function updateConnectionStatus(id: string, status: ConnectionRequest['status']): void {
  const req = connectionRequests.find(r => r.id === id)
  if (req) req.status = status
}

export function getStats() {
  const sources = entities.filter(e => e.type === 'source')
  const users = entities.filter(e => e.type === 'user')
  const dischargers = entities.filter(e => e.type === 'discharger')

  const totalSupply = sources.reduce((s, e) => s + e.volume_kld, 0)
  const totalDemand = users.reduce((s, e) => s + e.volume_kld, 0)
  const totalEffluent = dischargers.reduce((s, e) => s + e.volume_kld, 0)

  const savedKLD = matches.reduce((s, m) => {
    const vol = Math.min(m.source?.volume_kld ?? 0, m.user?.volume_kld ?? 0)
    return s + vol
  }, 0)

  const zones = [...new Set(entities.map(e => e.zone))]

  return {
    total_entities: entities.length,
    total_sources: sources.length,
    total_users: users.length,
    total_dischargers: dischargers.length,
    total_supply_kld: totalSupply,
    total_demand_kld: totalDemand,
    total_effluent_kld: totalEffluent,
    total_matches: matches.length,
    estimated_savings_kld: savedKLD,
    zones,
  }
}
