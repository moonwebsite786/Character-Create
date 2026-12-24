'use client'

import { useEffect, useRef } from 'react'
// Copy koharu/koharu-bridge.js next to this component in your source tree.
import { connectKoharu } from './koharu-bridge.js'

/**
 * avatarBridgeRef gives your existing reply handler access to the bridge.
 */
export default function KoharuPanel({ avatarBridgeRef }) {
  const frameRef = useRef(null)

  useEffect(() => {
    const avatar = connectKoharu(frameRef.current)
    avatarBridgeRef.current = avatar

    return () => {
      avatar.destroy()
      if (avatarBridgeRef.current === avatar) avatarBridgeRef.current = null
    }
  }, [avatarBridgeRef])

  return (
    <iframe
      ref={frameRef}
      src="/koharu/embed.html"
      title="Koharu live avatar"
      style={{ display: 'block', width: '100%', height: '100%', border: 0 }}
    />
  )
}
