import React, { useEffect, useMemo, useRef, useState } from 'react'
import { account, currentAccount } from '../account.js'
import { reportsApi, rememberOrder, savedOrders, forgetOrder, markSeen } from '../reportsApi.js'
import NotifyButton from './NotifyButton.jsx'
import InstallAppButton from './InstallAppButton.jsx'

import TurnitinMessages from './TurnitinMessages.jsx'
import OrderPagination from './OrderPagination.jsx'
import { orderPage, canDeleteOrder, selectedOnPage } from '../orderPagination.js'

const WHATSAPP = 'https://wa.me/254701730921'
const STAGE_TEXT = {
  DRAFT: 'Preparing order',
  PAYMENT: 'Waiting for M-Pesa payment',
  PAYMENT_FAILED: 'Payment not completed',
  PROCESSING: 'Payment confirmed. Your reports are processing.',
  PARTLY_DELIVERED: 'Reports arriving',
  DELIVERED: 'Reports ready',
  CANCELLED: 'Order cancelled',
}
// USDT for a Ksh total, rounded up to the cent (same rule as the bot).
const usdtFor = (kes, rate) => (rate > 0 && kes > 0 ? Math.ceil((kes / rate) * 100 - 1e-9) / 100 : null)
function CopyButton({ text }) {
  const [done, setDone] = useState(false)
  return (
    <button
      type="button"
      className="btn btn-outline !px-2 !py-1 text-xs"
      onClick={() => {
        navigator.clipboard?.writeText(String(text)).then(() => { setDone(true); setTimeout(() => setDone(false), 1500) }).catch(() => {})
      }}
    >
      {done ? '✓ Copied' : '📋 Copy'}
    </button>
  )
}
const inputClass =
  'w-full rounded-xl border border-gray-300 dark:border-gray-700 bg-white dark:bg-slate-900 px-3 py-2 outline-none'

const HIGHLIGHT_TEXT = {
  CHECKING: 'Checking availability…',
  WAITING_PAYMENT: 'M-Pesa prompt sent — enter your PIN on your phone.',
  DELIVERING: 'Paid ✓ Preparing your download…',
  DELIVERED: '✅ Added to your reports above.',
  UNAVAILABLE: 'Not available for this document. No payment was taken.',
  REVIEW: 'Payment is being checked by support. Do not pay again.',
}

// Paid AI highlights (AI score below 20%): one row per document, with the
// price on the button. No chat messages.
function HighlightsOffer({ order, items, defaultPhone, onStatus, wallet, onWallet }) {
  const [openId, setOpenId] = useState(null)
  const [phone, setPhone] = useState(defaultPhone || '')
  const [error, setError] = useState('')
  const [sending, setSending] = useState(false)
  async function buy(id, payWith) {
    setError('')
    setSending(true)
    try {
      const res = await reportsApi.highlights(order.orderId, order.token, id, phone, payWith)
      onStatus(res.status)
      setOpenId(null)
      if (payWith === 'balance') reportsApi.wallet().then(onWallet).catch(() => {})
    } catch (err) {
      setError(err.message)
    } finally {
      setSending(false)
    }
  }
  return (
    <div className="space-y-2">
      <div className="font-semibold">✨ AI highlights</div>
      <p className="text-xs text-gray-500 dark:text-gray-400">
        See which sentences were flagged as AI (available when the AI score is below 20%).
      </p>
      {items.map(h => (
        <div key={h.id} className="rounded-xl border border-violet-300 dark:border-violet-700 p-3 text-sm">
          <div className="truncate font-medium">📄 {h.name}</div>
          {['AVAILABLE', 'FAILED'].includes(h.state) && openId !== h.id && (
            <button className="btn btn-primary mt-2 w-full" onClick={() => { setOpenId(h.id); setError('') }}>
              Get AI highlights — Ksh {h.price}
            </button>
          )}
          {h.state === 'FAILED' && openId !== h.id && (
            <p className="mt-1 text-xs text-gray-500">The last payment was not completed. You can try again.</p>
          )}
          {/* JK_WALLET_HIGHLIGHTS_V1: signed-in customers can pay from their balance. */}
          {openId === h.id && wallet?.enabled && (
            <div className="mt-2">
              <button className="btn btn-primary w-full flex flex-col items-center"
                disabled={sending || wallet.balance < h.price} onClick={() => buy(h.id, 'balance')}>
                <span>{sending ? 'Sending…' : `💳 Pay with balance — Ksh ${h.price}`}</span>
                <span className="text-xs font-normal opacity-90">Your balance: Ksh {wallet.balance}</span>
              </button>
              {wallet.balance < h.price && (
                <p className="mt-1 text-xs text-gray-500">Not enough balance. Top up in 👤 My account, or pay with M-Pesa below.</p>
              )}
              <p className="mt-2 text-xs text-gray-500">Or pay with M-Pesa:</p>
            </div>
          )}
          {openId === h.id && (
            <div className="mt-2 flex flex-wrap gap-2">
              <input
                className={inputClass + ' flex-1 min-w-[10rem]'}
                value={phone}
                onChange={e => setPhone(e.target.value)}
                placeholder="M-Pesa number 07XXXXXXXX"
                inputMode="tel"
              />
              <button className="btn btn-primary whitespace-nowrap" disabled={sending || !phone.trim()} onClick={() => buy(h.id)}>
                {sending ? 'Sending…' : `Pay Ksh ${h.price}`}
              </button>
              <button className="btn btn-outline" onClick={() => setOpenId(null)}>Cancel</button>
            </div>
          )}
          {HIGHLIGHT_TEXT[h.state] && <p className="mt-2 text-gray-700 dark:text-gray-300">{HIGHLIGHT_TEXT[h.state]}</p>}
        </div>
      ))}
      {error && <p className="text-sm text-red-600 dark:text-red-400">{error}</p>}
    </div>
  )
}

// Save several reports one after another (phones allow it when the downloads are spaced out).
// JK_GPTZERO_V1: GPTZero results, one card per document (no report file to download).
const GZ_CLASS = { ai: 'AI generated', mixed: 'Mixed (AI + human)', human: 'Human written' }
function GptzeroResults({ items }) {
  return (
    <div className="space-y-3" aria-label="GPTZero AI results">
      <div className="font-semibold">Your GPTZero AI results</div>
      {items.map((r, i) => (
        <div key={r.key || i} className="rounded-xl border border-gray-200 dark:border-gray-700 p-3 space-y-2">
          <div className="text-sm font-medium break-all">📄 {r.name}</div>
          <div className="flex items-baseline gap-2">
            <span className="text-3xl font-extrabold text-amber-600 dark:text-amber-400">{r.ai ?? '–'}%</span>
            <span className="text-sm font-semibold">AI</span>
            {r.predictedClass && (
              <span className="ml-auto rounded-full bg-gray-100 dark:bg-slate-800 px-2.5 py-1 text-xs font-semibold">
                {GZ_CLASS[r.predictedClass] || r.predictedClass}
              </span>
            )}
          </div>
          <div className="flex h-3 overflow-hidden rounded-full bg-gray-200 dark:bg-slate-700" role="img"
            aria-label={`AI ${r.ai}%, mixed ${r.mixed}%, human ${r.human}%`}>
            <span className="bg-amber-500" style={{ width: `${r.ai || 0}%` }} />
            <span className="bg-violet-500" style={{ width: `${r.mixed || 0}%` }} />
            <span className="bg-emerald-500" style={{ width: `${r.human || 0}%` }} />
          </div>
          <div className="flex flex-wrap gap-x-4 gap-y-1 text-xs text-gray-600 dark:text-gray-300">
            <span><span className="inline-block h-2 w-2 rounded-full bg-amber-500" /> AI {r.ai}%</span>
            <span><span className="inline-block h-2 w-2 rounded-full bg-violet-500" /> Mixed {r.mixed}%</span>
            <span><span className="inline-block h-2 w-2 rounded-full bg-emerald-500" /> Human {r.human}%</span>
            {r.confidence && <span>Confidence: {r.confidence}</span>}
          </div>
          {r.message && <p className="text-sm">{r.message}.</p>}
          {r.subclass?.message && <p className="text-sm text-gray-600 dark:text-gray-300">{r.subclass.message}</p>}
          <p className="text-sm">{r.flaggedCount} of {r.sentences} sentences highlighted as AI.</p>
          {r.flagged?.length > 0 && (
            <details className="rounded-lg bg-amber-50 dark:bg-amber-900/20 p-2">
              <summary className="cursor-pointer text-sm font-semibold">Show the sentences highlighted as AI</summary>
              <ol className="mt-2 list-decimal space-y-1 pl-5 text-sm">
                {r.flagged.map((t, k) => <li key={k} className="bg-amber-200/60 dark:bg-amber-700/30">{t}</li>)}
              </ol>
              {r.flaggedCount > r.flagged.length && (
                <p className="mt-1 text-xs text-gray-500">First {r.flagged.length} shown.</p>
              )}
            </details>
          )}
        </div>
      ))}
      <p className="text-xs text-gray-500">Results come directly from GPTZero{items[0]?.version ? ` (model ${items[0].version})` : ''}. They are probabilities, not proof.</p>
    </div>
  )
}

