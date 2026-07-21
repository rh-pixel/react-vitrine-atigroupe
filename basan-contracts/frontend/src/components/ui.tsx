import type { ReactNode } from 'react'
import type { ContractStatus } from '../types'
import { STATUS_LABELS } from '../types'

// ─── Petits composants UI réutilisables ──────────────────────────────────────

const STATUS_COLOR: Record<ContractStatus, string> = {
  brouillon: 'gray',
  soumis: 'blue',
  en_redaction: 'violet',
  en_validation: 'orange',
  valide: 'green',
  rejete: 'red',
  signe: 'gold',
  actif: 'green',
  expire: 'red',
  resilie: 'red',
  archive: 'gray',
}

export function StatusBadge({ status }: { status: ContractStatus }) {
  return <span className={`badge ${STATUS_COLOR[status]}`}>{STATUS_LABELS[status]}</span>
}

export function Badge({ color, children }: { color: string; children: ReactNode }) {
  return <span className={`badge ${color}`}>{children}</span>
}

export function StatCard({ icon, value, label, tint }: { icon: string; value: ReactNode; label: string; tint: string }) {
  return (
    <div className="card stat">
      <div className="stat-ico" style={{ background: tint }}>{icon}</div>
      <div>
        <div className="stat-val">{value}</div>
        <div className="stat-lbl">{label}</div>
      </div>
    </div>
  )
}

export function Card({ title, actions, children, className }: { title?: ReactNode; actions?: ReactNode; children: ReactNode; className?: string }) {
  return (
    <div className={`card ${className ?? ''}`}>
      {title !== undefined && (
        <div className="card-head">
          <h3>{title}</h3>
          {actions}
        </div>
      )}
      <div className="card-body">{children}</div>
    </div>
  )
}

export function Modal({ title, onClose, children, footer, large }: { title: ReactNode; onClose: () => void; children: ReactNode; footer?: ReactNode; large?: boolean }) {
  return (
    <div className="modal-overlay" onClick={onClose}>
      <div className={`modal ${large ? 'lg' : ''}`} onClick={(e) => e.stopPropagation()}>
        <div className="modal-head">
          <h3>{title}</h3>
          <button className="modal-close" onClick={onClose} aria-label="Fermer">✕</button>
        </div>
        <div className="modal-body">{children}</div>
        {footer && <div className="modal-foot">{footer}</div>}
      </div>
    </div>
  )
}

export function Empty({ icon = '📄', text }: { icon?: string; text: string }) {
  return (
    <div className="empty">
      <div className="big">{icon}</div>
      <div>{text}</div>
    </div>
  )
}

export function Steps({ labels, current }: { labels: string[]; current: number }) {
  return (
    <div className="steps">
      {labels.map((l, i) => (
        <div key={l} data-n={i + 1} className={`step ${i < current ? 'done' : i === current ? 'current' : ''}`}>
          {l}
        </div>
      ))}
    </div>
  )
}

export function Field({ label, hint, children }: { label: string; hint?: string; children: ReactNode }) {
  return (
    <div className="field">
      <label>{label}</label>
      {children}
      {hint && <div className="hint">{hint}</div>}
    </div>
  )
}

/** Barre horizontale simple pour les statistiques */
export function BarRow({ label, value, max, color }: { label: string; value: number; max: number; color?: string }) {
  const pct = max > 0 ? Math.max(4, Math.round((value / max) * 100)) : 4
  return (
    <div className="bar-row">
      <div className="bar-lbl">{label}</div>
      <div className="bar-track">
        <div className="bar-fill" style={{ width: `${pct}%`, background: color }}>{value}</div>
      </div>
    </div>
  )
}

/** Donut SVG minimaliste (répartition) */
export function Donut({ data }: { data: { label: string; value: number; color: string }[] }) {
  const total = data.reduce((s, d) => s + d.value, 0) || 1
  let acc = 0
  const R = 60, C = 2 * Math.PI * R
  return (
    <div style={{ display: 'flex', gap: 24, alignItems: 'center', flexWrap: 'wrap' }}>
      <svg width="160" height="160" viewBox="0 0 160 160">
        <circle cx="80" cy="80" r={R} fill="none" stroke="#f1f5f9" strokeWidth="26" />
        {data.map((d) => {
          const frac = d.value / total
          const dash = `${frac * C} ${C}`
          const offset = -acc * C
          acc += frac
          return (
            <circle key={d.label} cx="80" cy="80" r={R} fill="none" stroke={d.color} strokeWidth="26"
              strokeDasharray={dash} strokeDashoffset={offset} transform="rotate(-90 80 80)" />
          )
        })}
        <text x="80" y="86" textAnchor="middle" fontSize="24" fontWeight="700" fill="#10243e">{total}</text>
      </svg>
      <div className="donut-legend">
        {data.map((d) => (
          <div key={d.label}>
            <span className="sw" style={{ background: d.color }} />
            {d.label} — <b>{d.value}</b>
          </div>
        ))}
      </div>
    </div>
  )
}
