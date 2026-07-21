import { useState } from 'react'
import { useApp } from '../../store/AppStore'
import { Card, Field } from '../../components/ui'

/** Configuration générale de la plateforme. */
export default function Settings() {
  const { db, saveSettings, resetDemo } = useApp()
  const [s, setS] = useState({ ...db.settings })
  const [saved, setSaved] = useState(false)

  return (
    <>
      <div className="page-head">
        <div>
          <h1>Configuration des systèmes</h1>
          <div className="sub">Paramétrage général de la plateforme.</div>
        </div>
      </div>
      {saved && <div className="alert success">✅ Configuration enregistrée.</div>}
      <div className="grid cols-2">
        <Card title="Paramètres généraux">
          <Field label="Nom de l'organisation">
            <input value={s.organisation} onChange={(e) => setS({ ...s, organisation: e.target.value })} />
          </Field>
          <Field label="Email expéditeur des notifications">
            <input type="email" value={s.emailExpediteur} onChange={(e) => setS({ ...s, emailExpediteur: e.target.value })} />
          </Field>
          <Field label="Authentification à deux facteurs (2FA)">
            <select value={s.format2FA ? '1' : '0'} onChange={(e) => setS({ ...s, format2FA: e.target.value === '1' })}>
              <option value="0">Désactivée</option>
              <option value="1">Activée (email OTP)</option>
            </select>
          </Field>
          <button className="btn gold" onClick={() => { saveSettings(s); setSaved(true); setTimeout(() => setSaved(false), 2500) }}>💾 Enregistrer</button>
        </Card>
        <Card title="Sauvegarde & rétention">
          <Field label="Fréquence de sauvegarde">
            <select value={s.frequenceSauvegarde} onChange={(e) => setS({ ...s, frequenceSauvegarde: e.target.value as typeof s.frequenceSauvegarde })}>
              <option value="quotidienne">Quotidienne</option>
              <option value="hebdomadaire">Hebdomadaire</option>
            </select>
          </Field>
          <Field label="Rétention des sauvegardes (jours)" hint="Exigence cahier des charges : 30 jours minimum.">
            <input type="number" min={30} value={s.retentionJours} onChange={(e) => setS({ ...s, retentionJours: Number(e.target.value) })} />
          </Field>
          <div className="alert warn" style={{ marginTop: 8 }}>
            ⚠️ Zone démo : la réinitialisation efface toutes les données locales et restaure le jeu d'essai.
          </div>
          <button className="btn danger" onClick={() => { if (confirm('Réinitialiser toutes les données de démonstration ?')) resetDemo() }}>
            ♻ Réinitialiser les données de démonstration
          </button>
        </Card>
      </div>
    </>
  )
}
