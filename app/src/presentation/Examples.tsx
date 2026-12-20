import { useState } from 'react'
import { ExternalLink } from 'lucide-react'
import { DiagramCanvas } from '../components/DiagramCanvas'
import type { GraphState } from '../types'

const visuals = import.meta.glob<string>('../../../Speak10/visuals/*.svg', { eager: true, query: '?url', import: 'default' })
const cases = [
  ['Discord', 'Reading messages at scale'], ['LiveKit', 'Voice agent turn handling'],
  ['Stripe', 'Order fulfillment'], ['Stripe', 'Live database migration'],
  ['Cloudflare', 'Request privacy'], ['USGS', 'Water cycle'],
  ['Weaviate', 'Hybrid search'], ['Sample data', 'Investor pitch'],
  ['Slack', 'Revenue expansion'], ['Microsoft', 'FY25 Q4 earnings'],
].map(([org, title], i) => ({
  org, title, image: visuals['../../../Speak10/visuals/' + String(i + 1).padStart(2, '0') + '.svg'],
}))

export function Opening({ show }: { show: (src: string) => void }) {
  return <>
    <h1>Show buyers how your product fits.</h1>
    <p>As We Speak turns your answers into live diagrams and charts, in your audience’s language.</p>
    <div className="talk-four">
      {(['Technical sales', 'Education', 'Investor pitches', 'Earnings calls']).map((label, i) => {
        const item = cases[[1, 5, 7, 9][i]]
        return <button key={label} onClick={() => show(item.image)}>
          <span><b>{label}</b><small>{item.org}</small></span><img src={item.image} alt={item.title}/>
        </button>
      })}
    </div>
    <small>Four reference visuals from Speak10</small>
  </>
}

export function Tools({ show }: { show: (src: string) => void }) {
  const [tool, setTool] = useState(0)
  const item = [
    { name: 'Excalidraw', src: '/presentation-media/excalidraw.png', link: 'https://github.com/excalidraw/excalidraw' },
    { name: 'draw.io', src: '/presentation-media/drawio.png', link: 'https://www.drawio.com/docs/getting-started/' },
  ][tool]
  return <>
    <h1>What happens when the buyer asks a new question?</h1>
    <p>Keep explaining. As We Speak draws the next connection while you talk.</p>
    <div className="talk-live-bar">
      <div className="talk-switch">{['Excalidraw','draw.io'].map((name,i) =>
        <button key={name} aria-pressed={tool === i} onClick={() => setTool(i)}>{name}</button>)}</div>
      <a href={item.link} target="_blank" rel="noreferrer">Official {item.name} image <ExternalLink size={15}/></a>
    </div>
    <button className="talk-zoom" onClick={() => show(item.src)}><img src={item.src} alt={item.name + ' editor preview'}/></button>
  </>
}

export function Cases({ show }: { show: (src: string) => void }) {
  const [selected, setSelected] = useState(0)
  const item = cases[selected]
  return <>
    <h1>Ten tests of visual accuracy</h1>
    <p>Engineering posts, product documentation, a science lesson, financial reports and a sample investor pitch.</p>
    <div className="talk-cases">
      {cases.map(({ org, title }, i) => <button key={title} title={title} aria-pressed={selected === i} onClick={() => setSelected(i)}>{i + 1} · {org}</button>)}
    </div>
    <button className="talk-zoom" onClick={() => show(item.image)}><img src={item.image} alt={item.title}/></button>
    <small>Speak10 reference {selected + 1} / 10 · {item.org} · {item.title}</small>
  </>
}

// Public demo snapshots render with the app's real map and finance components.
// The presenter graph and the audience session are never reset by an example.
const geography: GraphState = {
  'canvas.type': 'map', 'canvas.title': 'Global trade', 'geo.China': 'exporter',
  'geo.Germany': 'importer', 'geo.United States': 'importer',
  'China>Germany': 'ships goods to', 'China>United States': 'ships goods to',
}
const finance: GraphState = {
  'canvas.type': 'finance', 'canvas.unit': 'USD billions',
  'series.Cloud.Revenue': '120', 'series.Cloud.Growth': '21%',
  'series.Productivity.Revenue': '80', 'series.Productivity.Growth': '14%',
  'metric.Total revenue': '$245 billion',
}

export function Example({ id, show }: { id: string; show: (src: string) => void }) {
  const [reference, setReference] = useState(false)
  if (id === 'pitch') return <>
    <h1>Both channels improved. Why did conversion fall?</h1>
    <button className="talk-zoom" onClick={() => show(cases[7].image)}><img src={cases[7].image} alt="Two-quarter signup and conversion funnel"/></button>
    <p>Self-service grew from 10% to 90% of signups. Its lower conversion rate pulled the overall average down.</p>
    <small>Speak10 · Illustrative investor pitch</small>
  </>
  const map = id === 'education'
  const item = cases[map ? 5 : 9]
  return <>
    <h1>{map ? (reference ? 'Where does the rain go?' : 'One exporter, two trade routes') :
      (reference ? 'Microsoft’s results and outlook' : 'Which business grew faster?')}</h1>
    <div className="talk-switch">
      <button aria-pressed={!reference} onClick={() => setReference(false)}>Saved example</button>
      <button aria-pressed={reference} onClick={() => setReference(true)}>{item.org} reference</button>
    </div>
    {reference ? <button className="talk-zoom" onClick={() => show(item.image)}><img src={item.image} alt={item.title}/></button> :
      <DiagramCanvas state={map ? geography : finance}/>}
    <p>{map ? (reference ? 'Rain reaches rivers through runoff or underground flow.' : 'Trace the routes from China to Germany and the United States.') :
      (reference ? 'The blue column shows next quarter’s guidance alongside reported results.' : 'In this sample report, Cloud grew 21% and Productivity grew 14%.')}</p>
  </>
}
