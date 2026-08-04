import { useEffect, useRef } from 'react'
import markupRaw from './markup.html?raw'
import { runEditorial } from './app.js'
import '../styles/editorial.css'
import heroImg from '../Hero.png'
import founderImg from '../founder.png'
import dashboardImg from '../zygn-pipeline-dashboard.png'

// The markup is injected as a raw string, so Vite never rewrites the image
// paths inside it. Swap them here for the hashed, base-aware asset URLs so
// the hero and founder photos resolve on any deploy path.
const markup = markupRaw
  .replace('../Hero.png', heroImg)
  .replace('../founder.png', founderImg)
  .replace('../zygn-pipeline-dashboard.png', dashboardImg)
  
export default function Editorial() {
  const ran = useRef(false)
  useEffect(() => {
    if (ran.current) return        // run the page logic exactly once
    ran.current = true
    try { runEditorial() } catch (e) { console.error(e) }
  }, [])
  // Inject the original, pixel-locked markup so the design is byte-for-byte identical.
  return <div dangerouslySetInnerHTML={{ __html: markup }} />
}