async function downloadAllLinks(urls) {
  for (const url of urls) {
    const a = document.createElement('a')
    a.href = url
    a.rel = 'noopener'
    document.body.appendChild(a); a.click(); a.remove()
    await new Promise(res => setTimeout(res, 900))
  }
}

// JK_PPTX_SIMILARITY_ONLY_V1
const isPptx = name => /\.pptx$/i.test(String(name || ''))

// JK_CANCEL_REFUND_V1: when a paid order's reports are late (CANCEL_AFTER_MINUTES after payment),
// the customer can cancel and get the amount back to their balance (signed-in customers only).
function CancelRefundBox({ status, order, onStatus }) {
  const [busy, setBusy] = useState(false)
  const [msg, setMsg] = useState('')
  const c = status?.cancelRefund
  if (!c || status?.deleted) return null
  if (c.cancelled) {
    if (status.refundWaiting > 0) return <p className="rounded-xl bg-amber-50 dark:bg-amber-900/30 p-3 text-sm">✖ Order cancelled because the reports were delayed.</p>
    return (
      <p className="rounded-xl bg-amber-50 dark:bg-amber-900/30 p-3 text-sm">
        ✖ Order cancelled. Ksh {c.amount} was added to your balance (👤 My account → 💳 My balance) for your next order.
      </p>
    )
  }
  const signedIn = Boolean(currentAccount())
  if (!c.canCancel) {
    const at = new Date(c.availableAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
    return <p className="text-xs text-gray-500">If your reports haven't arrived by {at}, you can cancel here and get Ksh {c.amount} back as balance.</p>
  }
  async function go() {
    if (!window.confirm(`Cancel this order and get Ksh ${c.amount} back to your balance? Reports that arrive later won't be sent.`)) return
    setBusy(true); setMsg('')
    try {
      const r = await reportsApi.cancelRefund(order.orderId, order.token)
      if (r.status) onStatus(r.status)
    } catch (err) { setMsg(err.message) } finally { setBusy(false) }
  }
  return (
    <div className="rounded-xl border border-amber-300 dark:border-amber-700 p-3 space-y-2">
      <p className="text-sm">Your reports are taking longer than usual. You can wait, or cancel and get <strong>Ksh {c.amount}</strong> back as balance for your next order.</p>
      {!signedIn && <p className="text-sm font-semibold">👤 Sign in with your email (top of the page) to cancel and get your Ksh {c.amount} back.</p>}
      <button type="button" className="btn btn-outline w-full text-red-600" disabled={busy || !signedIn} onClick={go}>
        {busy ? 'Cancelling…' : `✖ Cancel and get Ksh ${c.amount} back`}
      </button>
      {msg && <p className="text-sm text-red-600 dark:text-red-400">{msg}</p>}
    </div>
  )
}

// JK_PENDING_REFUNDS_V1: a refund for a customer who wasn't signed in waits on the order;
// signing in adds it to their balance.
function RefundWaitingBox({ status }) {
  const n = Number(status?.refundWaiting) || 0
  if (n <= 0) return null
  const signedIn = Boolean(currentAccount())
  return (
    <div className="rounded-xl border-2 border-amber-400 bg-amber-50 dark:bg-amber-900/30 p-3 text-sm space-y-1">
      <p className="font-semibold">💳 Ksh {n} is waiting for you.</p>
      <p>{signedIn
        ? 'It is being added to your balance (👤 My account → 💳 My balance). Refresh in a moment.'
        : 'Sign in with your email (top of the page) and it is added to your balance for your next order.'}</p>
    </div>
  )
}

// JK_SIGNIN_NUDGE_V1: on a paid order's card, customers who aren't signed in see why signing in
// (and the app) helps. Hidden once signed in; the app part hides once the app is installed.
// Not shown while the cancel or waiting-refund boxes already ask them to sign in.
function SignInNudge({ status }) {
  const [signedIn, setSignedIn] = useState(() => Boolean(currentAccount()))
  useEffect(() => {
    const sync = () => setSignedIn(Boolean(currentAccount()))
    window.addEventListener('jk-account-changed', sync)
    return () => window.removeEventListener('jk-account-changed', sync)
  }, [])
  if (signedIn || !status || status.deleted) return null
  if (!['PAID', 'PROCESSING', 'PARTLY_DELIVERED', 'DELIVERED'].includes(status.stage)) return null
  const c = status.cancelRefund
  if (c && !c.cancelled && c.canCancel) return null
  if (Number(status.refundWaiting) > 0) return null
  return (
    <div className="rounded-xl border border-blue-200 bg-blue-50 dark:border-blue-800 dark:bg-blue-900/30 p-3 text-sm space-y-2">
      <p className="font-semibold">👤 Sign in to get more from your orders</p>
      <ul className="list-disc pl-5 space-y-1">
        <li>See your reports on any phone or computer, even if this browser is cleared</li>
        <li>Cheaper 🔁 Recheck price within 24 hours</li>
        <li>Get your money back as balance if reports are late</li>
        <li>Pay your next order in one tap from your balance</li>
      </ul>
      <button type="button" className="btn btn-primary w-full" onClick={() => window.dispatchEvent(new Event('jk-open-account'))}>
        Sign in with email
      </button>
      <InstallAppButton
        wrapperClassName="border-t border-blue-200 dark:border-blue-800 pt-2 space-y-2"
        before={<p>📲 <strong>Get the app:</strong> opens straight to your orders and notifies you when reports are ready.</p>}
        className="btn btn-outline w-full"
      />
    </div>
  )
}

function formatSize(bytes) {
  if (!bytes) return ''
  return bytes > 1024 * 1024 ? `${(bytes / 1024 / 1024).toFixed(1)} MB` : `${Math.ceil(bytes / 1024)} KB`
}

// "📄 Your reports": each order on this device as a card — document names,
// a plain status and the report downloads right there (no need to open it).
const GLANCE = {
  DRAFT: ['Not paid yet', 'text-gray-600 dark:text-gray-300'],
  PAYMENT: ['Waiting for payment', 'text-amber-700 dark:text-amber-400'],
  PAYMENT_FAILED: ['Payment not completed', 'text-red-600 dark:text-red-400'],
  PAID: ['⏳ Processing', 'text-blue-700 dark:text-blue-400'],
  PROCESSING: ['⏳ Processing', 'text-blue-700 dark:text-blue-400'],
  PARTLY_DELIVERED: ['📥 Reports arriving', 'text-blue-700 dark:text-blue-400'],
  DELIVERED: ['✅ Reports ready', 'text-emerald-700 dark:text-emerald-400'],
  CANCELLED: ['Cancelled', 'text-gray-500'],
}
export function RecentOrderHighlights({ order, status, onOpen }) {
  if (!status || status.deleted || !Array.isArray(status.highlights)) return null
  const offers = status.highlights.filter(h => ['AVAILABLE', 'FAILED'].includes(h.state))
  if (!offers.length) return null
  return (
    <div className="mt-2 space-y-2" aria-label="AI highlights">
      {offers.map(h => (
        <button
          key={h.id}
          type="button"
          className="btn btn-primary w-full text-sm"
          onClick={() => onOpen(order)}
          aria-label={`Get AI highlights for ${h.name}`}
        >
          ✨ AI HIGHLIGHTS · {h.price > 0 ? `Ksh ${h.price}` : 'Free'} · Open order
        </button>
      ))}
    </div>
  )
}

function RecentOrders({ recent, onOpen, onForget }) {
  const [info, setInfo] = useState({})
  const [busyAll, setBusyAll] = useState('')
  const [page, setPage] = useState(1)
  const [picked, setPicked] = useState(() => new Set())
  const [deleting, setDeleting] = useState(false)
  const [deleteNotice, setDeleteNotice] = useState('')
  const pagination = orderPage(recent, page, 6)
  const eligible = o => canDeleteOrder(info[o.orderId])
  const deletable = pagination.items.filter(eligible)
  const selected = selectedOnPage(pagination.items, picked, eligible)
  const allPicked = deletable.length > 0 && deletable.every(o => picked.has(o.orderId))
  const changePage = n => { setPage(n); setPicked(new Set()) }
  async function deleteSelected() {
    if (!selected.length || deleting || !window.confirm(`Permanently delete documents and reports for ${selected.length} selected order(s) from the server? Download any reports you need first.`)) return
    setDeleting(true); setDeleteNotice('')
    const failures = []
    let count = 0
    for (const o of selected) {
      try {
        await reportsApi.deleteData(o.orderId, o.token)
        setInfo(m => ({ ...m, [o.orderId]: { deleted: true } }))
        onForget(o.orderId)
        count++
      } catch (err) { failures.push(`${o.orderId}: ${err.message}`) }
    }
    setPicked(new Set()); setDeleting(false)
    setDeleteNotice(`Deleted ${count} order(s).` + (failures.length ? ` Not deleted: ${failures.join('; ')}` : ''))
  }
  useEffect(() => {
    let alive = true
    pagination.items.forEach(o => {
      reportsApi
        .status(o.orderId, o.token)
        .then(r => alive && setInfo(m => ({ ...m, [o.orderId]: r.status })))
        .catch(() => alive && setInfo(m => ({ ...m, [o.orderId]: { missing: true } })))
    })
    return () => { alive = false }
  }, [recent, pagination.page])
  useEffect(() => { if (page !== pagination.page) { setPage(pagination.page); setPicked(new Set()) } }, [page, pagination.page])
  return (
    <div className="mt-6 border-t border-gray-200 dark:border-gray-700 pt-4">
      <div className="font-semibold">📄 Your reports</div>
      <p className="text-xs text-gray-500 dark:text-gray-400">Your orders on this device. Tap ⬇️ Download to save a report.</p>
      {deletable.length > 0 && <div className="mt-3 flex flex-wrap items-center gap-3 text-sm">
        <label className="flex items-center gap-2 font-semibold"><input type="checkbox" checked={allPicked} disabled={deleting} onChange={() => setPicked(allPicked ? new Set() : new Set(deletable.map(o => o.orderId)))} /> Select all finished shown</label>
        <button type="button" className="btn btn-outline text-sm text-red-600" disabled={deleting || !selected.length} onClick={deleteSelected}>{deleting ? 'Deleting…' : `Delete selected (${selected.length})`}</button>
        <span className="text-xs text-gray-500">Deletes the entire selected order, including its documents and reports.</span>
      </div>}
      {deleteNotice && <p role="status" className="mt-2 text-sm">{deleteNotice}</p>}
      <div className="mt-3 space-y-3">
        {pagination.items.map(o => {
          const st = info[o.orderId]
          const names = (st?.files || []).map(f => f.name).filter(Boolean)
          const title = names.length ? names[0] + (names.length > 1 ? ` (+${names.length - 1} more)` : '') : 'Turnitin order'
          const [label, color] = st?.missing
            ? ['Not found (expired)', 'text-gray-500']
            : st?.deleted ? ['Files deleted', 'text-gray-500'] : GLANCE[st?.stage] || ['…', 'text-gray-500']
          return (
            <div key={o.orderId} className="rounded-xl border border-gray-200 dark:border-gray-700 p-3">
              <div className="flex items-start justify-between gap-2">
                {eligible(o) && <input type="checkbox" className="mt-1 h-4 w-4 shrink-0" aria-label={`Select order ${o.orderId}`} checked={picked.has(o.orderId)} disabled={deleting} onChange={() => setPicked(p => { const n = new Set(p); if (n.has(o.orderId)) n.delete(o.orderId); else n.add(o.orderId); return n })} />}
                <div className="min-w-0 flex-1">
                  <div className="font-semibold truncate">{st ? title : 'Loading…'}</div>
                  <div className="text-xs text-gray-500">
                    {st?.createdAt ? new Date(st.createdAt).toLocaleString([], { dateStyle: 'medium', timeStyle: 'short' }) + ' · ' : ''}Order {o.orderId}
                  </div>
                </div>
                <span className={`shrink-0 text-sm font-semibold ${color}`}>{label}</span>
              </div>
              {st?.reports?.length > 0 && !st.deleted && (
                // JK_REPORT_DOWNLOADS_V2: same rows as the reseller page (name + green Download), plus Download all.
                <div className="mt-2 space-y-2">
                  {st.reports.length > 1 && (
                    <button type="button" className="btn btn-primary w-full text-sm" disabled={busyAll === o.orderId}
                      onClick={async () => {
                        setBusyAll(o.orderId)
                        try { await downloadAllLinks(st.reports.map(r => reportsApi.reportUrl(o.orderId, o.token, r.id))) }
                        finally { setBusyAll('') }
                      }}>
                      {busyAll === o.orderId ? 'Downloading…' : `⬇️ Download all ${st.reports.length} reports`}
                    </button>
                  )}
                  {st.reports.map(r => (
                    <a
                      key={r.id}
                      className="flex items-center gap-2 rounded-lg bg-gray-50 dark:bg-slate-800 p-2"
                      href={reportsApi.reportUrl(o.orderId, o.token, r.id)}
                      aria-label={`Download ${r.name}`}
                    >
                      <span className="flex-1 min-w-0 break-all text-sm">📄 {r.name}</span>
                      <span className="shrink-0 rounded-lg bg-emerald-600 px-3 py-2 text-sm font-bold text-white">⬇️ Download</span>
                    </a>
                  ))}
                </div>
              )}
              <RecentOrderHighlights order={o} status={st} onOpen={onOpen} />
              <div className="mt-2 flex items-center justify-between">
                <button className="text-sm font-semibold text-blue-700 dark:text-blue-400" onClick={() => onOpen(o)}>
                  Open order ›
                </button>
                <button className="text-xs text-gray-500 hover:text-red-600" title="Remove from this device" disabled={deleting} onClick={() => onForget(o.orderId)}>
                  Remove ✕
                </button>
              </div>
            </div>
          )
        })}
      </div>
      <OrderPagination pagination={pagination} onPage={changePage} disabled={deleting} />
    </div>
  )
}

export default function ReportsCheckout({ open, presetType, openOrder, ordersFirst = false, initialFiles = null, onClose }) {
  const [config, setConfig] = useState(null)
  const [downloadingAll, setDownloadingAll] = useState(false) // JK_REPORT_DOWNLOADS_V1
  const [configError, setConfigError] = useState('')
  const [files, setFiles] = useState([]) // { file, type, filter }
  const [code, setCode] = useState('')
  const [phone, setPhone] = useState('')
  const [order, setOrder] = useState(null) // { orderId, token }
  const [status, setStatus] = useState(null)
  const [busy, setBusy] = useState('')
  const [error, setError] = useState('')
  const [recent, setRecent] = useState([])
  const [showOrdersFirst, setShowOrdersFirst] = useState(false)
  const [note, setNote] = useState('')
  const [priceNotice, setPriceNotice] = useState('') // JK_LONG_ESSAY_PRICE_V1
  const [sms, setSms] = useState('')
  const [binanceId, setBinanceId] = useState('')
  const [binanceShot, setBinanceShot] = useState(null)
  const [abroad, setAbroad] = useState(false)
  const pollRef = useRef(null)
  const pollVersion = useRef(0)
  const inputRef = useRef(null)

  useEffect(() => {
    if (!open) return
    setConfigError('')
    setRecent(savedOrders())
    setShowOrdersFirst(Boolean(ordersFirst && !openOrder))
    reportsApi.config().then(setConfig).catch(err => setConfigError(err.message))
    if (openOrder) openSaved(openOrder)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open])

  useEffect(() => () => { pollVersion.current++; clearInterval(pollRef.current) }, [])

  useEffect(() => {
    if (!open) {
      pollVersion.current++
      clearInterval(pollRef.current)
      setFiles([])
      setCode('')
      setOrder(null)
      setStatus(null)
      setBusy('')
      setError('')
      setShowOrdersFirst(false)
    }
  }, [open])

  // JK_GPTZERO_V1: opened from the GPTZero card: GPTZero documents only, one fixed price.
  const gptzeroMode = presetType === 'GPTZERO'
  // Service options exactly as the bot offers them right now.
  const services = useMemo(() => {
    if (!config) return []
    if (gptzeroMode) return config.gptzero ? [config.gptzero] : []
    const list = [...config.services]
    const d = config.discount
    if (d?.enabled && d.requiresCode && !list.some(s => s.type === 'RESALE')) {
      list.push({ type: 'RESALE', label: `${d.label} (code required)`, price: d.price, needsCode: true })
    }
    return list
  }, [config, gptzeroMode])
  // The card button the customer clicked decides the first choice.
  const defaultType = services.find(s => s.type === presetType)?.type || services[0]?.type || ''
  // JK_PPTX_CHOICE_V1: a PowerPoint gets a Similarity report only: at the Similarity price, or at
  // the full check price (the discount during a public discount) when Similarity Only is off.
  const pptxType = ['SIMILARITY', 'CHECK', 'RESALE'].find(t => services.some(s => s.type === t && !s.needsCode)) || ''
  // JK_CUSTOMER_WALLET_V1: a signed-in customer's prepaid balance (pays Turnitin orders in one tap).
  const [wallet, setWallet] = useState(null)
  useEffect(() => {
    if (!open || !config?.wallet?.enabled || !currentAccount()) { setWallet(null); return }
    let live = true
    reportsApi.wallet().then(w => { if (live) setWallet(w) }).catch(() => { if (live) setWallet(null) })
    return () => { live = false }
  }, [open, config?.wallet?.enabled])
  // JK_WEB_IDENTITY_V1: RECHECK for signed-in customers (same file within 24 h of a paid check).
  const [recheckable, setRecheckable] = useState({})
  const fileNames = files.map(f => f.file.name).join('\n')
  useEffect(() => {
    if (!open || !files.length || !currentAccount()) { setRecheckable({}); return }
    let live = true
    account.recheck(files.map(f => f.file.name))
      .then(r => {
        if (!live) return
        const map = {}
        for (const x of r.files || []) if (x.recheck) map[x.name] = x.recheck
        setRecheckable(map)
        // Pick the cheaper recheck for qualifying files still on the full check.
        setFiles(list => list.map(f => (map[f.file.name] && f.type === 'CHECK' && !isPptx(f.file.name) ? { ...f, type: 'RECHECK' } : f)))
      })
      .catch(() => {})
    return () => { live = false }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, fileNames])
  // JK_LONG_ESSAY_PRICE_V1 / JK_LONG_STANDARD_PRICE_V1: a document the server found to be long
  // (f.long, over API_MAX_WORDS) pays the standard price; everything else keeps its normal price.
  const longPrice = type => (type === 'SIMILARITY' ? config?.longEssay?.similarityPrice : config?.longEssay?.checkPrice) ?? null
  const priceOf = (type, f) => (f?.long && config?.longEssay ? longPrice(type)
    : type === 'RECHECK' ? recheckable[f?.file?.name]?.price ?? null : services.find(s => s.type === type)?.price ?? null)
  const total = files.reduce((sum, f) => sum + (priceOf(f.type, f) || 0), 0)
  const needsCode = files.some(f => services.find(s => s.type === f.type)?.needsCode)
  const priceKnown = files.every(f => priceOf(f.type, f) !== null)

  function addFiles(list) {
    setError('')
    const accepted = config?.acceptedExtensions || ['.pdf', '.docx', '.doc', '.pptx']
    const next = [...files]
    for (const file of list) {
      const ext = file.name.slice(file.name.lastIndexOf('.')).toLowerCase()
      if (!accepted.includes(ext)) {
        setError(`${file.name}: only PDF, DOC, DOCX, RTF, TXT and PPTX files are supported.`)
        continue
      }
      if (file.size > (config?.maxFileBytes || 20 * 1024 * 1024)) {
        setError(`${file.name}: the file is larger than 20 MB.`)
        continue
      }
      if (next.length >= (config?.maxFiles || 10)) {
        setError(`You can check up to ${config?.maxFiles || 10} documents per order.`)
        break
      }
      if (next.some(f => f.file.name === file.name && f.file.size === file.size)) continue
      // JK_PPTX_SIMILARITY_ONLY_V1: PowerPoint files get a Similarity report only (like Turnitin).
      // JK_PPTX_CHOICE_V1: the customer chooses: check Similarity only, or convert to PDF.
      if (isPptx(file.name)) {
        if (gptzeroMode) {
          setError(`${file.name}: GPTZero can't check PowerPoint files. Please send it as a PDF or DOCX.`)
          continue
        }
        if (!pptxType) {
          setError(`${file.name}: PowerPoint files can't be checked right now. Please send it as a PDF or DOCX.`)
          continue
        }
        next.push({ file, type: pptxType, filter: 'FILTERED', pptxAsk: true })
        continue
      }
      next.push({ file, type: defaultType, filter: 'FILTERED' })
    }
    setFiles(next)
    setOrder(null)
  }

  // JK_UPLOAD_BOX_V1: documents chosen on the card are added once the prices are known.
  const addedInitial = useRef(null)
  useEffect(() => {
    if (!open) { addedInitial.current = null; return }
    if (!config || !initialFiles?.length || addedInitial.current === initialFiles) return
    addedInitial.current = initialFiles
    addFiles(initialFiles)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, config, initialFiles])

  function startPolling(orderId, token) {
    clearInterval(pollRef.current)
    const version = ++pollVersion.current
    let slow = false
    const tick = async () => {
      try {
        const res = await reportsApi.status(orderId, token)
        if (version !== pollVersion.current) return
        setStatus(res.status)
        const last = res.status.messages?.filter(m => m.kind === 'support').at(-1)
        if (last) markSeen(orderId, last.at)
        if (['DELIVERED', 'CANCELLED'].includes(res.status.stage) && !slow) {
          // Reports are done: keep listening for support replies, less often.
          slow = true
          clearInterval(pollRef.current)
          pollRef.current = setInterval(tick, 15000)
        }
      } catch (err) {
        if (version === pollVersion.current) setError(err.message)
      }
    }
    tick()
    pollRef.current = setInterval(tick, 4000)
  }

  // JK_DISCOUNT_SWITCH_V1: reload the prices; switch choices that are no longer offered
  // (Check <-> Discount). Returns true when something changed (the customer then taps Pay again).
  async function refreshServices(serverSaid = false) {
    let fresh
    try { fresh = await reportsApi.config() } catch { return false }
    if (gptzeroMode) {
      if (fresh.gptzero && !serverSaid) return false
      setConfig(fresh)
      setPriceNotice('')
      setError(fresh.gptzero ? 'Please check the price, then tap Pay again.' : 'GPTZero AI reports are not available right now.')
      return true
    }
    const list = [...(fresh.services || [])]
    const d = fresh.discount
    if (d?.enabled && d.requiresCode && !list.some(s => s.type === 'RESALE')) list.push({ type: 'RESALE', needsCode: true })
    const offered = t => t === 'RECHECK' || list.some(s => s.type === t && !s.needsCode)
    const swap = t => (t === 'CHECK' && offered('RESALE') ? 'RESALE' : t === 'RESALE' && offered('CHECK') ? 'CHECK' : list[0]?.type || t)
    const changed = files.some(f => !offered(f.type))
    if (!changed && !serverSaid) return false
    const next = files.map(f => (offered(f.type) ? f : { ...f, type: swap(f.type) }))
    setConfig(fresh)
    setFiles(next)
    const price = (t, f) => (f?.long && fresh.longEssay ? (t === 'SIMILARITY' ? fresh.longEssay.similarityPrice : fresh.longEssay.checkPrice)
      : t === 'RECHECK' ? recheckable[f?.file?.name]?.price ?? 0 : list.find(s => s.type === t)?.price ?? 0)
    const newTotal = next.reduce((sum, f) => sum + (price(f.type, f) || 0), 0)
    const started = next.some((f, i) => f.type === 'RESALE' && files[i].type !== 'RESALE')
    setError('')
    setPriceNotice((started ? 'The discount has just started, so the price has changed.' : 'The discount has just ended, so the price has changed.') +
      ` New total: Ksh. ${newTotal}. Tap Pay again to continue.`)
    return true
  }

  async function pay(e, method = 'mpesa') {
    e?.preventDefault?.()
    setError('')
    setPriceNotice('')
    if (!files.length) return setError('Add at least one document.')
    if (files.some(f => f.pptxAsk)) return setError('Choose what to do with your PowerPoint file first.')
    if (method === 'mpesa' && !phone.trim()) return setError('Enter your M-Pesa number, or tap “Paying from outside Kenya”.')
    try {
      // JK_DISCOUNT_SWITCH_V1: the timed discount may have started or ended since the prices
      // were loaded. Check now; if a choice is no longer offered, switch it and show the new total.
      if (await refreshServices()) return
      // Reuse an already-uploaded draft (e.g. after a mistyped code);
      // any change to the document list starts a fresh order.
      let current = order?.uploaded ? order : null
      if (!current) {
        setBusy('Creating order…')
        const created = await reportsApi.createOrder()
        current = { orderId: created.orderId, token: created.token }
        setOrder(current)
        const long = [], noAi = [], words = []
        for (let i = 0; i < files.length; i++) {
          setBusy(`Uploading ${i + 1} of ${files.length}: ${files[i].file.name}`)
          const up = await reportsApi.upload(current.orderId, current.token, files[i].file)
          long.push(Boolean(up?.file?.longEssay))
          noAi.push(Boolean(up?.file?.aiMayBeUnavailable))
          words.push(Number.isFinite(up?.file?.words) ? up.file.words : null)
        }
        current = { ...current, uploaded: true }
        setOrder(current)
        // JK_GPTZERO_WORD_LIMIT_V1: stop before payment when a document is over the GPTZero word limit.
        const maxWords = gptzeroMode ? config?.gptzero?.maxWords : null
        const over = maxWords ? files.filter((f, i) => words[i] > maxWords).map(f => f.file.name) : []
        if (over.length) {
          const n = maxWords.toLocaleString('en-US')
          setError(`We check documents of up to ${n} words with GPTZero. ${over.map(x => `“${x}”`).join(', ')} ` +
            `${over.length > 1 ? 'are' : 'is'} longer than that. Remove ${over.length > 1 ? 'them' : 'it'}, or add a shorter version (up to ${n} words).`)
          return
        }
        // JK_LONG_ESSAY_PRICE_V1: a document over the long-essay limit changes the total.
        // JK_AI_OVER_30K_NOTICE_V1: a document over 30,000 words may get no AI report.
        // Either way, stop before any payment and say so; the next tap pays.
        // JK_LONG_STANDARD_PRICE_V1: a long document pays the standard price, so only a file set to the
        // discount or the Recheck price changes the total: stop for those (named, no word counts).
        const next = files.map((f, i) => ({ ...f, long: long[i], noAi: noAi[i] }))
        const repriced = next.filter((f, i) => f.long && !files[i].long && ['RESALE', 'RECHECK'].includes(f.type))
        const newNoAi = noAi.some((flag, i) => flag && !files[i].noAi && files[i].type !== 'SIMILARITY')
        if (!repriced.length && !newNoAi && next.some((f, i) => f.long !== files[i].long)) setFiles(next)
        if (repriced.length || newNoAi) {
          setFiles(next)
          const newTotal = next.reduce((sum, f) => sum + (priceOf(f.type, f) || 0), 0)
          const notices = []
          if (newNoAi) {
            const names = next.filter(f => f.noAi && f.type !== 'SIMILARITY').map(f => `“${f.file.name}”`).join(', ')
            notices.push(`ℹ️ AI Writing Report may be unavailable: Turnitin AI detection may not show for essay/prose content above ` +
              `${Number(config?.aiMaxWords || 30000).toLocaleString('en-US')} words, and ${names} is over that. ` +
              `If AI is unavailable, only the similarity report may be provided.`)
          }
          for (const f of repriced) {
            notices.push(`ℹ️ “${f.file.name}” doesn't qualify for the ${f.type === 'RECHECK' ? 'Recheck price' : 'discount'}, ` +
              `so the standard price applies (Ksh. ${priceOf(f.type, f)}).`)
          }
          if (repriced.length) notices.push(`New total: Ksh. ${newTotal}.`)
          setError('')
          setPriceNotice(notices.join('\n\n') + '\n\nTap Pay again to continue.')
          return
        }
      }
      const choices = files.map(f => ({ type: f.type, filter: config.similarityFilterChoice && !gptzeroMode ? f.filter : undefined }))
      let res
      if (method === 'wallet') {
        setBusy('Paying from your balance…')
        res = await reportsApi.walletCheckout(current.orderId, current.token, { files: choices, code: needsCode ? code : '' })
        reportsApi.wallet().then(setWallet).catch(() => {})
      } else if (method === 'binance') {
        setBusy('Preparing Binance payment…')
        res = await reportsApi.binance(current.orderId, current.token, { files: choices })
      } else if (method === 'intl') {
        setBusy('Preparing payment details…')
        res = await reportsApi.manual(current.orderId, current.token, { files: choices, code: needsCode ? code : '', method: 'INTL_MPESA' })
      } else {
        setBusy('Sending M-Pesa request…')
        res = await reportsApi.checkout(current.orderId, current.token, { files: choices, code: needsCode ? code : '', phone })
      }
      setStatus(res.status)
      rememberOrder(current.orderId, current.token)
      startPolling(current.orderId, current.token)
    } catch (err) {
      // JK_DISCOUNT_SWITCH_V1: the server says the offered services changed: refresh and explain.
      if (err.code === 'SERVICES_CHANGED' && (await refreshServices(true))) return
      setError(err.message)
    } finally {
      setBusy('')
    }
  }

  async function resend() {
    setError('')
    setBusy('Resending M-Pesa request…')
    try {
      const res = await reportsApi.resend(order.orderId, order.token, phone)
      setStatus(res.status)
    } catch (err) {
      setError(err.message)
    } finally {
      setBusy('')
    }
  }

  async function cancelOrder() {
    setError('')
    try {
      const res = await reportsApi.cancel(order.orderId, order.token)
      setStatus(res.status)
      forgetOrder(order.orderId)
      clearInterval(pollRef.current)
    } catch (err) {
      setError(err.message)
    }
  }

  async function sendNote() {
    setError('')
    try {
      const res = await reportsApi.message(order.orderId, order.token, note)
      setStatus(res.status)
      setNote('')
    } catch (err) {
      setError(err.message)
    }
  }

  async function sendBinanceProof() {
    setError('')
    if (binanceShot && binanceShot.size > 5 * 1024 * 1024) return setError('The screenshot must be 5 MB or smaller.')
    setBusy('Sending…')
    try {
      const res = status?.paymentMethod === 'INTL_MPESA'
        ? await reportsApi.manualProof(order.orderId, order.token, binanceId, binanceShot)
        : await reportsApi.binanceProof(order.orderId, order.token, binanceId, binanceShot)
      setStatus(res.status)
      setBinanceId('')
      setBinanceShot(null)
    } catch (err) {
      setError(err.message)
    } finally {
      setBusy('')
    }
  }

  async function sendProof() {
    setError('')
    setBusy('Sending payment confirmation…')
    try {
      const res = await reportsApi.proof(order.orderId, order.token, sms)
      setStatus(res.status)
      setSms('')
    } catch (err) {
      setError(err.message)
    } finally {
      setBusy('')
    }
  }

  async function deleteFiles() {
    if (!window.confirm('Delete your documents and reports from our server? This cannot be undone.')) return
    setError('')
    try {
      const res = await reportsApi.deleteData(order.orderId, order.token)
      setStatus(res.status)
      forgetOrder(order.orderId)
      setRecent(savedOrders())
      clearInterval(pollRef.current)
    } catch (err) {
      setError(err.message)
    }
  }

  function forgetSaved(orderId) {
    forgetOrder(orderId)
    setRecent(savedOrders())
  }

  function openSaved(saved) {
    setNote('')
    setSms('')
    setError('')
    setShowOrdersFirst(false)
    setOrder(saved)
    setStatus(null)
    startPolling(saved.orderId, saved.token)
  }

  if (!open) return null
  const stage = status?.stage
  const showForm = !order || (!status && !busy)

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4">
      <div className="absolute inset-0 bg-black/50" onClick={onClose} />
      <div className="relative card w-full max-w-2xl max-h-[92vh] overflow-y-auto">
        <div className="flex items-start justify-between gap-3">
          <div>
            {gptzeroMode || status?.service === 'GPTZERO' ? (
              <>
                <h3 className="text-xl font-bold">GPTZero AI Reports</h3>
                <p className="mt-1 text-sm text-gray-600 dark:text-gray-300">Upload and pay; your GPTZero AI result appears right here.</p>
              </>
            ) : (
              <>
                <h3 className="text-xl font-bold">Turnitin AI &amp; Similarity Reports</h3>
                <p className="mt-1 text-sm text-gray-600 dark:text-gray-300">Upload, pay, and download your reports right here when they're ready.</p>
              </>
            )}
          </div>
          <button className="btn btn-outline px-3" onClick={onClose} aria-label="Close">
            ✕
          </button>
        </div>

        {configError && (
          <div className="mt-4 rounded-xl bg-red-50 dark:bg-red-900/30 p-3 text-sm text-red-700 dark:text-red-300">
            {configError}{' '}
            <a className="underline" href={WHATSAPP} target="_blank" rel="noreferrer">
              Message us on WhatsApp
            </a>
          </div>
        )}

        {config && (!config.enabled || !config.open) && !order && (
          <div className="mt-4 rounded-xl bg-amber-50 dark:bg-amber-900/30 p-3 text-sm">
            {config.closedMessage || 'Website orders are temporarily unavailable.'}
          </div>
        )}

        {showOrdersFirst && !order && (
          <div className="mt-5 rounded-xl bg-emerald-50 p-4 dark:bg-emerald-950/30">
            <p className="font-semibold text-emerald-900 dark:text-emerald-200">Your Turnitin orders and reports</p>
            <p className="mt-1 text-sm text-gray-700 dark:text-gray-300">Choose an existing order below to see its status and download available reports.</p>
            <button type="button" className="btn btn-outline mt-3" onClick={() => setShowOrdersFirst(false)}>
              ➕ Start a new {gptzeroMode ? 'GPTZero' : 'Turnitin'} check
            </button>
          </div>
        )}

        {config && gptzeroMode && !config.gptzero && !order && (
          <div className="mt-4 rounded-xl bg-amber-50 dark:bg-amber-900/30 p-3 text-sm">GPTZero AI reports are not available right now.</div>
        )}

        {config && config.enabled && config.open && showForm && !showOrdersFirst && (!gptzeroMode || config.gptzero) && (
          <form onSubmit={pay} className="mt-5 space-y-4">
            {!gptzeroMode && config.discount?.enabled && config.discount.timeText && (
              <p className="rounded-xl bg-emerald-50 dark:bg-emerald-900/30 p-3 text-sm">
                🏷️ {config.discount.timeText}
                {config.discount.publicActive ? ' Discount price is active now.' : ''}
              </p>
            )}

            <div
              className="rounded-2xl border-2 border-dashed border-gray-300 dark:border-gray-700 p-5 text-center"
              onDragOver={e => e.preventDefault()}
              onDrop={e => {
                e.preventDefault()
                addFiles([...e.dataTransfer.files])
              }}
            >
              <p className="font-medium">Drop documents here or</p>
              <button type="button" className="btn btn-primary mt-2" onClick={() => inputRef.current?.click()}>
                Choose documents
              </button>
              <input
                ref={inputRef}
                type="file"
                multiple
                className="hidden"
                accept={(config.acceptedExtensions || []).filter(x => !gptzeroMode || x !== '.pptx').join(',')}
                onChange={e => {
                  addFiles([...e.target.files])
                  e.target.value = ''
                }}
              />
              <p className="mt-2 text-xs text-gray-500">
                {gptzeroMode ? 'PDF, DOC, DOCX, RTF or TXT' : 'PDF, DOC, DOCX, RTF, TXT or PPTX'} · up to {config.maxFiles} documents · 20 MB each
                {gptzeroMode && config.gptzero?.maxWords ? ` · up to ${config.gptzero.maxWords.toLocaleString('en-US')} words each` : ''}
              </p>
            </div>

            {files.map((f, i) => (
              <div key={`${f.file.name}-${i}`} className="rounded-xl border border-gray-200 dark:border-gray-700 p-3">
                <div className="flex items-center justify-between gap-2">
                  <div className="min-w-0">
                    <div className="font-medium truncate">
                      {i + 1}. {f.file.name}
                    </div>
                    <div className="text-xs text-gray-500">{formatSize(f.file.size)}</div>
                  </div>
                  <button
                    type="button"
                    className="text-sm text-red-600"
                    onClick={() => {
                      setFiles(files.filter((_, k) => k !== i))
                      setOrder(null)
                    }}
                  >
                    Remove
                  </button>
                </div>
                {f.pptxAsk ? (
                  <div className="mt-2 rounded-xl border border-amber-300 bg-amber-50 dark:border-amber-700 dark:bg-amber-900/30 p-3 text-sm space-y-2">
                    <p>ℹ️ <strong>PowerPoint files get a Similarity report only.</strong> Turnitin gives no AI writing report for slides.</p>
                    <p>For both reports, save the slides as a PDF (PowerPoint: File → Save As → PDF) and add that instead.
                      The AI report needs enough full sentences (about 300 words), so slides with short bullet points may still get no AI score.</p>
                    <div className="grid gap-2 sm:grid-cols-2">
                      <button type="button" className="btn btn-primary"
                        onClick={() => { setFiles(files.map((x, k) => (k === i ? { ...x, pptxAsk: false } : x))); setOrder(null) }}>
                        📊 Check Similarity only{services.find(s => s.type === pptxType)?.price != null ? ` — Ksh. ${services.find(s => s.type === pptxType).price}` : ''}
                      </button>
                      <button type="button" className="btn btn-outline"
                        onClick={() => { setFiles(files.filter((_, k) => k !== i)); setOrder(null) }}>
                        📄 I'll convert it to PDF
                      </button>
                    </div>
                  </div>
                ) : (
                <div className="mt-2 grid gap-2 sm:grid-cols-2">
                  <select
                    className={inputClass}
                    value={f.type}
                    onChange={e => setFiles(files.map((x, k) => (k === i ? { ...x, type: e.target.value } : x)))}
                  >
                    {recheckable[f.file.name] && !isPptx(f.file.name) && (
                      <option value="RECHECK">🔁 Recheck (AI + Similarity) — Ksh. {recheckable[f.file.name].price}</option>
                    )}
                    {services.filter(s => !isPptx(f.file.name) || s.type === pptxType).map(s => (
                      <option key={s.type} value={s.type}>
                        {isPptx(f.file.name) ? 'Similarity report only' : s.label}
                        {(f.long && config?.longEssay ? longPrice(s.type) : s.price) != null ? ` — Ksh. ${f.long && config?.longEssay ? longPrice(s.type) : s.price}` : ''}
                      </option>
                    ))}
                  </select>
                  {config.similarityFilterChoice && !gptzeroMode && (
                    <select
                      className={inputClass}
                      value={f.filter}
                      onChange={e => setFiles(files.map((x, k) => (k === i ? { ...x, filter: e.target.value } : x)))}
                      title="Similarity filtering"
                    >
                      <option value="FILTERED">Filter quotes + bibliography</option>
                      {config.clientUnfilteredAvailable !== false && <option value="UNFILTERED">Do not filter</option>}
                    </select>
                  )}
                </div>
                )}
                {isPptx(f.file.name) && !f.pptxAsk && (
                  <p className="mt-1 text-xs text-gray-600 dark:text-gray-300">
                    ℹ️ PowerPoint: Similarity report only (no AI writing report for slides). For both reports, send it as a PDF.
                  </p>
                )}
              </div>
            ))}

            {needsCode && (
              <div>
                <label className="block text-sm font-medium mb-1">{config.discount.label} code</label>
                <input className={inputClass} value={code} onChange={e => setCode(e.target.value)} required />
              </div>
            )}

            {!abroad && <div>
              <label className="block text-sm font-medium mb-1">M-Pesa number <span className="text-gray-500 font-normal">(for M-Pesa)</span></label>
              <input
                className={inputClass}
                value={phone}
                onChange={e => setPhone(e.target.value)}
                placeholder="07XXXXXXXX / 01XXXXXXXX"
                inputMode="tel"
              />
            </div>}

            <div className="font-semibold">
              {files.length ? (priceKnown ? `Total: Ksh. ${total}` : 'Total shown after code check') : ''}
            </div>
            {priceNotice && (
              <p className="rounded-xl bg-amber-100 dark:bg-amber-900/40 p-3 text-sm whitespace-pre-line" role="status">{priceNotice}</p>
            )}
            {(() => {
              const binanceOn = Boolean(config?.binance?.enabled)
              const intlOn = Boolean(config?.intlMpesa?.enabled)
              // JK_BINANCE_PUBLIC_DISCOUNT_V1: the public discount can be paid by Binance; reseller codes can't.
              const binanceBlocked = needsCode || (files.some(f => f.type === 'RESALE') && !config?.discount?.publicActive)
              const usdt = priceKnown ? usdtFor(total, config?.binance?.kesPerUsdt) : null
              const abroadOn = intlOn || binanceOn
              return (
                <div className="space-y-3">
                  {/* JK_CUSTOMER_WALLET_V1: pay from the prepaid balance (signed in). */}
                  {wallet && (wallet.balance > 0 || wallet.enabled) && (() => {
                    const enough = priceKnown && wallet.balance >= total
                    return (
                      <div>
                        <button type="button" className="btn w-full flex flex-col items-center !py-3 bg-emerald-600 text-white hover:bg-emerald-700 disabled:opacity-60"
                          disabled={!files.length || files.some(f => f.pptxAsk) || Boolean(busy) || !enough} onClick={e => pay(e, 'wallet')}>
                          <span>💳 Pay with balance{files.length && priceKnown ? ` — Ksh ${total}` : ''}</span>
                          <span className="text-xs font-normal opacity-90">Your balance: Ksh {wallet.balance}</span>
                        </button>
                        {files.length > 0 && priceKnown && !enough && (
                          <p className="mt-1 text-xs text-amber-700 dark:text-amber-400">
                            Not enough balance for this order. Top up in 👤 My account, or pay with M-Pesa below.
                          </p>
                        )}
                      </div>
                    )
                  })()}
                  <div className={`grid gap-3 ${abroadOn ? 'grid-cols-2' : 'grid-cols-1'}`}>
                    {/* JK_PAY_CHOICE_HIGHLIGHT_V1: the blue (selected) look follows the customer's choice.
                        While "outside Kenya" is chosen, tapping M-Pesa switches back to it first. */}
                    <button
                      type={abroad ? 'button' : 'submit'}
                      onClick={abroad ? () => setAbroad(false) : undefined}
                      aria-pressed={!abroad}
                      className={`btn ${abroad ? 'btn-outline' : 'btn-primary'} flex flex-col items-center !py-3`}
                      disabled={!files.length || files.some(f => f.pptxAsk) || Boolean(busy)}
                    >
                      <span>🇰🇪 Pay with M-Pesa</span>
                      {files.length && priceKnown ? <span className="text-xs font-normal opacity-90">Ksh {total}</span> : null}
                    </button>
                    {abroadOn && (
                      <button
                        type="button"
                        className={`btn ${abroad ? 'btn-primary' : 'btn-outline'} flex flex-col items-center !py-3`}
                        disabled={!files.length || files.some(f => f.pptxAsk) || Boolean(busy)}
                        onClick={() => setAbroad(v => !v)}
                        aria-expanded={abroad}
                      >
                        <span>🌍 Paying from outside Kenya</span>
                        <span className="text-xs font-normal">{abroad ? 'Choose below' : 'Wise, WorldRemit, Binance…'}</span>
                      </button>
                    )}
                  </div>
                  {abroadOn && abroad && (
                    <div className="rounded-xl border border-gray-200 dark:border-gray-700 p-3 space-y-2">
                      <div className="text-sm font-semibold">How will you pay?</div>
                      {intlOn && (
                        <button type="button" className="btn btn-outline w-full flex flex-col items-start !py-3 text-left"
                          disabled={!files.length || files.some(f => f.pptxAsk) || Boolean(busy)} onClick={e => pay(e, 'intl')}>
                          <span>📱 Send to M-Pesa from abroad{files.length && priceKnown ? ` — Ksh ${total}` : ''}</span>
                          <span className="text-xs font-normal text-gray-500">Wise, WorldRemit, Remitly, Vodacom M-Pesa TZ, Airtel Money…</span>
                        </button>
                      )}
                      {binanceOn && (
                        <button
                          type="button"
                          className="btn w-full flex flex-col items-start !py-3 text-left bg-yellow-400 text-black hover:bg-yellow-300 disabled:opacity-50"
                          disabled={!files.length || files.some(f => f.pptxAsk) || Boolean(busy) || binanceBlocked}
                          onClick={e => pay(e, 'binance')}
                          title={binanceBlocked ? 'Not available with a reseller code' : 'Binance Pay (USDT)'}
                        >
                          <span>🟡 Binance{!binanceBlocked && usdt ? ` — ${usdt.toFixed(2)} USDT` : ' (USDT)'}</span>
                          <span className="text-xs font-normal">{binanceBlocked ? 'Not available with a reseller code — use M-Pesa from abroad' : 'Binance Pay, no fees'}</span>
                        </button>
                      )}
                    </div>
                  )}
                </div>
              )
            })()}
          </form>
        )}

        {busy && <p className="mt-4 text-sm font-medium">{busy}</p>}
        {error && <p className="mt-4 text-sm text-red-600 dark:text-red-400">{error}</p>}

        {status && (() => {
          const isManual = ['BINANCE_USDT', 'INTL_MPESA'].includes(status.paymentMethod)
          const intl = status.paymentMethod === 'INTL_MPESA' ? status.manualPay : null
          return (
          <div className="mt-5 space-y-3">
            <div className="rounded-xl bg-gray-50 dark:bg-slate-800 p-3">
              <div className="text-sm text-gray-500">Order {status.orderId}</div>
              <div className="font-semibold">
                {status.paymentMethod === 'BINANCE_USDT' && stage === 'PAYMENT' ? 'Waiting for your Binance payment'
                  : intl && stage === 'PAYMENT' ? 'Waiting for your transfer' : STAGE_TEXT[stage] || stage}
              </div>
              {status.paymentMethod === 'BINANCE_USDT' && status.binance
                ? <div className="text-sm">Amount: {Number(status.binance.amount).toFixed(2)} USDT (Binance)</div>
                : status.amount ? <div className="text-sm">Amount: Ksh. {status.amount}</div> : null}
            </div>

            {['PAID', 'PROCESSING', 'PARTLY_DELIVERED'].includes(stage) && !status.deleted && (
              <NotifyButton label="🔔 Notify me when my reports are ready" />
            )}
            <CancelRefundBox status={status} order={order} onStatus={setStatus} />
            <RefundWaitingBox status={status} />
            <SignInNudge status={status} />

            {status.paymentMethod === 'BINANCE_USDT' && status.binance && stage === 'PAYMENT' && (
              <div className="rounded-xl border-2 border-yellow-400 p-3 space-y-3">
                <div className="font-semibold">🟡 Pay {Number(status.binance.amount).toFixed(2)} USDT with Binance Pay</div>
                <div className="space-y-2 text-sm">
                  <div className="flex items-center justify-between gap-2">
                    <span>Binance Pay ID: <strong>{status.binance.id}</strong></span>
                    <CopyButton text={status.binance.id} />
                  </div>
                  <div>Name: <strong>{status.binance.name}</strong></div>
                  <div className="flex items-center justify-between gap-2">
                    <span>Note: <strong>{status.binance.note}</strong></span>
                    <CopyButton text={status.binance.note} />
                  </div>
                  <p className="text-xs text-gray-500">Send exactly {Number(status.binance.amount).toFixed(2)} USDT and put the note in the Binance payment note.</p>
                </div>
                {status.binance.orderIdSent ? (
                  <p className="text-sm text-emerald-700 dark:text-emerald-400">
                    ✅ Binance Order ID {status.binance.orderIdSent} received. Support will confirm your payment shortly — this page
                    updates automatically.
                  </p>
                ) : (
                  <div className="space-y-2">
                    <label className="block text-sm font-medium">After paying: Binance Order ID (from Payment Details)</label>
                    <input className={inputClass} value={binanceId} onChange={e => setBinanceId(e.target.value)} placeholder="e.g. 321547896541235" />
                    <label className="block text-sm font-medium">Screenshot (optional)</label>
                    <input type="file" accept="image/png,image/jpeg,image/webp" onChange={e => setBinanceShot(e.target.files?.[0] || null)} />
                    <button className="btn btn-primary w-full" onClick={sendBinanceProof} disabled={Boolean(busy) || binanceId.trim().length < 8}>
                      I've paid
                    </button>
                  </div>
                )}
              </div>
            )}
            {intl && stage === 'PAYMENT' && (
              <div className="rounded-xl border-2 border-emerald-500 p-3 space-y-3">
                <div className="font-semibold">📱 Send Ksh {intl.amount} to M-Pesa from abroad</div>
                <div className="space-y-2 text-sm">
                  <div className="flex items-center justify-between gap-2">
                    <span>M-Pesa number: <strong>{intl.number}</strong></span>
                    <CopyButton text={intl.number} />
                  </div>
                  <div className="flex items-center justify-between gap-2">
                    <span>Name: <strong>{intl.name}</strong></span>
                    <CopyButton text={intl.name} />
                  </div>
                  <div className="flex items-center justify-between gap-2">
                    <span>Amount to arrive: <strong>Ksh {intl.amount}</strong></span>
                    <CopyButton text={intl.amount} />
                  </div>
                  <div className="flex items-center justify-between gap-2">
                    <span>Reference / note: <strong>{intl.note}</strong></span>
                    <CopyButton text={intl.note} />
                  </div>
                  <p className="text-xs text-gray-500">
                    Use Wise, WorldRemit, Remitly, Vodacom M-Pesa (TZ), Airtel Money or any service that sends to Kenyan M-Pesa. Choose
                    Kenya → M-Pesa (mobile money) and add the reference in the note if the service allows it.
                  </p>
                  <p className="text-xs font-medium text-amber-700 dark:text-amber-400">
                    ⚠️ The full Ksh {intl.amount} must arrive. Sending fees are yours — choose “recipient gets Ksh {intl.amount}” where offered.
                  </p>
                </div>
                {intl.refSent ? (
                  <p className="text-sm text-emerald-700 dark:text-emerald-400">
                    ✅ Transfer reference {intl.refSent} received. Support will confirm your payment once the money arrives — this page
                    updates automatically.
                  </p>
                ) : (
                  <div className="space-y-2">
                    <label className="block text-sm font-medium">After sending: transfer reference (from the service's receipt)</label>
                    <input className={inputClass} value={binanceId} onChange={e => setBinanceId(e.target.value)} placeholder="e.g. Wise #123456789 or the M-Pesa code" />
                    <label className="block text-sm font-medium">Screenshot of the receipt (optional)</label>
                    <input type="file" accept="image/png,image/jpeg,image/webp" onChange={e => setBinanceShot(e.target.files?.[0] || null)} />
                    <button className="btn btn-primary w-full" onClick={sendBinanceProof} disabled={Boolean(busy) || binanceId.trim().length < 8}>
                      I've paid
                    </button>
                  </div>
                )}
              </div>
            )}
            {intl && stage === 'PAYMENT_FAILED' && (
              <p className="text-sm text-red-600 dark:text-red-400">
                The transfer was not confirmed. If you sent it, message support below with your transfer reference.
              </p>
            )}
            {status.paymentMethod === 'BINANCE_USDT' && stage === 'PAYMENT_FAILED' && (
              <p className="text-sm text-red-600 dark:text-red-400">
                The Binance payment was not confirmed. If you paid, message support below with your Binance Order ID.
              </p>
            )}

            {!isManual && stage === 'PAYMENT' && (
              <p className="text-sm">
                Check your phone and enter your M-Pesa PIN. This page updates automatically once payment is confirmed.
              </p>
            )}
            {!isManual && stage === 'PAYMENT_FAILED' && (
              <p className="text-sm text-red-600 dark:text-red-400">
                The M-Pesa request did not go through. Check the number and tap “Resend M-Pesa request”, or pay
                to the till and paste the M-Pesa message below.
              </p>
            )}
            {['PAYMENT', 'PAYMENT_FAILED'].includes(stage) && (
              <div className="flex flex-wrap gap-2">
                {!isManual && (
                  <>
                    <input className={`${inputClass} max-w-xs`} value={phone} onChange={e => setPhone(e.target.value)} />
                    <button className="btn btn-primary" onClick={resend} disabled={Boolean(busy)}>
                      Resend M-Pesa request
                    </button>
                  </>
                )}
                <button className="btn btn-outline" onClick={cancelOrder}>
                  Cancel order
                </button>
              </div>
            )}

            {['PAYMENT', 'PAYMENT_FAILED'].includes(stage) && config?.tillNumber && !isManual && (
              <div className="rounded-xl border border-gray-200 dark:border-gray-700 p-3 space-y-2">
                <div className="font-semibold text-sm">
                  Paid via Buy Goods Till {config.tillNumber} instead? (Ksh. {status.amount})
                </div>
                {status.proofSubmitted ? (
                  <p className="text-sm text-emerald-700 dark:text-emerald-400">
                    ✅ Payment message received. Support will confirm it shortly — this page updates automatically.
                  </p>
                ) : (
                  <>
                    <textarea
                      className={inputClass}
                      rows={3}
                      value={sms}
                      onChange={e => setSms(e.target.value)}
                      placeholder="Paste the full M-Pesa confirmation message here"
                    />
                    <button className="btn btn-primary" onClick={sendProof} disabled={Boolean(busy) || sms.trim().length < 20}>
                      Send payment confirmation
                    </button>
                  </>
                )}
              </div>
            )}

            {status.reports?.length > 0 && (
              <div className="space-y-2">
                <div className="font-semibold">Your reports</div>
                {status.reports.length > 1 && (
                  <button type="button" className="btn btn-primary w-full text-sm" disabled={downloadingAll}
                    onClick={async () => {
                      setDownloadingAll(true)
                      try { await downloadAllLinks(status.reports.map(r => reportsApi.reportUrl(status.orderId, order.token, r.id))) }
                      finally { setDownloadingAll(false) }
                    }}>
                    {downloadingAll ? 'Downloading…' : `⬇️ Download all ${status.reports.length} reports`}
                  </button>
                )}
                {status.reports.map(r => (
                  <a
                    key={r.id}
                    className="flex items-center gap-2 rounded-xl border border-gray-200 dark:border-gray-700 p-2 pl-3 hover:bg-gray-50 dark:hover:bg-slate-800"
                    href={reportsApi.reportUrl(status.orderId, order.token, r.id)}
                    aria-label={`Download ${r.name}`}
                  >
                    <span className="flex-1 min-w-0 break-all text-sm">📄 {r.name}</span>
                    <span className="shrink-0 rounded-lg bg-emerald-600 px-3 py-2 text-sm font-bold text-white">⬇️ Download</span>
                  </a>
                ))}
                <p className="text-xs text-gray-500">
                  Only this device can open this order. Reports are removed automatically after 48 hours.
                </p>
              </div>
            )}

            {status.gptzero?.length > 0 && !status.deleted && <GptzeroResults items={status.gptzero} />}

            {status.highlights?.length > 0 && !status.deleted && (
              <HighlightsOffer order={order} items={status.highlights} defaultPhone={phone} onStatus={setStatus} wallet={wallet} onWallet={setWallet} />
            )}

            {stage === 'DELIVERED' && !status.deleted && (
              <button className="btn btn-outline text-sm text-red-600" onClick={deleteFiles}>
                🗑 Delete my documents and reports
              </button>
            )}
            {status.deleted && (
              <p className="rounded-xl bg-gray-50 dark:bg-slate-800 p-3 text-sm">
                Your documents and reports have been deleted from our server.
              </p>
            )}

            <div>
              <TurnitinMessages key={order.orderId} orderId={order.orderId} messages={status.messages || []} />
              {status.chatOpensAt && !status.deleted && (
                <p className="mt-2 rounded-xl bg-gray-50 dark:bg-slate-800 p-3 text-sm text-gray-700 dark:text-gray-300">
                  ⏳ Your reports are processing and usually arrive in time. Messaging opens at{' '}
                  <b>{new Date(status.chatOpensAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</b> if they
                  have not arrived by then.
                </p>
              )}
              {stage !== 'CANCELLED' && !status.deleted && !status.chatOpensAt && (
                <div className="mt-2 flex gap-2">
                  <input
                    className={inputClass}
                    value={note}
                    maxLength={1000}
                    onChange={e => setNote(e.target.value)}
                    onKeyDown={e => e.key === 'Enter' && note.trim() && sendNote()}
                    placeholder="Message support about this order…"
                  />
                  <button className="btn btn-outline whitespace-nowrap" onClick={sendNote} disabled={!note.trim() || Boolean(busy)}>
                    Send
                  </button>
                </div>
              )}
            </div>
          </div>
          )
        })()}

        {!order && recent.length > 0 && (
          <RecentOrders recent={recent} onOpen={openSaved} onForget={forgetSaved} />
        )}
      </div>
    </div>
  )
}
