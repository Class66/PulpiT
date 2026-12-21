import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import '@pulpit/layout/ui/tokens.css'
import '@pulpit/layout/ui/page.css'
import { App } from './app.tsx'
import { fetchServerDesk } from './server-desk.ts'

const rootElement = document.getElementById('root')

if (!rootElement) {
  throw new Error('Root element #root was not found')
}

createRoot(rootElement).render(
  <StrictMode>
    <App loadServerDesk={fetchServerDesk} />
  </StrictMode>
)
