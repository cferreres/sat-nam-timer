import { useState, useEffect, useRef, useCallback } from 'react'
import { useGong } from '../hooks/useGong'
import { formatTime, scaledSeconds } from '../utils/time'

const SCALES = [40, 60, 80, 100, 120]

function useInterval(callback, delay) {
  const savedCb = useRef(callback)
  useEffect(() => { savedCb.current = callback })
  useEffect(() => {
    if (delay === null) return
    const id = setInterval(() => savedCb.current(), delay)
    return () => clearInterval(id)
  }, [delay])
}

export default function Timer({ cls, onBack }) {
  const { playGong, unlockAudio } = useGong()
  const intervals = cls.intervals || []

  const [scale, setScale] = useState(100)
  const [currentIndex, setCurrentIndex] = useState(0)
  const [timeRemaining, setTimeRemaining] = useState(
    () => scaledSeconds(intervals[0]?.duration || 0, 100)
  )
  const [isRunning, setIsRunning] = useState(false)
  const [isPaused, setIsPaused] = useState(false)
  const [finished, setFinished] = useState(false)
  const [isWarning, setIsWarning] = useState(false)

  const warningSentRef = useRef(false)
  const advancedRef = useRef(false)
  const timeRemainingRef = useRef(timeRemaining)
  timeRemainingRef.current = timeRemaining

  // Re-init when interval changes
  useEffect(() => {
    if (!intervals[currentIndex]) return
    const dur = scaledSeconds(intervals[currentIndex].duration, scale)
    setTimeRemaining(dur)
    setIsWarning(false)
    warningSentRef.current = false
    advancedRef.current = false
  }, [currentIndex]) // eslint-disable-line

  const onTick = useCallback(() => {
    const prev = timeRemainingRef.current
    if (prev <= 0) return

    const next = prev - 1
    setTimeRemaining(next)

    if (next <= 30 && next > 0 && !warningSentRef.current) {
      warningSentRef.current = true
      setIsWarning(true)
      playGong('warning')
    }

    if (next === 0 && !advancedRef.current) {
      advancedRef.current = true
      playGong('end')
      const nextIdx = currentIndex + 1
      if (nextIdx < intervals.length) {
        setTimeout(() => setCurrentIndex(nextIdx), 800)
      } else {
        setTimeout(() => { setIsRunning(false); setFinished(true) }, 800)
      }
    }
  }, [currentIndex, intervals.length, playGong])

  useInterval(onTick, isRunning && !isPaused ? 1000 : null)

  const totalRemaining =
    timeRemaining +
    intervals.slice(currentIndex + 1).reduce((s, iv) => s + scaledSeconds(iv.duration, scale), 0)

  const scaledDur = intervals[currentIndex]
    ? scaledSeconds(intervals[currentIndex].duration, scale)
    : 1
  const progress = scaledDur > 0 ? ((scaledDur - timeRemaining) / scaledDur) * 100 : 0

  const start = () => {
    unlockAudio()
    setIsRunning(true)
    setIsPaused(false)
  }

  const stop = () => {
    if (!confirm('¿Detener la clase?')) return
    setIsRunning(false)
    setIsPaused(false)
    setFinished(false)
    setCurrentIndex(0)
    setTimeRemaining(scaledSeconds(intervals[0]?.duration || 0, scale))
    setIsWarning(false)
    warningSentRef.current = false
    advancedRef.current = false
  }

  const changeScale = (newScale) => {
    const dur = intervals[currentIndex]?.duration || 0
    const oldScaled = scaledSeconds(dur, scale)
    const elapsed = oldScaled - timeRemaining
    const fraction = oldScaled > 0 ? elapsed / oldScaled : 0
    const newScaled = scaledSeconds(dur, newScale)
    const newRemaining = Math.max(1, Math.round(newScaled * (1 - fraction)))
    setScale(newScale)
    setTimeRemaining(newRemaining)
    if (newRemaining <= 30) {
      warningSentRef.current = true
      setIsWarning(true)
    }
  }

  const currentIv = intervals[currentIndex]

  if (finished) {
    return (
      <div className="screen finished-screen">
        <div className="header">
          <button className="btn-icon" onClick={onBack}>←</button>
          <span className="header-title">Clase completada</span>
        </div>
        <div className="finished-body">
          <div className="finished-title">Sat Nam</div>
          <div className="finished-subtitle">{cls.name}</div>
          <button className="btn btn-gold" style={{ maxWidth: 240 }} onClick={onBack}>
            Volver
          </button>
        </div>
      </div>
    )
  }

  return (
    <div className="timer-screen">
      <div className="header">
        <button className="btn-icon" onClick={onBack}>←</button>
        <div style={{ flex: 1 }}>
          <div className="timer-class-name">{cls.name}</div>
          <div className="timer-total">Restante total: {formatTime(totalRemaining)}</div>
        </div>
      </div>

      <div className="timer-main">
        {currentIv && (
          <>
            <div className="timer-interval-name">
              {currentIv.name || `Intervalo ${currentIndex + 1}`}
              <span className="timer-interval-counter"> {currentIndex + 1}/{intervals.length}</span>
            </div>
            {currentIv.description && (
              <div className="timer-interval-desc">{currentIv.description}</div>
            )}
            <div className={`timer-countdown${isWarning ? ' warning' : ''}`}>
              {formatTime(timeRemaining)}
            </div>
            <div className="timer-progress-bar">
              <div className="timer-progress-fill" style={{ width: `${Math.min(100, progress)}%` }} />
            </div>
            {intervals[currentIndex + 1] && (
              <div className="timer-next">
                Siguiente: <span>{intervals[currentIndex + 1].name || `Intervalo ${currentIndex + 2}`}</span>
                {' · '}{formatTime(scaledSeconds(intervals[currentIndex + 1].duration, scale))}
              </div>
            )}
          </>
        )}
      </div>

      <div className="timer-intervals-list">
        {intervals.map((iv, i) => (
          <div
            key={iv.id || i}
            className={`timer-interval-row${i < currentIndex ? ' done' : i === currentIndex ? ' current' : ' upcoming'}`}
          >
            <div className="interval-dot" />
            <span style={{ flex: 1, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
              {iv.name || `Intervalo ${i + 1}`}
            </span>
            <span className="interval-row-time">
              {formatTime(scaledSeconds(iv.duration, scale))}
            </span>
          </div>
        ))}
      </div>

      <div className="timer-controls">
        <div className="scale-buttons">
          {SCALES.map(s => (
            <button
              key={s}
              className={`scale-btn ${scale === s ? 'active' : ''}`}
              onClick={() => changeScale(s)}
            >
              {s}%
            </button>
          ))}
        </div>
        {!isRunning ? (
          <button className="btn btn-gold" onClick={start}>▶ Iniciar</button>
        ) : (
          <div className="timer-control-row">
            <button className="btn btn-outline" onClick={() => setIsPaused(p => !p)} style={{ flex: 1 }}>
              {isPaused ? '▶ Continuar' : '⏸ Pausar'}
            </button>
            <button className="btn btn-danger btn-sm" onClick={stop} style={{ flex: 0.5, padding: '14px 8px' }}>
              ■ Detener
            </button>
          </div>
        )}
      </div>
    </div>
  )
}
