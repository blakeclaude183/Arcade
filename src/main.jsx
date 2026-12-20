import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { HashRouter, MemoryRouter } from 'react-router-dom'
import App from './App.jsx'
import { ArcadeProvider } from './context/ArcadeContext.jsx'
import './index.css'

// The hosted preview runs in a sandboxed frame where #/paths can't be used, so it routes in memory.
const Router = import.meta.env.VITE_MEMORY_ROUTER ? MemoryRouter : HashRouter

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <Router>
      <ArcadeProvider>
        <App />
      </ArcadeProvider>
    </Router>
  </StrictMode>
)
