import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import "./Assets/Styles/global.css";
import "./Assets/Styles/spacer.css";
import App from './App.tsx'

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
)
