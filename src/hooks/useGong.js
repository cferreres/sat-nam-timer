import { useRef, useCallback } from 'react'

export function useGong() {
  const ctxRef = useRef(null)

  const getCtx = useCallback(() => {
    if (!ctxRef.current) {
      ctxRef.current = new (window.AudioContext || window.webkitAudioContext)()
    }
    if (ctxRef.current.state === 'suspended') ctxRef.current.resume()
    return ctxRef.current
  }, [])

  const unlockAudio = useCallback(() => {
    try { getCtx() } catch (e) {}
  }, [getCtx])

  const playGong = useCallback((type = 'end') => {
    try {
      const ctx = getCtx()
      const now = ctx.currentTime
      const isWarning = type === 'warning'

      // Tibetan bowl harmonic ratios
      const harmonics = isWarning
        ? [[1, 0.4], [2.756, 0.2], [5.404, 0.08]]
        : [[1, 0.55], [2.756, 0.3], [5.404, 0.12], [8.933, 0.05]]

      const baseFreq = isWarning ? 330 : 165
      const duration = isWarning ? 2 : 4.5

      const masterGain = ctx.createGain()
      masterGain.connect(ctx.destination)
      masterGain.gain.setValueAtTime(0.75, now)

      harmonics.forEach(([ratio, vol]) => {
        const osc = ctx.createOscillator()
        const gain = ctx.createGain()
        osc.connect(gain)
        gain.connect(masterGain)

        osc.type = 'sine'
        osc.frequency.value = baseFreq * ratio

        gain.gain.setValueAtTime(0, now)
        gain.gain.linearRampToValueAtTime(vol, now + 0.012)
        gain.gain.exponentialRampToValueAtTime(0.0001, now + duration)

        osc.start(now)
        osc.stop(now + duration + 0.1)
      })
    } catch (e) {
      console.warn('Audio error:', e)
    }
  }, [getCtx])

  return { playGong, unlockAudio }
}
