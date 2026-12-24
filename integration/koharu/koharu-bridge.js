const channel = 'tsukinagi-koharu-v1'
const mediaGraphs = new WeakMap()
let sharedContext

function graphFor(audio) {
  const existing = mediaGraphs.get(audio)
  if (existing) return existing

  const AudioContextClass = window.AudioContext || window.webkitAudioContext
  if (!AudioContextClass) throw new Error('Web Audio is unavailable in this browser.')
  sharedContext ??= new AudioContextClass()

  const analyser = sharedContext.createAnalyser()
  analyser.fftSize = 1024
  const source = sharedContext.createMediaElementSource(audio)
  source.connect(analyser)
  analyser.connect(sharedContext.destination)

  const graph = { context: sharedContext, analyser, source }
  mediaGraphs.set(audio, graph)
  return graph
}

function validateAudioURL(audio, allowCorsAudio) {
  if (audio.srcObject) return
  const url = audio.src || audio.currentSrc || audio.querySelector('source[src]')?.src
  if (!url) throw new Error('Set the reply audio URL before attaching Koharu.')
  const parsed = new URL(url, window.location.href)
  if (parsed.origin === window.location.origin || parsed.protocol === 'data:') return
  if (allowCorsAudio && audio.crossOrigin !== null) return
  throw new Error('Use a same-origin TTS URL or Blob URL. CORS audio requires explicit opt-in.')
}

/**
 * Connect the same-origin Koharu iframe to the audio your chat already plays.
 * This bridge only sends animation levels to the iframe.
 */
export function connectKoharu(frame) {
  const origin = new URL(frame.src, window.location.href).origin
  if (origin !== window.location.origin) {
    throw new Error('Serve Koharu from the same origin as the chat page.')
  }

  let animationId = 0
  let selectedOutfit
  let lastLevel = -1
  let lastSentAt = -Infinity

  function send(type, details) {
    frame.contentWindow?.postMessage({ channel, type, ...details }, origin)
  }

  function publishLevel(level, now = performance.now()) {
    // Send silence immediately, reduce message rate during continuous speech.
    if (level === 0 && lastLevel === 0) return
    if (level > 0 && lastLevel > 0 && now - lastSentAt < 32) return
    lastLevel = level
    lastSentAt = now
    send('voice', { level })
  }

  function stopSampling() {
    cancelAnimationFrame(animationId)
    publishLevel(0)
  }

  function attachAnalyser(analyser, isSpeaking = () => true) {
    stopSampling()
    const samples = new Float32Array(analyser.fftSize)
    function sample(now) {
      let level = 0
      if (isSpeaking()) {
        analyser.getFloatTimeDomainData(samples)
        let sum = 0
        for (const value of samples) sum += value * value
        level = Math.min(1, Math.max(0, (Math.sqrt(sum / samples.length) - .009) * 12))
      }
      publishLevel(level, now)
      animationId = requestAnimationFrame(sample)
    }
    animationId = requestAnimationFrame(sample)
  }

  function syncFrame() {
    if (selectedOutfit) send('outfit', { outfit: selectedOutfit })
    send('voice', { level: Math.max(lastLevel, 0) })
  }

  frame.addEventListener('load', syncFrame)

  return {
    async attachAudio(audio, { allowCorsAudio = false } = {}) {
      validateAudioURL(audio, allowCorsAudio)
      stopSampling()
      const graph = graphFor(audio)
      attachAnalyser(graph.analyser, () => !audio.paused && !audio.ended && !audio.muted && audio.volume > 0)
      try {
        await graph.context.resume()
      } catch (error) {
        stopSampling()
        throw error
      }
    },

    // For a player that already routes audio through its own Web Audio graph.
    attachAnalyser,

    setOutfit(outfit) {
      if (!['midnight', 'rose', 'jade'].includes(outfit)) {
        throw new RangeError('Choose midnight, rose or jade.')
      }
      selectedOutfit = outfit
      send('outfit', { outfit })
    },

    destroy() {
      stopSampling()
      frame.removeEventListener('load', syncFrame)
      // Keep the existing player's output connected when the panel is hidden.
    }
  }
}
