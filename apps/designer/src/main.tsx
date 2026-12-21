import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import '@pulpit/layout/ui/tokens.css'
import '@pulpit/layout/ui/page.css'
import { App } from './app.tsx'
import { downloadFile } from './desk-file/download-file.ts'

const rootElement = document.getElementById('root')

if (!rootElement) {
  throw new Error('Root element #root was not found')
}

createRoot(rootElement).render(
  <StrictMode>
    <App storage={window.localStorage} download={downloadFile} />
  </StrictMode>
)
