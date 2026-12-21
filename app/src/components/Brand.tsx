export function Brand({ workspace = false }: { workspace?: boolean } = {}) {
  return <div className="brand">
    <img className="brand-mark" src="/presentation-media/flow.svg" alt=""/>
    <span>As We Speak</span>
    {workspace && <span className="workspace-tagline">Live canvas/slide/diagram auto-edit</span>}
  </div>
}
