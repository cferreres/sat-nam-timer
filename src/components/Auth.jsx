import { useState } from 'react'
import { createUserWithEmailAndPassword, signInWithEmailAndPassword } from 'firebase/auth'
import { auth } from '../firebase'

const ERROR_MSGS = {
  'auth/email-already-in-use': 'Ya existe una cuenta con ese email.',
  'auth/invalid-email': 'Email inválido.',
  'auth/weak-password': 'La contraseña debe tener al menos 6 caracteres.',
  'auth/user-not-found': 'No existe cuenta con ese email.',
  'auth/wrong-password': 'Contraseña incorrecta.',
  'auth/invalid-credential': 'Email o contraseña incorrectos.',
}

export default function Auth({ onLogin }) {
  const [isRegister, setIsRegister] = useState(false)
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)

  const submit = async (e) => {
    e.preventDefault()
    setError('')
    setLoading(true)
    try {
      const fn = isRegister ? createUserWithEmailAndPassword : signInWithEmailAndPassword
      const cred = await fn(auth, email, password)
      onLogin(cred.user)
    } catch (err) {
      setError(ERROR_MSGS[err.code] || 'Error al ingresar. Intentá de nuevo.')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="auth-screen">
      <div className="auth-brand">Sat Nam</div>
      <div className="auth-tagline">Kundalini Yoga Timer</div>

      <form className="auth-form" onSubmit={submit}>
        {error && <div className="auth-error">{error}</div>}

        <div className="input-group">
          <label className="input-label">Email</label>
          <input
            className="input"
            type="email"
            placeholder="tu@email.com"
            value={email}
            onChange={e => setEmail(e.target.value)}
            required
            autoComplete="email"
          />
        </div>

        <div className="input-group">
          <label className="input-label">Contraseña</label>
          <input
            className="input"
            type="password"
            placeholder="••••••"
            value={password}
            onChange={e => setPassword(e.target.value)}
            required
            autoComplete={isRegister ? 'new-password' : 'current-password'}
          />
        </div>

        <button className="btn btn-gold" type="submit" disabled={loading}>
          {loading ? '...' : isRegister ? 'Crear cuenta' : 'Entrar'}
        </button>

        <div className="auth-toggle">
          {isRegister ? '¿Ya tenés cuenta? ' : '¿No tenés cuenta? '}
          <button type="button" onClick={() => { setIsRegister(r => !r); setError('') }}>
            {isRegister ? 'Iniciá sesión' : 'Registrate'}
          </button>
        </div>
      </form>
    </div>
  )
}
