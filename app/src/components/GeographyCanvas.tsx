import { useMemo } from 'react'
import { geoNaturalEarth1, geoPath } from 'd3-geo'
import { feature } from 'topojson-client'
import { Download, Map as MapIcon } from 'lucide-react'
import world from 'world-atlas/countries-110m.json'
import type { FeatureCollection, GeoJsonProperties, Geometry } from 'geojson'
import type { Topology } from 'topojson-specification'
import type { GraphState } from '../types'

const topology = world as unknown as Topology
const countries = feature(topology, topology.objects.countries) as FeatureCollection<Geometry, GeoJsonProperties>
const projection = geoNaturalEarth1().fitExtent([[24, 28], [976, 474]], countries)
const path = geoPath(projection)
const aliases: Record<string, string> = {
  'united states': 'United States of America',
  usa: 'United States of America',
  uk: 'United Kingdom',
  'south korea': 'South Korea',
  russia: 'Russia',
  'czech republic': 'Czechia',
  'ivory coast': "Côte d'Ivoire",
}

interface GeographyCanvasProps {
  state: GraphState
  changedKeys?: Set<string>
  translate?: (text: string) => string
}

export function GeographyCanvas({ state, changedKeys = new Set(), translate = (text) => text }: GeographyCanvasProps) {
  const model = useMemo(() => {
    const places = Object.entries(state).filter(([key]) => key.startsWith('geo.')).map(([key, value]) => {
      const name = key.slice(4)
      const normalized = aliases[name.toLowerCase()] || name
      const country = countries.features.find((item) => item.properties?.name === normalized)
      return { key, name, value, country, center: country ? path.centroid(country) : null }
    })
    const routes = Object.entries(state).flatMap(([key, value]) => {
      const [from, to, ...rest] = key.split('>')
      if (rest.length || !from || !to) return []
      const source = places.find((place) => place.name === from)?.center
      const target = places.find((place) => place.name === to)?.center
      return source && target ? [{ key, value, source, target }] : []
    })
    return { places, routes }
  }, [state])

  function download() {
    const svg = document.querySelector<SVGSVGElement>('#geography-svg')
    if (!svg) return
    const url = URL.createObjectURL(new Blob([svg.outerHTML], { type: 'image/svg+xml' }))
    const anchor = document.createElement('a')
    anchor.href = url
    anchor.download = 'as-we-speak-map.svg'
    anchor.click()
    URL.revokeObjectURL(url)
  }

  return (
    <section className="canvas-panel visual-panel" aria-label="Live geography view">
      <div className="canvas-toolbar">
        <div className="canvas-title"><MapIcon size={15} /><span>{translate(state['canvas.title'] || 'Live geography')}</span></div>
        <button className="icon-button" onClick={download} title="Download map" aria-label="Download map"><Download size={16} /></button>
      </div>
      <div className="geography-viewport">
        <svg id="geography-svg" viewBox="0 0 1000 510" role="img" aria-label="World map generated from the conversation" xmlns="http://www.w3.org/2000/svg">
          <defs>
            <marker id="map-arrow" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="7" markerHeight="7" orient="auto"><path d="M 0 1 L 8 5 L 0 9" fill="none" stroke="#b45f46" strokeWidth="1.5" /></marker>
          </defs>
          <rect width="1000" height="510" fill="#f4f8f6" />
          <g className="world-countries">
            {countries.features.map((country, index) => {
              const active = model.places.find((place) => place.country === country)
              return <path key={`${country.id}-${index}`} d={path(country) || ''} className={active ? 'active' : ''} />
            })}
          </g>
          <g className="map-routes">
            {model.routes.map((route) => {
              const [x1, y1] = route.source
              const [x2, y2] = route.target
              const lift = Math.max(45, Math.abs(x2 - x1) * 0.22)
              return <path key={route.key} d={`M ${x1} ${y1} Q ${(x1 + x2) / 2} ${Math.min(y1, y2) - lift} ${x2} ${y2}`} markerEnd="url(#map-arrow)"><title>{translate(route.value)}</title></path>
            })}
          </g>
          <g className="map-labels">
            {model.places.filter((place) => place.center).map((place) => {
              const [x, y] = place.center!
              const fresh = changedKeys.has(place.key)
              return (
                <g key={place.key} className={fresh ? 'map-place fresh' : 'map-place'} transform={`translate(${x} ${y})`}>
                  <circle r="12" className="place-halo" /><circle r="4" className="place-dot" />
                  <g transform="translate(0 -43)">
                    <rect x="-67" y="-15" width="134" height={place.value ? 43 : 28} rx="6" />
                    <text textAnchor="middle" y="1" className="place-name">{translate(place.name)}</text>
                    {place.value && <text textAnchor="middle" y="18" className="place-value">{translate(place.value)}</text>}
                  </g>
                </g>
              )
            })}
          </g>
        </svg>
        {!model.places.length && <div className="visual-empty"><MapIcon size={25} /><span>Mention countries or trade routes to draw the map.</span></div>}
      </div>
      <div className="geo-legend">
        {model.places.slice(0, 6).map((place) => <span key={place.key}><i />{translate(place.name)}{place.value ? ` · ${translate(place.value)}` : ''}</span>)}
        {!model.places.length && <span>Natural Earth · 110m country boundaries</span>}
      </div>
    </section>
  )
}
