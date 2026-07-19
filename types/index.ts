export type EntityType = 'source' | 'user' | 'discharger'

export type SourceSubtype =
  | 'municipal_stp'
  | 'industrial_stp'
  | 'municipal_supply'
  | 'rainwater'
  | 'groundwater'

export type UserEndUse =
  | 'drinking'
  | 'flushing'
  | 'irrigation'
  | 'cooling'
  | 'recharge'
  | 'discharge'

export type TierLevel = 1 | 2 | 3 | 4 | 5 | 6

export interface WaterQuality {
  bod: number         // mg/L
  tss: number         // mg/L
  pathogen_count: number // MPN/100mL
  salinity: number    // ppm TDS
}

export interface Entity {
  id: string
  name: string
  type: EntityType
  subtype?: SourceSubtype
  end_use?: UserEndUse
  lat: number
  lng: number
  volume_kld: number
  quality?: WaterQuality
  current_source?: string
  tier?: TierLevel
  zone: string
  created_at: string
}

export interface TierStandard {
  tier: TierLevel
  name: string
  description: string
  max_bod: number
  max_tss: number
  max_pathogen: number
  max_salinity: number
  suitable_for: UserEndUse[]
  color: string
  bgColor: string
  textColor: string
}

export interface Match {
  id: string
  source_id: string
  user_id: string
  distance_km: number
  volume_match_pct: number
  treatment_gap: number
  treatment_steps: string[]
  source?: Entity
  user?: Entity
}

export interface ConnectionRequest {
  id: string
  supplier_id: string
  seeker_id: string
  supplier_name?: string
  seeker_name?: string
  message: string
  status: 'pending' | 'reviewed' | 'connected'
  created_at: string
}

export interface Stats {
  total_entities: number
  total_sources: number
  total_users: number
  total_dischargers: number
  total_supply_kld: number
  total_demand_kld: number
  total_effluent_kld: number
  total_matches: number
  estimated_savings_kld: number
  zones: string[]
}
