import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useApp } from '../store/AppStore'
import { ENTITIES } from '../types'
import { Field } from '../components/ui'

export default function Login() {
  const { login, register, resetDemo } = useApp()
  const navigate = useNavigate()
  const [tab, setTab] = useState<'login' | 'register'>('login')
  const [error, setError] = useState('')
  const [success, setSuccess] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [fullName, setFullName] = useState('')
  const [entity, setEntity] = useState<string>(ENTITIES[0])
  const [forgot, setForgot] = useState(false)

  const doLogin = (e: React.FormEvent) => {
    e.preventDefault()
    setError(''); setSuccess('')
    const r = login(email, password)
    if (r.ok) navigate('/')
    else setError(r.error ?? 'Erreur')
  }

  const doRegister = (e: React.FormEvent) => {
    e.preventDefault()
    setError(''); setSuccess('')
    if (password.length < 6) { setError('Le mot de passe doit contenir au moins 6 caractères.'); return }
    const r = register(fullName, email, password, entity)
    if (r.ok) {
      setSuccess('Compte créé. Il sera actif après validation par un administrateur.')
      setTab('login')
    } else setError(r.error ?? 'Erreur')
  }

  return (
    <div className="auth-wrap">
      <div className="auth-hero">
        <div className="brand-logo" style={{ width: 52, height: 52, fontSize: 24 }}>B</div>
        <h1>Plateforme de gestion des contrats juridiques</h1>
        <p>Le référentiel contractuel unique du Groupe BASAN : centralisation, sécurité et automatisation du cycle de vie de vos contrats.</p>
        <ul>
          <li>Référentiel contractuel centralisé et sécurisé</li>
          <li>Workflows de validation paramétrables</li>
          <li>Alertes automatiques sur les échéances (J-90 → J-7)</li>
          <li>Bibliothèque de modèles et clauses juridiques</li>
          <li>Traçabilité complète et reporting</li>
        </ul>
      </div>
      <div className="auth-panel">
        <div className="card auth-card">
          <div className="card-body">
            <h2 style={{ marginBottom: 4 }}>Bienvenue</h2>
            <p style={{ color: 'var(--muted)', marginTop: 0, fontSize: 13 }}>Accédez à votre espace contractuel</p>
            <div className="tabs">
              <button className={`tab ${tab === 'login' ? 'active' : ''}`} onClick={() => { setTab('login'); setError(''); setForgot(false) }}>Connexion</button>
              <button className={`tab ${tab === 'register' ? 'active' : ''}`} onClick={() => { setTab('register'); setError(''); setSuccess(''); setForgot(false) }}>Inscription</button>
            </div>

            {error && <div className="alert error">{error}</div>}
            {success && <div className="alert success">{success}</div>}

            {forgot ? (
              <div>
                <Field label="Email">
                  <input type="email" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="votre.email@basan.com" />
                </Field>
                <button className="btn gold" style={{ width: '100%' }}
                  onClick={() => { setSuccess('Si un compte existe pour cet email, un lien de réinitialisation a été envoyé.'); setForgot(false) }}>
                  Envoyer le lien de réinitialisation
                </button>
                <p style={{ textAlign: 'center', marginTop: 12 }}>
                  <a href="#" onClick={(e) => { e.preventDefault(); setForgot(false) }}>← Retour à la connexion</a>
                </p>
              </div>
            ) : tab === 'login' ? (
              <form onSubmit={doLogin}>
                <Field label="Email">
                  <input type="email" required value={email} onChange={(e) => setEmail(e.target.value)} placeholder="votre.email@basan.com" />
                </Field>
                <Field label="Mot de passe">
                  <input type="password" required value={password} onChange={(e) => setPassword(e.target.value)} placeholder="••••••••" />
                </Field>
                <button className="btn gold" style={{ width: '100%', justifyContent: 'center' }} type="submit">Se connecter</button>
                <p style={{ textAlign: 'center', marginTop: 12, fontSize: 13 }}>
                  <a href="#" onClick={(e) => { e.preventDefault(); setForgot(true); setError(''); setSuccess('') }}>Mot de passe oublié ?</a>
                </p>
              </form>
            ) : (
              <form onSubmit={doRegister}>
                <Field label="Nom complet">
                  <input required value={fullName} onChange={(e) => setFullName(e.target.value)} placeholder="Prénom Nom" />
                </Field>
                <Field label="Email professionnel">
                  <input type="email" required value={email} onChange={(e) => setEmail(e.target.value)} placeholder="votre.email@basan.com" />
                </Field>
                <Field label="Entité">
                  <select value={entity} onChange={(e) => setEntity(e.target.value)}>
                    {ENTITIES.map((en) => <option key={en}>{en}</option>)}
                  </select>
                </Field>
                <Field label="Mot de passe" hint="6 caractères minimum">
                  <input type="password" required value={password} onChange={(e) => setPassword(e.target.value)} placeholder="••••••••" />
                </Field>
                <div className="alert info" style={{ fontSize: 12.5 }}>
                  ⚠️ L'accès à la plateforme nécessite une validation préalable de votre compte par un administrateur.
                </div>
                <button className="btn gold" style={{ width: '100%', justifyContent: 'center' }} type="submit">Créer mon compte</button>
              </form>
            )}

            <div className="demo-hint">
              <b>Comptes de démonstration</b> (mot de passe : <code>demo123</code>)<br />
              <code>admin@basan.com</code> · <code>juridique@basan.com</code> · <code>n1@basan.com</code> · <code>client@basan.com</code>
              <br />
              <a href="#" onClick={(e) => { e.preventDefault(); resetDemo(); setSuccess('Données de démonstration réinitialisées.') }}>Réinitialiser les données de démo</a>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}
