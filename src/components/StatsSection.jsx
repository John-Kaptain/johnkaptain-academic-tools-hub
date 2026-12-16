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
    <section aria-labelledby="jk-stats-title" className="catalog-section px-3 sm:px-4 py-5 rounded-2xl bg-sky-50 dark:bg-sky-900/20 lg:rounded-none lg:border-x-0 lg:border-b-0 lg:py-2 lg:px-6 lg:flex lg:items-center lg:gap-6">
      <h2 id="jk-stats-title" className="section-title lg:!text-base lg:whitespace-nowrap">Orders delivered</h2>
      <div className="mt-4 grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4 lg:mt-0 lg:flex-1">
        {tiles.map(t => (
          <div key={t.label} className="rounded-2xl bg-white dark:bg-slate-900 p-4 shadow text-center lg:rounded-xl lg:px-3 lg:py-1.5 lg:shadow-sm lg:flex lg:items-baseline lg:justify-center lg:gap-2">
            <div className="text-2xl sm:text-3xl lg:!text-xl font-extrabold text-indigo-700 dark:text-indigo-300 tabular-nums">{fmt(t.value)}</div>
            <div className="mt-1 lg:mt-0 text-sm font-semibold text-gray-900 dark:text-gray-100">{t.label}</div>
            <div className="text-xs text-gray-500 dark:text-gray-400 lg:hidden">{t.note}</div>
          </div>
        ))}
      </div>
    </section>
  )
}
