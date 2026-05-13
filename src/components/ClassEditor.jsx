import { useState } from 'react'
import { doc, setDoc, addDoc, collection } from 'firebase/firestore'
import { db } from '../firebase'
import { formatTime, totalSeconds, scaledSeconds } from '../utils/time'

const SCALES = [40, 60, 80, 100, 120]

function newInterval() {
  return { id: crypto.randomUUID(), name: '', description: '', duration: 180 }
}

function IntervalItem({ interval, index, total, onChange, onRemove, onMove }) {
  const mins = Math.floor(interval.duration / 60)
  const secs = interval.duration % 60

  const setMins = (v) => {
    const m = Math.max(0, Math.min(99, parseInt(v) || 0))
    onChange({ ...interval, duration: m * 60 + secs })
  }
  const setSecs = (v) => {
    const s = Math.max(0, Math.min(59, parseInt(v) || 0))
    onChange({ ...interval, duration: mins * 60 + s })
  }

  return (
    <div className="interval-item">
      <div className="interval-header">
        <div className="interval-number">{index + 1}</div>
        <input
          className="interval-name-input"
          placeholder="Nombre del intervalo"
          value={interval.name}
          onChange={e => onChange({ ...interval, name: e.target.value })}
        />
        <div className="interval-move-btns">
          <button className="btn-move" onClick={() => onMove(index, -1)} disabled={index === 0}>▲</button>
          <button className="btn-move" onClick={() => onMove(index, 1)} disabled={index === total - 1}>▼</button>
        </div>
        <button className="btn-remove" onClick={() => onRemove(index)}>✕</button>
      </div>

      <textarea
        className="interval-desc-input"
        placeholder="Descripción (opcional)"
        value={interval.description}
        onChange={e => onChange({ ...interval, description: e.target.value })}
        rows={2}
      />

      <div className="duration-inputs">
        <input
          className="duration-input"
          type="number"
          min="0"
          max="99"
          value={mins}
          onChange={e => setMins(e.target.value)}
        />
        <span className="duration-sep">:</span>
        <input
          className="duration-input"
          type="number"
          min="0"
          max="59"
          value={String(secs).padStart(2, '0')}
          onChange={e => setSecs(e.target.value)}
        />
        <span className="duration-unit">min : seg</span>
      </div>
    </div>
  )
}

export default function ClassEditor({ user, cls, onBack, onRun }) {
  const [name, setName] = useState(cls?.name || '')
  const [intervals, setIntervals] = useState(
    cls?.intervals?.length ? cls.intervals : [newInterval()]
  )
  const [scale, setScale] = useState(100)
  const [saving, setSaving] = useState(false)

  const total = scaledSeconds(totalSeconds(intervals), scale)

  const updateInterval = (index, updated) =>
    setIntervals(prev => prev.map((iv, i) => (i === index ? updated : iv)))

  const removeInterval = (index) => {
    if (intervals.length <= 1) return
    setIntervals(prev => prev.filter((_, i) => i !== index))
  }

  const moveInterval = (index, dir) => {
    setIntervals(prev => {
      const arr = [...prev]
      const ni = index + dir
      if (ni < 0 || ni >= arr.length) return arr
      ;[arr[index], arr[ni]] = [arr[ni], arr[index]]
      return arr
    })
  }

  const saveClass = async () => {
    setSaving(true)
    try {
      const data = { name: name || 'Sin nombre', intervals, updatedAt: Date.now() }
      let savedId = cls?.id
      if (cls?.id) {
        await setDoc(doc(db, 'users', user.uid, 'classes', cls.id), data, { merge: true })
      } else {
        data.createdAt = Date.now()
        const ref = await addDoc(collection(db, 'users', user.uid, 'classes'), data)
        savedId = ref.id
      }
      return { id: savedId, ...data }
    } catch {
      alert('Error al guardar. Verificá tu conexión.')
      return null
    } finally {
      setSaving(false)
    }
  }

  const handleSave = async () => {
    const saved = await saveClass()
    if (saved) onBack()
  }

  const handleRun = async () => {
    const saved = await saveClass()
    if (saved) onRun(saved)
  }

  return (
    <div className="screen">
      <div className="header">
        <button className="btn-icon" onClick={onBack}>←</button>
        <span className="header-title">{cls?.id ? 'Editar clase' : 'Nueva clase'}</span>
      </div>

      <div className="editor-content">
        <div className="card">
          <div className="card-title">Nombre de la clase</div>
          <input
            className="class-name-input"
            placeholder="Ej: Meditación matutina"
            value={name}
            onChange={e => setName(e.target.value)}
          />
        </div>

        <div className="total-time-section">
          <div className="total-time-label">Tiempo total</div>
          <div className="total-time-value">{formatTime(total)}</div>
          <div className="scale-buttons">
            {SCALES.map(s => (
              <button
                key={s}
                className={`scale-btn ${scale === s ? 'active' : ''}`}
                onClick={() => setScale(s)}
              >
                {s}%
              </button>
            ))}
          </div>
        </div>

        <div className="card">
          <div className="intervals-header">
            <div className="card-title" style={{ margin: 0 }}>Intervalos</div>
          </div>
          {intervals.map((iv, i) => (
            <IntervalItem
              key={iv.id}
              interval={iv}
              index={i}
              total={intervals.length}
              onChange={updated => updateInterval(i, updated)}
              onRemove={removeInterval}
              onMove={moveInterval}
            />
          ))}
          <button className="btn btn-outline" onClick={() => setIntervals(p => [...p, newInterval()])} style={{ marginTop: 8 }}>
            + Agregar intervalo
          </button>
        </div>
      </div>

      <div className="editor-actions">
        <button className="btn btn-outline" onClick={handleSave} disabled={saving}>
          {saving ? '...' : 'Guardar'}
        </button>
        <button className="btn btn-gold" onClick={handleRun} disabled={saving}>
          ▶ Iniciar
        </button>
      </div>
    </div>
  )
}
