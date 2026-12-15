import React, { useEffect, useState } from 'react'
import { REPORTS_API } from '../reportsApi.js'

// JK_PUBLIC_STATS_V1: real running totals from the hub (GET /api/web/stats). Hidden until they load.
const fmt = n => Number(n || 0).toLocaleString('en-US')

export default function StatsSection() {
  const [s, setS] = useState(null)
  useEffect(() => {
    let live = true
    fetch(`${REPORTS_API}/api/web/stats`)
      .then(r => (r.ok ? r.json() : null))
      .then(d => live && d && typeof d.orders === 'number' && setS(d))
      .catch(() => {})
    return () => { live = false }
  }, [])
  if (!s || !s.orders) return null

  const tiles = [
    { label: 'Total orders', value: s.orders, note: 'All orders, all services' },
    { label: 'Documents checked', value: s.documents, note: 'Turnitin & GPTZero reports' },
    { label: 'Other services delivered', value: s.services, note: 'Tools, unlocks & subscriptions' },
    { label: 'Customers served', value: s.users, note: 'Students, researchers & resellers' },
  ]
  return (
    <section aria-labelledby="jk-stats-title" className="catalog-section px-3 sm:px-4 py-5 rounded-2xl bg-sky-50 dark:bg-sky-900/20">
      <h2 id="jk-stats-title" className="section-title">Orders delivered</h2>
      <div className="mt-4 grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
        {tiles.map(t => (
          <div key={t.label} className="rounded-2xl bg-white dark:bg-slate-900 p-4 shadow text-center">
            <div className="text-2xl sm:text-3xl font-extrabold text-indigo-700 dark:text-indigo-300 tabular-nums">{fmt(t.value)}</div>
            <div className="mt-1 text-sm font-semibold text-gray-900 dark:text-gray-100">{t.label}</div>
            <div className="text-xs text-gray-500 dark:text-gray-400">{t.note}</div>
          </div>
        ))}
      </div>
    </section>
  )
}
