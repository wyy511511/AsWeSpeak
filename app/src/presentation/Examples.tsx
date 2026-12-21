import { useState } from 'react'
import { ChartNoAxesCombined, ExternalLink } from 'lucide-react'
import { details, recordings } from './recordings'

const visuals = import.meta.glob<string>('../../../Speak10/visuals/*.svg', { eager: true, query: '?url', import: 'default' })
const brandIcons = [
  'discord.png', 'livekit.png', 'stripe.png', 'stripe.png', 'cloudflare.png',
  'usgs.ico', 'weaviate.ico', null, 'slack.png', 'microsoft.ico',
]
const cases = [
  ['Discord', 'Reading messages at scale'], ['LiveKit', 'Voice agent turn handling'],
  ['Stripe', 'Order fulfillment'], ['Stripe', 'Live database migration'],
  ['Cloudflare', 'Request privacy'], ['USGS', 'Water cycle'],
  ['Weaviate', 'Hybrid search'], ['Founder–investor pitch', 'Investor pitch'],
  ['Slack', 'Revenue expansion'], ['Microsoft', 'FY25 Q4 earnings'],
].map(([org, title], i) => ({
  org, title, icon: brandIcons[i], image: visuals['../../../Speak10/visuals/' + String(i + 1).padStart(2, '0') + '.svg'],
}))

export function Opening({ show }: { show: (src: string) => void }) {
  return <>
    <h1>Turn a spoken explanation into a diagram/slide that changes as the speaker thinks out loud.</h1>
    <p>Show buyers how your product fits, in their own language.</p>
    <div className="talk-four">
      {(['Technical sales', 'Education', 'Investor pitches', 'Earnings calls']).map((label, i) => {
        const item = cases[[1, 5, 7, 9][i]]
        return <button key={label} onClick={() => show(item.image)}>
          <span>
            <b>{label}</b>
            <small>
              {item.icon ? <img src={'/presentation-media/brands/' + item.icon} alt=""/> : <ChartNoAxesCombined size={17}/>}
              {['LiveKit', 'USGS', 'Sample startup', 'Microsoft FY25 Q4'][i]}
            </small>
          </span>
          <img src={item.image} alt={item.title}/>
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
    <h1>Where did the ground truth come from?</h1>
    <p>Cases use official sources from real business use cases, including engineering posts from Discord, Stripe and Cloudflare, and Microsoft’s earnings call.</p>
    <div className="talk-cases">
      {cases.map(({ org, title, icon }, i) =>
        <button key={title} title={title} aria-pressed={selected === i} onClick={() => setSelected(i)}>
          {icon ? <img src={'/presentation-media/brands/' + icon} alt=""/> : <ChartNoAxesCombined size={21}/>}
          <b>{org}</b><small>{String(i + 1).padStart(2, '0')}</small>
        </button>)}
    </div>
    <button className="talk-zoom" onClick={() => show(item.image)}><img src={item.image} alt={item.title}/></button>
    <div className="talk-case-links">
      <b>{item.title}</b>
      <Sources index={selected}/>
      <a href={details(recordings[selected].id)} target="_blank" rel="noreferrer">Replay requests &amp; accuracy <ExternalLink size={15}/></a>
    </div>
  </>
}

export function Sources({ index }: { index: number }) {
  const recording = recordings[index]
  if (!recording.sources.length) return <span>Original synthetic data</span>
  return <>{recording.sources.map(({ url, title }, i) =>
    <a key={url} href={url} title={title} target="_blank" rel="noreferrer">
      {recording.id === '10' ? ['Earnings call', 'Metrics', 'Release'][i] :
        recording.id === '02' ? ['Speech generation', 'Turn handling'][i] :
        recording.id === '06' ? ['USGS diagram', 'Groundwater'][i] :
        cases[index].org + (recording.id === '09' ? ' 10-K' : ' source')}
      <ExternalLink size={13}/>
    </a>)}</>
}
