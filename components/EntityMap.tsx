'use client'
import React, { useEffect } from 'react'
import type { Entity } from '@/types'
import { entityTypeColor } from '@/lib/utils'
import { END_USE_LABEL } from '@/lib/tier-standards'

// Leaflet must be loaded client-side only
let L: typeof import('leaflet') | null = null

function getLeaflet() {
  if (typeof window === 'undefined') return null
  if (L) return L
  return null
}

export function EntityMap({ entities }: { entities: Entity[] }) {
  const mapRef = React.useRef<HTMLDivElement>(null)
  const leafletMap = React.useRef<import('leaflet').Map | null>(null)
  const markers = React.useRef<import('leaflet').CircleMarker[]>([])

  useEffect(() => {
    let mounted = true
    ;(async () => {
      const leaflet = await import('leaflet')
      await import('leaflet/dist/leaflet.css')
      L = leaflet
      if (!mounted || !mapRef.current || leafletMap.current) return

      const map = leaflet.map(mapRef.current, {
        center: [13.032, 77.522],
        zoom: 13,
        zoomControl: true,
      })

      leaflet.tileLayer(
        'https://{s}.basemaps.cartocdn.com/light_all/{z}/{x}/{y}{r}.png',
        { attribution: '© OpenStreetMap © CARTO', subdomains: 'abcd', maxZoom: 19 }
      ).addTo(map)

      leafletMap.current = map
    })()
    return () => { mounted = false }
  }, [])

  useEffect(() => {
    if (!leafletMap.current || !L) return
    // Remove old markers
    markers.current.forEach(m => m.remove())
    markers.current = []

    entities.forEach(entity => {
      if (!L || !leafletMap.current) return
      const color = entityTypeColor(entity.type)
      const marker = L.circleMarker([entity.lat, entity.lng], {
        radius: Math.max(6, Math.min(18, Math.log(entity.volume_kld + 1) * 2)),
        fillColor: color,
        color: color,
        weight: 2,
        opacity: 0.9,
        fillOpacity: 0.5,
      })

      const popupContent = `
        <div style="min-width:180px;">
          <div style="font-weight:600;color:#111827;margin-bottom:4px;">${entity.name}</div>
          <div style="font-size:11px;color:#6b7280;margin-bottom:6px;text-transform:capitalize;">${entity.type}${entity.subtype ? ` · ${entity.subtype.replace('_', ' ')}` : ''}</div>
          <div style="font-size:12px;color:#374151;"><b>${entity.volume_kld} KLD</b></div>
          ${entity.end_use ? `<div style="font-size:11px;color:#6b7280;margin-top:2px;">End use: ${END_USE_LABEL[entity.end_use]}</div>` : ''}
          ${entity.quality ? `<div style="font-size:11px;color:#6b7280;margin-top:2px;">BOD: ${entity.quality.bod} mg/L · TSS: ${entity.quality.tss} mg/L</div>` : ''}
          ${entity.tier ? `<div style="margin-top:4px;"><span style="background:${color}22;color:${color};border:1px solid ${color}44;padding:1px 6px;border-radius:4px;font-size:10px;font-weight:600;">Tier ${entity.tier}</span></div>` : ''}
        </div>
      `

      marker.bindPopup(popupContent, { className: 'cascade-popup' })
      marker.addTo(leafletMap.current!)
      markers.current.push(marker)
    })
  }, [entities])

  return (
    <div className="rounded-xl overflow-hidden border border-gray-200" style={{ height: 480 }}>
      <div ref={mapRef} style={{ height: '100%', width: '100%' }} />
      <div className="absolute bottom-4 left-4 z-[1000] flex gap-2">
        {[
          { type: 'source', label: 'Source', color: '#0D9488' },
          { type: 'user', label: 'User', color: '#1D4ED8' },
          { type: 'discharger', label: 'Discharger', color: '#9A3412' },
        ].map(({ type, label, color }) => (
          <div key={type} className="flex items-center gap-1.5 rounded-lg bg-white px-2.5 py-1.5 text-xs text-gray-700 border border-gray-300">
            <div className="h-2 w-2 rounded-full" style={{ backgroundColor: color }} />
            {label}
          </div>
        ))}
      </div>
    </div>
  )
}
