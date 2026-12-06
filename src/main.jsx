import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import Clarity from '@microsoft/clarity'

import './index.css'
import App from './App.jsx'
import { PageTransitionRouter } from './components/PageTransition.jsx'
import { isFestive } from './lib/season.js'

// Festive colours and styles hang off this class (see .festive in index.css).
if (isFestive()) document.documentElement.classList.add('festive')

// Microsoft Clarity: production only, so local dev sessions don't pollute the data.
const clarityProjectId = import.meta.env.VITE_APP_CLARITY_PROJECT_ID
if (import.meta.env.PROD && clarityProjectId) {
  Clarity.init(clarityProjectId)
}

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <PageTransitionRouter>
      <App />
    </PageTransitionRouter>
  </StrictMode>,
)
