import { useEffect, useRef } from 'react'
import markup from './markup.html?raw'
import { runAudit } from './app.js'
import '../styles/audit.css'

export default function Audit() {
  const ran = useRef(false)
  useEffect(() => {
    if (ran.current) return        // run the page logic exactly once
    ran.current = true
    try { runAudit() } catch (e) { console.error(e) }
  }, [])
  // Inject the original, pixel-locked markup so the design is byte-for-byte identical.
  return <div dangerouslySetInnerHTML={{ __html: markup }} />
}
