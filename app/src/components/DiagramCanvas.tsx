import { useMemo, useState } from 'react'
import { Download, Maximize2, Minus, Plus } from 'lucide-react'
import type { GraphState } from '../types'
import { GeographyCanvas } from './GeographyCanvas'
import { FinanceCanvas } from './FinanceCanvas'

interface DiagramCanvasProps {
  state: GraphState
  changedKeys?: Set<string>
  isExample?: boolean
  translate?: (text: string) => string
}

interface NodeLayout {
  id: string
  label: string
  x: number
  y: number
  rank: number
}

const NODE_WIDTH = 174
const NODE_HEIGHT = 66
const COLUMN_GAP = 116
const ROW_GAP = 42

function layoutGraph(state: GraphState) {
  const edges = Object.entries(state).flatMap(([key, label]) => {
    const parts = key.split('>')
    return parts.length === 2 && parts.every(Boolean)
      ? [{ key, from: parts[0], to: parts[1], label }]
      : []
  })
  const labels = new Map<string, string>()
  for (const [key, label] of Object.entries(state)) {
    if (key.startsWith('node.')) labels.set(key.slice(5), label)
  }
  for (const edge of edges) {
    if (!labels.has(edge.from)) labels.set(edge.from, edge.from)
    if (!labels.has(edge.to)) labels.set(edge.to, edge.to)
  }

  const nodes = [...labels.keys()]
  const outgoing = new Map(nodes.map((node) => [node, [] as string[]]))
  const indegree = new Map(nodes.map((node) => [node, 0]))
  for (const edge of edges) {
    if (edge.from === edge.to) continue
    outgoing.get(edge.from)?.push(edge.to)
    indegree.set(edge.to, (indegree.get(edge.to) ?? 0) + 1)
  }

  const ranks = new Map(nodes.map((node) => [node, 0]))
  const queue = nodes.filter((node) => indegree.get(node) === 0)
  const visited = new Set<string>()
  while (queue.length) {
    const node = queue.shift()!
    visited.add(node)
    for (const next of outgoing.get(node) ?? []) {
      ranks.set(next, Math.max(ranks.get(next) ?? 0, (ranks.get(node) ?? 0) + 1))
      indegree.set(next, (indegree.get(next) ?? 1) - 1)
      if (indegree.get(next) === 0) queue.push(next)
    }
  }
  const maxRank = Math.max(0, ...ranks.values())
  nodes.filter((node) => !visited.has(node)).forEach((node) => ranks.set(node, maxRank))

  const columns = new Map<number, string[]>()
  for (const node of nodes) {
    const rank = ranks.get(node) ?? 0
    columns.set(rank, [...(columns.get(rank) ?? []), node])
  }
  const columnCount = Math.max(1, ...columns.keys()) + 1
  const rowCount = Math.max(1, ...[...columns.values()].map((column) => column.length))
  const width = Math.max(640, columnCount * NODE_WIDTH + (columnCount - 1) * COLUMN_GAP + 120)
  const height = Math.max(410, rowCount * NODE_HEIGHT + (rowCount - 1) * ROW_GAP + 120)
  const layouts = new Map<string, NodeLayout>()

  for (const [rank, column] of columns) {
    const contentHeight = column.length * NODE_HEIGHT + (column.length - 1) * ROW_GAP
    column.forEach((id, index) => {
      layouts.set(id, {
        id,
        label: labels.get(id) ?? id,
        rank,
        x: 60 + NODE_WIDTH / 2 + rank * (NODE_WIDTH + COLUMN_GAP),
        y: (height - contentHeight) / 2 + NODE_HEIGHT / 2 + index * (NODE_HEIGHT + ROW_GAP),
      })
    })
  }
  return { edges, layouts, width, height }
}

function edgePath(from: NodeLayout, to: NodeLayout) {
  const sameRank = from.rank === to.rank
  if (sameRank) {
    const x = from.x + NODE_WIDTH / 2
    return `M ${x} ${from.y} C ${x + 90} ${from.y}, ${to.x + NODE_WIDTH / 2 + 90} ${to.y}, ${to.x + NODE_WIDTH / 2} ${to.y}`
  }
  const startX = from.x + NODE_WIDTH / 2
  const endX = to.x - NODE_WIDTH / 2
  const curve = Math.max(48, (endX - startX) * 0.48)
  return `M ${startX} ${from.y} C ${startX + curve} ${from.y}, ${endX - curve} ${to.y}, ${endX} ${to.y}`
}

