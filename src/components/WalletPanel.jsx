import React, { useEffect, useState } from 'react'
import { reportsApi } from '../reportsApi.js'

// JK_CUSTOMER_WALLET_V1: "💳 Turnitin balance" in My account. Signed-in customers top up by
// M-Pesa and pay Turnitin orders from it in one tap (reports only, no cash-outs).
const inputClass = 'w-full rounded-xl border border-gray-300 dark:border-gray-700 bg-white dark:bg-slate-900 px-3 py-2 outline-none'
const when = at => (at ? new Date(at).toLocaleString([], { month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' }) : '')
const KIND = { topup: '💳 Top-up', bonus: '🎁 Bonus', charge: '📄 Order', refund: '↩ Refund', adjust: '✍ From JK' }

export default function WalletPanel() {
  const [w, setW] = useState(null)
  const [amount, setAmount] = useState('')
  const [phone, setPhone] = useState('')
  const [busy, setBusy] = useState('')
  const [note, setNote] = useState('')
  const [error, setError] = useState('')
  const [waiting, setWaiting] = useState(false)

  const load = () => reportsApi.wallet().then(r => { setW(r); setAmount(a => a || String(r.minTopup)); return r }).catch(() => null)
  useEffect(() => { load() }, [])
  // After a top-up request: check every 5 s for up to 2 minutes.
  useEffect(() => {
    if (!waiting) return
    const start = w?.balance ?? 0
    let n = 0
    const t = setInterval(async () => {
      n++
      const r = await load()
      if ((r && r.balance > start) || n >= 24) {
        clearInterval(t); setWaiting(false)
        if (r && r.balance > start) setNote(`✅ Top-up received. Your balance is Ksh ${r.balance}.`)
      }
    }, 5000)
    return () => clearInterval(t)
  }, [waiting])

  if (!w || (!w.enabled && !w.balance)) return null
  const checks = w.checkPrice > 0 ? Math.floor(w.balance / w.checkPrice) : null
  const n = Math.floor(Number(amount) || 0)
  const bonus = w.bonus && n >= w.bonus.from ? Math.floor(n * w.bonus.percent / 100) : 0

  async function topup(e) {
    e.preventDefault(); setError(''); setNote('')
    try {
      setBusy('Sending M-Pesa request…')
      await reportsApi.walletTopup(n, phone.trim())
      setNote('📲 Check your phone and enter your M-Pesa PIN. Your balance updates here when the payment is confirmed.')
      setWaiting(true)
    } catch (err) { setError(err.message) } finally { setBusy('') }
  }

  return (
    <div className="rounded-xl border border-emerald-300 dark:border-emerald-800 bg-emerald-50/60 dark:bg-emerald-950/30 p-3 space-y-2">
      <div className="flex items-baseline justify-between gap-2">
        <strong>💳 My balance</strong>
        <span className="text-xl font-extrabold">Ksh {w.balance}</span>
      </div>
      {checks !== null && (
        <p className="text-xs text-gray-600 dark:text-gray-300">≈ {checks} full Turnitin check{checks === 1 ? '' : 's'} · pay Turnitin orders and Other services in one tap with “💳 Pay with balance”.</p>
      )}
      {w.enabled && (
        <form onSubmit={topup} className="space-y-2">
          <div className="grid grid-cols-2 gap-2">
            <input className={inputClass} type="number" min={w.minTopup} step="1" value={amount} onChange={e => setAmount(e.target.value)}
              aria-label="Top-up amount in Ksh" placeholder={`Ksh (min ${w.minTopup})`} />
            <input className={inputClass} inputMode="tel" value={phone} onChange={e => setPhone(e.target.value)} placeholder="07XXXXXXXX" aria-label="M-Pesa number" />
          </div>
          <button className="btn btn-primary w-full" disabled={Boolean(busy) || waiting || n < w.minTopup || !phone.trim()}>
            {waiting ? 'Waiting for payment…' : `💳 Top up Ksh ${n || 0}${bonus ? ` (+ Ksh ${bonus} bonus)` : ''}`}
          </button>
          <p className="text-xs text-gray-500">
            Minimum Ksh {w.minTopup}.{w.bonus ? ` Top up Ksh ${w.bonus.from} or more and get ${w.bonus.percent}% extra.` : ''}
            {w.toolBonus ? ` Topping up for a tool? Do it from that tool's card: ${w.toolBonus.multiple}× its price or more gets ${w.toolBonus.percent}% extra.` : ''} Balances can't be withdrawn.
          </p>
        </form>
      )}
      {(busy || note || error) && <p className={`text-sm ${error ? 'text-red-600 dark:text-red-400' : ''}`} role="status">{busy || error || note}</p>}
      {w.statement.length > 0 && (
        <details>
          <summary className="text-sm cursor-pointer">Statement</summary>
          <div className="mt-2 space-y-1 text-xs">
            {w.statement.map((l, i) => (
              <div key={i} className="flex gap-2">
                <span className="text-gray-500 w-24 shrink-0">{when(l.at)}</span>
                <span className="flex-1 min-w-0">{KIND[l.type] || l.type}{l.note ? ` · ${l.note}` : ''}</span>
                <span className={l.amount > 0 ? 'text-emerald-700 dark:text-emerald-400' : ''}>{l.amount > 0 ? '+' : ''}{l.amount}</span>
              </div>
            ))}
          </div>
        </details>
      )}
    </div>
  )
}
