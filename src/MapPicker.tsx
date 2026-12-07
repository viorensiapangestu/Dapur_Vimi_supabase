import { useEffect, useRef } from 'react'
import L from 'leaflet'
import 'leaflet/dist/leaflet.css'

// DAPUR VIMI pickup point: President University Canteen (approximate map position)
export const STORE = { lat: -6.2843, lng: 107.1696 }
export type LatLng = { lat: number; lng: number }
export const distKm = (a: LatLng, b: LatLng) => {
  const r = (d: number) => (d * Math.PI) / 180
  const h = Math.sin(r(b.lat - a.lat) / 2) ** 2 + Math.cos(r(a.lat)) * Math.cos(r(b.lat)) * Math.sin(r(b.lng - a.lng) / 2) ** 2
  return Math.round(2 * 6371 * Math.asin(Math.sqrt(h)) * 10) / 10
}
const pin = (color: string, label = '') => L.divIcon({ className: '', iconSize: [28, 28], iconAnchor: [14, 28], html: `<div style="width:28px;height:28px;border-radius:50% 50% 50% 0;transform:rotate(-45deg);background:${color};border:3px solid #fff;box-shadow:0 2px 6px rgba(0,0,0,.35)"></div>${label}` })

export function MapPicker({ value, onChange }: { value: LatLng | null; onChange: (p: LatLng) => void }) {
  const el = useRef<HTMLDivElement>(null); const map = useRef<L.Map | null>(null); const mk = useRef<L.Marker | null>(null); const cb = useRef(onChange); cb.current = onChange
  const place = (p: LatLng) => {
    if (!map.current) return
    if (mk.current) mk.current.setLatLng(p)
    else {
      mk.current = L.marker(p, { draggable: true, icon: pin('#F47A18') }).addTo(map.current)
      mk.current.on('dragend', () => { const q = mk.current!.getLatLng(); cb.current({ lat: q.lat, lng: q.lng }) })
    }
  }
  useEffect(() => {
    const m = L.map(el.current!, { zoomControl: true }).setView(value || STORE, 16); map.current = m
    L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', { maxZoom: 19, attribution: '&copy; OpenStreetMap contributors' }).addTo(m)
    L.marker(STORE, { icon: pin('#7E8645'), interactive: false, keyboard: false }).addTo(m).bindTooltip('DAPUR VIMI', { permanent: false })
    if (value) place(value)
    m.on('click', (e: L.LeafletMouseEvent) => { place(e.latlng); cb.current({ lat: e.latlng.lat, lng: e.latlng.lng }) })
    setTimeout(() => m.invalidateSize(), 300)
    return () => { m.remove(); map.current = null; mk.current = null }
  }, [])
  useEffect(() => { if (value && map.current) { place(value); map.current.setView(value, Math.max(map.current.getZoom(), 16)) } }, [value?.lat, value?.lng])
  return <div ref={el} className="relative z-0 isolate h-64 w-full rounded-2xl overflow-hidden bg-white" role="application" aria-label="Delivery location map. Tap to place a pin." />
}