export function DiagramCanvas({ state, changedKeys = new Set(), isExample = false, translate = (text) => text }: DiagramCanvasProps) {
  const [zoom, setZoom] = useState(1)
  const graph = useMemo(() => layoutGraph(state), [state])
  if (state['canvas.type'] === 'map') return <GeographyCanvas state={state} changedKeys={changedKeys} translate={translate} />
  if (state['canvas.type'] === 'finance') return <FinanceCanvas state={state} translate={translate} />
  const viewWidth = graph.width / zoom
  const viewHeight = graph.height / zoom
  const viewX = (graph.width - viewWidth) / 2
  const viewY = (graph.height - viewHeight) / 2

  function downloadSvg() {
    const svg = document.querySelector<SVGSVGElement>('#diagram-svg')
    if (!svg) return
    const clone = svg.cloneNode(true) as SVGSVGElement
    clone.setAttribute('xmlns', 'http://www.w3.org/2000/svg')
    clone.setAttribute('width', String(graph.width))
    clone.setAttribute('height', String(graph.height))
    clone.setAttribute('viewBox', `0 0 ${graph.width} ${graph.height}`)
    const url = URL.createObjectURL(new Blob([clone.outerHTML], { type: 'image/svg+xml' }))
    const anchor = document.createElement('a')
    anchor.href = url
    anchor.download = 'as-we-speak-diagram.svg'
    anchor.click()
    URL.revokeObjectURL(url)
  }

  return (
    <section className="canvas-panel" aria-label="Live diagram">
      <div className="canvas-toolbar">
        <div className="canvas-title">
          <span className={`status-dot ${isExample ? 'example' : ''}`} />
          <span>{isExample ? 'Example canvas' : 'Live canvas'}</span>
        </div>
        <div className="canvas-actions">
          <span className="zoom-value">{Math.round(zoom * 100)}%</span>
          <button className="icon-button" onClick={() => setZoom((value) => Math.max(0.6, value - 0.1))} title="Zoom out" aria-label="Zoom out"><Minus size={16} /></button>
          <button className="icon-button" onClick={() => setZoom((value) => Math.min(1.6, value + 0.1))} title="Zoom in" aria-label="Zoom in"><Plus size={16} /></button>
          <button className="icon-button" onClick={() => setZoom(1)} title="Fit diagram" aria-label="Fit diagram"><Maximize2 size={16} /></button>
          <span className="toolbar-divider" />
          <button className="icon-button" onClick={downloadSvg} title="Download SVG" aria-label="Download SVG" disabled={!graph.layouts.size}><Download size={16} /></button>
        </div>
      </div>
      <div className="diagram-viewport">
        {graph.layouts.size ? (
          <svg
            id="diagram-svg"
            viewBox={`${viewX} ${viewY} ${viewWidth} ${viewHeight}`}
            role="img"
            aria-label="Diagram generated from the current conversation"
          >
            <defs>
              <marker id="arrow" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse">
                <path d="M 0 1 L 8 5 L 0 9" fill="none" stroke="#799087" strokeWidth="1.5" />
              </marker>
              <marker id="arrow-fresh" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse">
                <path d="M 0 1 L 8 5 L 0 9" fill="none" stroke="#34765a" strokeWidth="1.5" />
              </marker>
            </defs>
            <g className="edges">
              {graph.edges.map((edge) => {
                const from = graph.layouts.get(edge.from)!
                const to = graph.layouts.get(edge.to)!
                const path = edgePath(from, to)
                const fresh = changedKeys.has(edge.key)
                const middleX = (from.x + to.x) / 2
                const middleY = (from.y + to.y) / 2 - 12
                return (
                  <g key={edge.key} className={fresh ? 'edge fresh' : 'edge'}>
                    <path d={path} markerEnd={`url(#${fresh ? 'arrow-fresh' : 'arrow'})`} />
                    <g transform={`translate(${middleX} ${middleY})`}>
                      <rect x={-(edge.label.length * 3.4 + 12)} y="-11" width={edge.label.length * 6.8 + 24} height="22" rx="6" />
                      <text textAnchor="middle" dominantBaseline="central">{translate(edge.label)}</text>
                    </g>
                  </g>
                )
              })}
            </g>
            <g className="nodes">
              {[...graph.layouts.values()].map((node) => {
                const fresh = graph.edges.some((edge) => changedKeys.has(edge.key) && (edge.from === node.id || edge.to === node.id))
                return (
                  <g key={node.id} className={fresh ? 'node fresh' : 'node'} transform={`translate(${node.x - NODE_WIDTH / 2} ${node.y - NODE_HEIGHT / 2})`}>
                    <rect width={NODE_WIDTH} height={NODE_HEIGHT} rx="8" />
                    <circle cx="20" cy="22" r="4" />
                    <text className="node-label" x={NODE_WIDTH / 2} y="27" textAnchor="middle">{translate(node.label)}</text>
                    <text className="node-type" x={NODE_WIDTH / 2} y="47" textAnchor="middle">{node.rank === 0 ? 'INPUT' : node.rank === Math.max(...[...graph.layouts.values()].map((item) => item.rank)) ? 'OUTPUT' : 'PROCESS'}</text>
                  </g>
                )
              })}
            </g>
          </svg>
        ) : (
          <div className="empty-canvas">
            <div className="empty-symbol" aria-hidden="true"><span /><span /><span /></div>
            <h2>Give your ideas a shape.</h2>
            <p>Start speaking. Your diagram will build itself<br />as your thinking unfolds.</p>
          </div>
        )}
      </div>
      <div className="canvas-caption">
        <span>{graph.layouts.size} nodes</span>
        <span>{graph.edges.length} connections</span>
        <span className="caption-spacer" />
        <span>Changes appear as you speak</span>
      </div>
    </section>
  )
}
