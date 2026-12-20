import React from 'react'
import ReactDOM from 'react-dom/client'
import App from './App'
import AudienceApp from './AudienceApp'
import './styles.css'

const sessionId = window.location.pathname.match(/^\/share\/([a-zA-Z0-9-]{8,64})\/?$/)?.[1]

ReactDOM.createRoot(document.getElementById('root')!).render(
  <React.StrictMode>
    {sessionId ? <AudienceApp sessionId={sessionId} /> : <App />}
  </React.StrictMode>,
)
