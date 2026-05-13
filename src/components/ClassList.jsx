import { useState, useEffect } from 'react'
import { collection, onSnapshot, deleteDoc, doc } from 'firebase/firestore'
import { db, auth } from '../firebase'
import { formatTime, totalSeconds } from '../utils/time'

export default function ClassList({ user, onEdit, onRun, onLogout }) {
  const [classes, setClasses] = useState([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    const ref = collection(db, 'users', user.uid, 'classes')
    const unsub = onSnapshot(ref, snap => {
      const data = snap.docs.map(d => ({ id: d.id, ...d.data() }))
      data.sort((a, b) => (b.updatedAt || 0) - (a.updatedAt || 0))
      setClasses(data)
      setLoading(false)
    })
    return unsub
  }, [user.uid])

  const deleteClass = async (e, id) => {
    e.stopPropagation()
    if (!confirm('¿Eliminar esta clase?')) return
    await deleteDoc(doc(db, 'users', user.uid, 'classes', id))
  }

  return (
    <div className="screen">
      <div className="header">
        <span className="header-title">Sat Nam Timer</span>
        <button className="btn-icon" onClick={() => onEdit(null)} title="Nueva clase">＋</button>
        <button className="btn-icon" onClick={() => { auth.signOut(); onLogout() }} title="Salir">⏏</button>
      </div>

      <div className="classes-content">
        {loading ? (
          <div className="loading-inline">Cargando...</div>
        ) : classes.length === 0 ? (
          <div className="empty-state">
            <div className="empty-icon">🕉️</div>
            <p>No tenés clases guardadas.</p>
            <p style={{ marginTop: 8 }}>Tocá <strong>＋</strong> para crear tu primera clase.</p>
          </div>
        ) : (
          classes.map(cls => (
            <div className="class-card" key={cls.id} onClick={() => onEdit(cls)}>
              <div className="class-card-info">
                <div className="class-card-name">{cls.name || 'Sin nombre'}</div>
                <div className="class-card-meta">
                  <span>{cls.intervals?.length || 0} intervalos</span>
                  <span>{formatTime(totalSeconds(cls.intervals || []))}</span>
                </div>
              </div>
              <div className="class-card-actions">
                <button
                  className="btn btn-gold btn-sm"
                  onClick={e => { e.stopPropagation(); onRun(cls) }}
                >
                  ▶
                </button>
                <button
                  className="btn btn-danger btn-sm"
                  onClick={e => deleteClass(e, cls.id)}
                >
                  ✕
                </button>
              </div>
            </div>
          ))
        )}
      </div>
    </div>
  )
}
