import { useMemo } from 'react'
import { Download, Table2 } from 'lucide-react'
import type { GraphState } from '../types'

interface FinanceCanvasProps {
  state: GraphState
  translate?: (text: string) => string
}

function numericValue(value: string) {
  const match = value.replaceAll(',', '').match(/-?\d+(?:\.\d+)?/)
  return match ? Number(match[0]) : null
}

export function FinanceCanvas({ state, translate = (text) => text }: FinanceCanvasProps) {
  const model = useMemo(() => {
    const kpis = Object.entries(state).filter(([key]) => key.startsWith('metric.')).map(([key, value]) => ({ name: key.slice(7), value }))
    const rows = new Map<string, Record<string, string>>()
    for (const [key, value] of Object.entries(state)) {
      if (key.startsWith('metric.') || key.startsWith('canvas.')) continue
      let category = ''
      let metric = ''
      if (key.startsWith('series.')) {
        const parts = key.split('.')
        category = parts[1] || ''
        metric = parts.slice(2).join('.')
      } else if (key.includes('.') && numericValue(value) !== null) {
        const parts = key.split('.')
        category = parts[0]
        metric = parts.slice(1).join('.')
      }
      if (category && metric) rows.set(category, { ...(rows.get(category) || {}), [metric]: value })
    }
    const metrics = [...new Set([...rows.values()].flatMap((row) => Object.keys(row)))]
    const primaryMetric = metrics.sort((a, b) => {
      const count = (name: string) => [...rows.values()].filter((row) => numericValue(row[name] ?? '') !== null).length
      return count(b) - count(a)
    })[0]
    const maximum = Math.max(1, ...[...rows.values()].map((row) => Math.abs(numericValue(row[primaryMetric] ?? '') ?? 0)))
    return { kpis, rows, metrics, primaryMetric, maximum }
  }, [state])

  function downloadCsv() {
    const quote = (value: string) => `"${value.replaceAll('"', '""')}"`
    const lines = [['Category', ...model.metrics], ...[...model.rows].map(([category, row]) => [category, ...model.metrics.map((metric) => row[metric] || '')])]
    const url = URL.createObjectURL(new Blob([lines.map((line) => line.map(quote).join(',')).join('\n')], { type: 'text/csv' }))
    const anchor = document.createElement('a')
    anchor.href = url
    anchor.download = 'as-we-speak-finance.csv'
    anchor.click()
    URL.revokeObjectURL(url)
  }

  return (
    <section className="canvas-panel visual-panel" aria-label="Live finance view">
      <div className="canvas-toolbar">
        <div className="canvas-title"><Table2 size={15} /><span>{translate(state['canvas.title'] || 'Live financials')}</span></div>
        <div className="finance-actions">{state['canvas.unit'] && <span>{translate(state['canvas.unit'])}</span>}<button className="icon-button" onClick={downloadCsv} title="Download CSV" aria-label="Download CSV" disabled={!model.rows.size}><Download size={16} /></button></div>
      </div>
      <div className="finance-viewport">
        {!!model.kpis.length && <div className="kpi-grid">{model.kpis.slice(0, 4).map((kpi) => <div className="kpi" key={kpi.name}><span>{translate(kpi.name)}</span><strong>{translate(kpi.value)}</strong></div>)}</div>}
        {model.primaryMetric && (
          <section className="finance-chart">
            <div className="finance-section-heading"><h3>{translate(model.primaryMetric)}</h3><span>{translate(state['canvas.unit'] || 'Reported values')}</span></div>
            <div className="bar-rows">
              {[...model.rows].map(([category, row]) => {
                const numeric = numericValue(row[model.primaryMetric] || '')
                const width = numeric === null ? 0 : Math.max(1, Math.abs(numeric) / model.maximum * 100)
                return <div className="bar-row" key={category}><span>{translate(category)}</span><div className="bar-track"><i className={numeric !== null && numeric < 0 ? 'negative' : ''} style={{ width: `${width}%` }} /></div><strong>{translate(row[model.primaryMetric] || '—')}</strong></div>
              })}
            </div>
          </section>
        )}
        {!!model.rows.size && (
          <div className="finance-table-wrap">
            <table className="finance-table"><thead><tr><th>{translate('Category')}</th>{model.metrics.map((metric) => <th key={metric}>{translate(metric)}</th>)}</tr></thead><tbody>{[...model.rows].map(([category, row]) => <tr key={category}><th>{translate(category)}</th>{model.metrics.map((metric) => <td key={metric}>{translate(row[metric] || '—')}</td>)}</tr>)}</tbody></table>
          </div>
        )}
        {!model.rows.size && !model.kpis.length && <div className="visual-empty"><Table2 size={25} /><span>Share financial metrics to build a live table and chart.</span></div>}
      </div>
      <div className="canvas-caption"><span>{model.rows.size} reporting groups</span><span>{model.metrics.length} metrics</span><span className="caption-spacer" /><span>Source: spoken financial data</span></div>
    </section>
  )
}
