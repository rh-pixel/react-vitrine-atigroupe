import { useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { daysUntil, useApp } from '../store/AppStore'
import { Card } from '../components/ui'

const MONTHS = ['Janvier', 'Février', 'Mars', 'Avril', 'Mai', 'Juin', 'Juillet', 'Août', 'Septembre', 'Octobre', 'Novembre', 'Décembre']
const DAYS = ['Lun', 'Mar', 'Mer', 'Jeu', 'Ven', 'Sam', 'Dim']

/** Calendrier des échéances contractuelles avec alertes visuelles. */
export default function CalendarPage() {
  const { db } = useApp()
  const today = new Date()
  const [ym, setYm] = useState<[number, number]>([today.getFullYear(), today.getMonth()])
  const [year, month] = ym

  const events = useMemo(() => {
    const map = new Map<string, { id: number; title: string; ref: string; late: boolean; soon: boolean }[]>()
    db.contracts
      .filter((c) => !['archive', 'brouillon'].includes(c.status))
      .forEach((c) => {
        const key = c.endDate
        const d = daysUntil(c.endDate)
        const list = map.get(key) ?? []
        list.push({ id: c.id, title: c.title, ref: c.reference, late: d < 0, soon: d >= 0 && d <= 30 })
        map.set(key, list)
      })
    return map
  }, [db.contracts])

  const first = new Date(year, month, 1)
  const startOffset = (first.getDay() + 6) % 7 // lundi = 0
  const daysInMonth = new Date(year, month + 1, 0).getDate()
  const cells: (number | null)[] = [
    ...Array.from({ length: startOffset }, () => null),
    ...Array.from({ length: daysInMonth }, (_, i) => i + 1),
  ]
  while (cells.length % 7 !== 0) cells.push(null)

  const dateKey = (d: number) => `${year}-${String(month + 1).padStart(2, '0')}-${String(d).padStart(2, '0')}`
  const isToday = (d: number) => d === today.getDate() && month === today.getMonth() && year === today.getFullYear()

  const prev = () => setYm(month === 0 ? [year - 1, 11] : [year, month - 1])
  const next = () => setYm(month === 11 ? [year + 1, 0] : [year, month + 1])

  return (
    <>
      <div className="page-head">
        <div>
          <h1>Calendrier des échéances</h1>
          <div className="sub">Visualisez les échéances contractuelles — <span className="badge red">dépassée</span> <span className="badge orange">≤ 30 jours</span> <span className="badge blue">à venir</span></div>
        </div>
        <div className="btn-row">
          <button className="btn ghost" onClick={prev}>←</button>
          <b style={{ minWidth: 150, textAlign: 'center' }}>{MONTHS[month]} {year}</b>
          <button className="btn ghost" onClick={next}>→</button>
          <button className="btn ghost" onClick={() => setYm([today.getFullYear(), today.getMonth()])}>Aujourd'hui</button>
        </div>
      </div>
      <Card>
        <div className="cal-grid">
          {DAYS.map((d) => <div key={d} className="cal-head">{d}</div>)}
          {cells.map((d, i) => (
            <div key={i} className={`cal-cell ${d === null ? 'dim' : ''} ${d !== null && isToday(d) ? 'today' : ''}`}>
              {d !== null && (
                <>
                  <div className="d">{d}</div>
                  {(events.get(dateKey(d)) ?? []).map((e) => (
                    <Link key={e.id} to={`/contrats/${e.id}`} style={{ display: 'block' }}>
                      <div className={`cal-evt ${e.late ? 'late' : e.soon ? 'soon' : 'ok'}`} title={`${e.ref} — ${e.title}`}>
                        {e.title}
                      </div>
                    </Link>
                  ))}
                </>
              )}
            </div>
          ))}
        </div>
      </Card>
    </>
  )
}
