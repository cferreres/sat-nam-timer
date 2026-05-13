import { useState, useEffect } from 'react'
import { onAuthStateChanged } from 'firebase/auth'
import { auth } from './firebase'
import Auth from './components/Auth'
import ClassList from './components/ClassList'
import ClassEditor from './components/ClassEditor'
import Timer from './components/Timer'

export default function App() {
  const [user, setUser] = useState(undefined) // undefined = loading
  const [view, setView] = useState('classes')
  const [selectedClass, setSelectedClass] = useState(null)

  useEffect(() => {
    const unsub = onAuthStateChanged(auth, (u) => setUser(u ?? null))
    return unsub
  }, [])

  if (user === undefined) {
    return <div className="loading">☯</div>
  }

  if (!user) {
    return <Auth onLogin={setUser} />
  }

  const openEditor = (cls) => {
    setSelectedClass(cls)
    setView('editor')
  }

  const openTimer = (cls) => {
    setSelectedClass(cls)
    setView('timer')
  }

  return (
    <div className="app">
      {view === 'classes' && (
        <ClassList
          user={user}
          onEdit={openEditor}
          onRun={openTimer}
          onLogout={() => setUser(null)}
        />
      )}
      {view === 'editor' && (
        <ClassEditor
          user={user}
          cls={selectedClass}
          onBack={() => setView('classes')}
          onRun={openTimer}
        />
      )}
      {view === 'timer' && (
        <Timer
          cls={selectedClass}
          onBack={() => setView('editor')}
        />
      )}
    </div>
  )
}
