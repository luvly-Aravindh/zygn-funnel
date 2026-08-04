import { useEffect, useRef } from 'react'
import markup from './markup.html?raw'
import { runThanks } from './app.js'
import '../styles/thanks.css'

export default function ThankYou() {
  const ran = useRef(false)
  useEffect(() => {
    if (ran.current) return        // run the page logic exactly once
    ran.current = true
    try { runThanks() } catch (e) { console.error(e) }
  }, [])
  // Inject the original, pixel-locked markup so the design is byte-for-byte identical.
  return <div dangerouslySetInnerHTML={{ __html: markup }} />
}
