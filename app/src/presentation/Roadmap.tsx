import { useState } from 'react'
import { ArrowDown } from 'lucide-react'
import { architecture } from './LiveDemo'

export function Roadmap({ show }: { show: (src: string) => void }) {
  const [future, setFuture] = useState(false)
  return <>
    <h1>{future ? 'What can update before the phrase ends?' : 'How speech becomes a shared visual'}</h1>
    <div className="talk-switch">
      <button aria-pressed={!future} onClick={() => setFuture(false)}>Current architecture</button>
      <button aria-pressed={future} onClick={() => setFuture(true)}>Proposed voice workflow</button>
    </div>
    {future ? <div className="talk-future">
      <b>Streaming speech → partial transcript</b>
      <ArrowDown aria-hidden="true"/>
      <div className="talk-branches">
        <div><b>Known object</b><span>“Look at the river…”</span><ArrowDown/><strong>Highlight it locally</strong></div>
        <div><b>New relationship</b><span>“The river flows into the ocean.”</span><ArrowDown/><strong>Ask Fireworks for an edit</strong></div>
      </div>
      <ArrowDown aria-hidden="true"/>
      <b>Live canvas ↔ background consistency check</b>
    </div> : <button className="talk-zoom" onClick={() => show(architecture)}><img src={architecture} alt="Live system, future streaming voice AI and Codex development path"/></button>}
    <p className="talk-caption">{future ? 'Proposed experiment. Keep highlights temporary until the speaker finishes. Validate structural edits before sharing them.' :
      'Today the app sends completed phrases to Fireworks. The dashed line shows a future streaming voice integration.'}</p>
  </>
}
