import React, { useEffect, useState } from 'react'
import { reportsApi, REPORTS_API, identityHeaders } from '../reportsApi.js'
import { currentAccount } from '../account.js'

// JK_WALLET_TOOLS_V1: in a tool's buy window (signed-in customers): pay the tool from the
// prepaid balance in one tap, or top up from here. A top-up of at least 2× this tool's
// price (WALLET_TOOL_BONUS_MULTIPLE) gets 5% extra (WALLET_TOOL_BONUS_PERCENT).
const inputClass = 'w-full rounded-xl border border-gray-300 dark:border-gray-700 bg-white dark:bg-slate-900 px-3 py-2 outline-none'

export default function ShopWallet({ item, disabled, onPaid, request = null }) {
  const [w, setW] = useState(null)
  const [busy, setBusy] = useState('')
  const [error, setError] = useState('')
  const [note, setNote] = useState('')
  const [showTopup, setShowTopup] = useState(false)
  const [amount, setAmount] = useState('')
  const [phone, setPhone] = useState('')
  const [waiting, setWaiting] = useState(false)

  const load = () => reportsApi.wallet().then(r => { setW(r); return r }).catch(() => null)
  useEffect(() => { if (currentAccount()) load() }, [item?.id])
  useEffect(() => {
    if (!w) return
    const tb = w.toolBonus
    const suggested = tb ? item.price * tb.multiple : Math.max(item.price, w.minTopup)
    setAmount(a => a || String(Math.max(suggested, w.minTopup)))
  }, [w, item?.price])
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
        if (r && r.balance > start) { setNote(`✅ Top-up received. Your balance is Ksh ${r.balance}.`); setShowTopup(false) }
      }
    }, 5000)
    return () => clearInterval(t)
  }, [waiting])

  if (!w || !w.enabled) return null
  const enough = w.balance >= item.price
  const n = Math.floor(Number(amount) || 0)
  const tb = w.toolBonus
  const bonus = tb && n >= item.price * tb.multiple ? Math.floor(n * tb.percent / 100) : 0

  async function payWithBalance() {
    setError(''); setNote(''); setBusy('Paying from your balance…')
    try {
      const res = await fetch(`${REPORTS_API}/api/shop/wallet-checkout`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', ...identityHeaders() },
        body: JSON.stringify({ productId: item.id, ...(request ? { request } : {}) }),
      })
      const data = await res.json().catch(() => ({}))
      if (!res.ok) throw new Error(data?.error || 'Payment failed')
      load()
      onPaid(data)
    } catch (err) { setError(err.message) } finally { setBusy('') }
  }
  async function topup(e) {
    e.preventDefault(); setError(''); setNote('')
    try {
      setBusy('Sending M-Pesa request…')
      await reportsApi.walletTopup(n, phone.trim(), item.id)
      setNote('📲 Check your phone and enter your M-Pesa PIN. Your balance updates here when the payment is confirmed.')
      setWaiting(true)
    } catch (err) { setError(err.message) } finally { setBusy('') }
  }

  return (
    <div className="mt-5 rounded-xl border border-emerald-300 dark:border-emerald-800 bg-emerald-50/60 dark:bg-emerald-950/30 p-3 space-y-2">
      <button type="button" className="btn w-full flex flex-col items-center !py-3 bg-emerald-600 text-white hover:bg-emerald-700 disabled:opacity-60"
        disabled={disabled || Boolean(busy) || !enough} onClick={payWithBalance}>
        <span>💳 Pay with balance — Ksh {item.price}</span>
        <span className="text-xs font-normal opacity-90">Your balance: Ksh {w.balance}</span>
      </button>
      {!enough && <p className="text-xs text-amber-700 dark:text-amber-400">Not enough balance for this tool. Top up below, or pay with M-Pesa.</p>}
      {!showTopup ? (
        <button type="button" className="text-sm underline" onClick={() => setShowTopup(true)}>
          ➕ Top up for this tool{tb ? ` — get ${tb.percent}% extra on Ksh ${item.price * tb.multiple}+` : ''}
        </button>
      ) : (
        <form onSubmit={topup} className="space-y-2">
          <div className="grid grid-cols-2 gap-2">
            <input className={inputClass} type="number" min={w.minTopup} step="1" value={amount} onChange={e => setAmount(e.target.value)} aria-label="Top-up amount in Ksh" />
            <input className={inputClass} inputMode="tel" value={phone} onChange={e => setPhone(e.target.value)} placeholder="07XXXXXXXX" aria-label="M-Pesa number for top-up" />
          </div>
          <button className="btn btn-primary w-full" disabled={Boolean(busy) || waiting || n < w.minTopup || !phone.trim()}>
            {waiting ? 'Waiting for payment…' : `💳 Top up Ksh ${n || 0}${bonus ? ` (+ Ksh ${bonus} bonus)` : ''}`}
          </button>
          {tb && (
            <p className="text-xs text-gray-500">
              Top up Ksh {item.price * tb.multiple} or more (2× this tool's price) from here and get {tb.percent}% extra. Balances can't be withdrawn.
            </p>
          )}
        </form>
      )}
      {(busy || note || error) && <p className={`text-sm ${error ? 'text-red-600 dark:text-red-400' : ''}`} role="status">{busy || error || note}</p>}
    </div>
  )
}
