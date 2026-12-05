import { createRoot } from 'react-dom/client'
import { App } from './App'
import '@fontsource/outfit/400.css'
import '@fontsource/outfit/500.css'
import '@fontsource/outfit/600.css'
import '@fontsource/outfit/700.css'
import '@fontsource/barlow-condensed/700-italic.css'
import '@fontsource/barlow-condensed/800.css'
import './style.css'

const root=createRoot(document.getElementById('root')!)
root.render(<App/>)
if(import.meta.hot)import.meta.hot.dispose(()=>root.unmount())
