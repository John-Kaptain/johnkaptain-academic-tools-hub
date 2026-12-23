// JK_RESELLERS_V1: the reseller page (jkacademictoolshub.com/reseller). Not linked from the
// site. A reseller signs in with the email JK added for them (6-digit email code), sees their
// prepaid balance, tops it up by M-Pesa, and submits up to 10 documents per order for full
// Turnitin reports (AI + Similarity), paid from the balance. Prices and balances are only
// fetched after a registered reseller has signed in.
import React, { useEffect, useRef, useState } from 'react'
import { createRoot } from 'react-dom/client'
import './index.css'
import { account, currentAccount, pendingRef } from './account.js'
import { reportsApi, REPORTS_API, identityHeaders } from './reportsApi.js'
import InstallAppButton from './components/InstallAppButton.jsx'
import FestiveBanner from './components/FestiveBanner.jsx'
import OrderPagination from './components/OrderPagination.jsx'
import ReferralPanel from './components/ReferralPanel.jsx'
import { orderPage, canDeleteOrder, selectedOnPage } from './orderPagination.js'

const STAGE = {
  PAID: 'Paid — starting',
  PROCESSING: 'Processing',
  PARTLY_DELIVERED: 'Reports arriving',
  DELIVERED: 'Reports ready',
  CANCELLED: 'Cancelled',
}
const when = ms => (ms ? new Date(ms).toLocaleString([], { dateStyle: 'medium', timeStyle: 'short' }) : '')
const KIND = { topup: '💳 Top-up', charge: '📄 Reports', refund: '↩ Refund', adjust: '✍ Adjustment', welcome: '🎁 Welcome slots' }
const input = 'w-full rounded-xl border border-gray-300 dark:border-gray-700 bg-white dark:bg-slate-900 px-3 py-2'

function SignIn({ onSignedIn }) {
  const [email, setEmail] = useState('')
  const [code, setCode] = useState('')
  const [sent, setSent] = useState(false)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  async function send(e) {
    e.preventDefault(); setError(''); setBusy(true)
    try { await account.sendCode(email.trim()); setSent(true) } catch (err) { setError(err.message) } finally { setBusy(false) }
  }
  async function verify(e) {
    e.preventDefault(); setError(''); setBusy(true)
    try { await account.verify(email.trim(), code.trim()); onSignedIn() } catch (err) { setError(err.message) } finally { setBusy(false) }
  }
  return (
    <div className="card p-5 rounded-2xl bg-white dark:bg-slate-900 shadow max-w-md mx-auto">
      <h2 className="text-xl font-bold">Reseller sign-in</h2>
      <p className="mt-1 text-sm text-gray-600 dark:text-gray-300">Sign in with your reseller email. We send you a 6-digit code.</p>
      <p className="mt-1 text-sm text-gray-600 dark:text-gray-300">New here? Sign in with your email to request reseller access.</p>
      {/* JK_RESELLER_REFERRALS_V1 */}
      {pendingRef() && (
        <p className="mt-2 rounded-lg bg-emerald-50 dark:bg-emerald-900/30 px-3 py-2 text-sm text-emerald-900 dark:text-emerald-200">
          🤝 You were invited by a JK reseller. Sign in with your email to request your own reseller account for Turnitin reports.
        </p>
      )}
      {!sent ? (
        <form onSubmit={send} className="mt-4 space-y-3">
          <input className={input} type="email" required placeholder="you@example.com" value={email} onChange={e => setEmail(e.target.value)} />
          <button className="btn btn-primary w-full" disabled={busy}>{busy ? 'Sending…' : 'Send code'}</button>
        </form>
      ) : (
        <form onSubmit={verify} className="mt-4 space-y-3">
          <p className="text-sm">Enter the code sent to <strong>{email}</strong> (check spam too).</p>
          <input className={input} inputMode="numeric" maxLength={6} placeholder="123456" value={code} onChange={e => setCode(e.target.value.replace(/\D/g, ''))} />
          <button className="btn btn-primary w-full" disabled={busy || code.length !== 6}>{busy ? 'Checking…' : 'Sign in'}</button>
          <button type="button" className="text-sm underline" onClick={() => { setSent(false); setCode('') }}>Use another email</button>
        </form>
      )}
      {error && <p className="mt-3 text-sm text-red-600 dark:text-red-400">{error}</p>}
    </div>
  )
}

// JK_RESELLER_REQUESTS_V1: signed in, but not a reseller yet: ask JK for access.
function JoinRequest({ onSignOut }) {
  const [state, setState] = useState(null)
  const [name, setName] = useState('')
  const [phone, setPhone] = useState('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  useEffect(() => {
    reportsApi.resellerRequest()
      .then(r => { setState(r); setName(n => n || r.name || '') })
      .catch(err => setError(err.message))
  }, [])
  async function send(e) {
    e.preventDefault(); setError(''); setBusy(true)
    try { await reportsApi.sendResellerRequest(name.trim(), phone.trim()); setState(s => ({ ...s, pending: true })) }
    catch (err) { setError(err.message) } finally { setBusy(false) }
  }
  return (
    <div className="p-5 rounded-2xl bg-white dark:bg-slate-900 shadow max-w-md mx-auto">
      {!state && !error && <p className="text-gray-500">Loading…</p>}
      {state?.pending && (
        <>
          <h2 className="text-xl font-bold">✅ Request sent</h2>
          <p className="mt-2 text-sm text-gray-600 dark:text-gray-300">
            JK will review your request for <strong>{state.email}</strong>. Once approved, this page opens on its own (keep it open, or come back later and sign in with the same email).
          </p>
        </>
      )}
      {state && !state.pending && (
        <form onSubmit={send} className="space-y-3">
          <h2 className="text-xl font-bold">Become a reseller</h2>
          <p className="text-sm text-gray-600 dark:text-gray-300">
            <strong>{state.email}</strong> is not a reseller account yet. Send a request and JK will add you — no need to send your email separately.
          </p>
          <label className="block text-sm font-medium">Your name or business name</label>
          <input className={input} required maxLength={80} value={name} onChange={e => setName(e.target.value)} placeholder="e.g. Jane Wanjiku / Alpha Writers" autoComplete="name" />
          <label className="block text-sm font-medium">M-Pesa number <span className="font-normal text-gray-500">(optional)</span></label>
          <input className={input} inputMode="tel" value={phone} onChange={e => setPhone(e.target.value)} placeholder="07XXXXXXXX" autoComplete="tel" />
          <button className="btn btn-primary w-full" disabled={busy || !name.trim()}>{busy ? 'Sending…' : 'Request reseller access'}</button>
        </form>
      )}
      {error && <p className="mt-3 text-sm text-red-600 dark:text-red-400">{error}</p>}
      <button className="btn btn-outline mt-4" onClick={onSignOut}>Sign out</button>
    </div>
  )
}

function Portal() {
  const [me, setMe] = useState(null)
  const [denied, setDenied] = useState('')
  const [notReseller, setNotReseller] = useState(false)
  const [error, setError] = useState('')
  const [notice, setNotice] = useState('')
  // JK_RESELLER_FILES_V1: each upload is { file, filter, sel }.
  const [files, setFiles] = useState([])
  const [page, setPage] = useState(1)
  const [picked, setPicked] = useState(() => new Set()) // orders ticked for deletion
  const [downloading, setDownloading] = useState('') // which report is being fetched
  const [refreshing, setRefreshing] = useState('') // JK_RESELLER_REFRESH_V1: '' | 'busy' | 'done'
  const [busy, setBusy] = useState('')
  const [count, setCount] = useState(1) // reports to top up for
  const [phone, setPhone] = useState('')
  const [waitingTopup, setWaitingTopup] = useState(false)
  const inputRef = useRef(null)

  async function load() {
    try {
      const r = await reportsApi.reseller()
      setMe(r); setDenied(''); setNotReseller(false)
      setPhone(p => p || (r.phone ? '0' + String(r.phone).slice(3) : ''))
      return r
    } catch (err) {
      if (/registered resellers/i.test(err.message)) { setNotReseller(true); setDenied(err.message) }
      else if (/paused|not available/i.test(err.message)) setDenied(err.message)
      else setError(err.message)
      return null
    }
  }
  useEffect(() => { load() }, [])
  // Keep the balance current (top-ups, orders, and changes JK makes in the admin panel):
  // every 20 s while the page is open, and straight away when the reseller returns to the tab.
  useEffect(() => {
    const tick = () => { if (document.visibilityState === 'visible') load() }
    const t = setInterval(tick, 20000)
    document.addEventListener('visibilitychange', tick)
    return () => { clearInterval(t); document.removeEventListener('visibilitychange', tick) }
  }, [])
  // While a top-up is waiting, check every 5 s for up to 2 minutes.
  useEffect(() => {
    if (!waitingTopup) return
    let n = 0
    const start = me?.balance ?? 0
    const t = setInterval(async () => {
      n++
      const r = await load()
      if ((r && r.balance > start) || n >= 24) {
        clearInterval(t); setWaitingTopup(false)
        if (r && r.balance > start) setNotice(`Top-up received. Balance: Ksh ${r.balance}.`)
      }
    }, 5000)
    return () => clearInterval(t)
  }, [waitingTopup])

  const signOut = async () => { await account.signOut(); location.reload() }
  if (notReseller) return <JoinRequest onSignOut={signOut} />
  if (denied) {
    return (
      <div className="p-5 rounded-2xl bg-white dark:bg-slate-900 shadow max-w-md mx-auto">
        <p className="font-semibold">{denied}</p>
        <button className="btn btn-outline mt-4" onClick={async () => { await account.signOut(); location.reload() }}>Sign out</button>
      </div>
    )
  }
  if (!me) return <p className="text-center text-gray-500">{error || 'Loading…'}</p>

  const max = me.maxFiles || 10
  const total = files.length * me.price
  const short = total > me.balance
  // Top-ups are chosen in reports: amount = reports × price (M-Pesa limit Ksh 150,000).
  const maxCount = Math.max(1, Math.floor(150000 / me.price))
  const pick = n => setCount(Math.min(maxCount, Math.max(1, Math.floor(Number(n) || 1))))

  function addFiles(list) {
    setError(''); setNotice('')
    const next = [...files]
    for (const f of list) {
      const ext = f.name.slice(f.name.lastIndexOf('.')).toLowerCase()
      if (!['.pdf', '.docx', '.doc', '.rtf', '.txt', '.pptx'].includes(ext)) { setError(`${f.name}: only PDF, DOC, DOCX, RTF, TXT and PPTX files.`); continue }
      if (f.size > 20 * 1024 * 1024) { setError(`${f.name}: larger than 20 MB.`); continue }
      if (next.length >= max) { setError(`Up to ${max} documents per order.`); break }
      // JK_PPTX_CHOICE_V1: a PowerPoint waits for the reseller's choice (Similarity only, one report, or convert).
      if (!next.some(x => x.file.name === f.name && x.file.size === f.size)) next.push({ file: f, filter: 'FILTERED', sel: false, pptxAsk: ext === '.pptx' })
    }
    setFiles(next)
  }
  async function submit() {
    setError(''); setNotice('')
    try {
      setBusy('Creating order…')
      const created = await reportsApi.createOrder()
      for (let i = 0; i < files.length; i++) {
        setBusy(`Uploading ${i + 1} of ${files.length}: ${files[i].file.name}`)
        await reportsApi.upload(created.orderId, created.token, files[i].file)
      }
      setBusy('Submitting…')
      await reportsApi.resellerCheckout(created.orderId, created.token, me.similarityFilterChoice ? files.map(f => f.filter) : null,
        files.some(f => /\.pptx$/i.test(f.file.name)))
      setFiles([])
      setNotice(`Order submitted: ${files.length} report${files.length > 1 ? 's' : ''}, Ksh ${total} taken from your balance. Reports appear below when ready.`)
      await load()
    } catch (err) { setError(err.message) } finally { setBusy('') }
  }
  async function topup(e) {
    e.preventDefault(); setError(''); setNotice('')
    try {
      setBusy('Sending M-Pesa request…')
      await reportsApi.resellerTopup(count * me.price, phone)
      setNotice('Check your phone and enter your M-Pesa PIN. Your balance updates here when the payment is confirmed.')
      setWaitingTopup(true)
    } catch (err) { setError(err.message) } finally { setBusy('') }
  }
  async function getHighlights(o, h) {
    if (h.price && !window.confirm(`Get AI highlights for ${h.name}? Ksh ${h.price} will be taken from your balance.`)) return
    setError(''); setNotice('')
    try {
      setBusy('Requesting AI highlights…')
      await reportsApi.resellerHighlights(o.orderId, h.id)
      setNotice('AI highlights requested. They appear under this order when ready (usually a few minutes).')
      await load()
    } catch (err) { setError(err.message) } finally { setBusy('') }
  }
  async function cancelOrder(o) {
    if (!window.confirm(`Cancel order ${o.orderId}? Ksh ${o.cancelRefund.amount} goes back to your balance, and reports that arrive later won't be sent.`)) return
    setError(''); setNotice('')
    try {
      setBusy('Cancelling…')
      await reportsApi.resellerCancel(o.orderId)
      setNotice(`Order ${o.orderId} cancelled. Ksh ${o.cancelRefund.amount} is back in your balance.`)
      await load()
    } catch (err) { setError(err.message) } finally { setBusy('') }
  }
  const pagination = orderPage(me.orders, page, 10)
  const canDelete = canDeleteOrder
  const deletable = pagination.items.filter(canDelete)
  const selected = selectedOnPage(pagination.items, picked, canDelete)
  const changePage = n => { setPage(n); setPicked(new Set()) }
  const allPicked = deletable.length > 0 && deletable.every(o => picked.has(o.orderId))
  const togglePick = id => setPicked(p => { const n = new Set(p); if (n.has(id)) n.delete(id); else n.add(id); return n })
  async function deleteOrders() {
    const ids = selected.map(o => o.orderId)
    if (!ids.length) return
    if (!window.confirm(`Delete ${ids.length} order${ids.length > 1 ? 's' : ''} (documents and reports) from our server? This cannot be undone.`)) return
    setError(''); setNotice('')
    try {
      setBusy('Deleting…')
      const { results } = await reportsApi.resellerDelete(ids)
      const failed = results.filter(r => !r.ok)
      setPicked(new Set())
      setNotice(failed.length ? `Deleted ${results.length - failed.length}. Not deleted: ${failed.map(r => `${r.orderId} (${r.error})`).join('; ')}` : `Deleted ${results.length} order${results.length > 1 ? 's' : ''}.`)
      const updated = await load()
      if (updated) setPage(orderPage(updated.orders, pagination.page, 10).page)
    } catch (err) { setError(err.message) } finally { setBusy('') }
  }
  const anySel = files.some(f => f.sel)
  const allSel = files.length > 0 && files.every(f => f.sel)
  const filterOptions = (
    <>
      <option value="FILTERED">Filter quotes + bibliography</option>
      {me.clientUnfilteredAvailable !== false && <option value="UNFILTERED">Do not filter</option>}
    </>
  )

  // Refresh button: spins while loading (at least ~0.6 s so it's visible), then shows "Updated".
  async function manualRefresh() {
    setRefreshing('busy')
    await Promise.all([load(), new Promise(res => setTimeout(res, 600))])
    setRefreshing('done')
    setTimeout(() => setRefreshing(r => (r === 'done' ? '' : r)), 1500)
  }
  async function downloadAll(o) {
    setDownloading(o.orderId + ':all')
    for (const r of o.reports) {
      await download(o.orderId, r, true)
      await new Promise(res => setTimeout(res, 700)) // phones allow several downloads when spaced out
    }
    setDownloading('')
  }
  async function download(orderId, report, inBatch = false) {
    if (!inBatch) setDownloading(orderId + ':' + report.id)
    try {
      const res = await fetch(`${REPORTS_API}/api/web/reseller/orders/${encodeURIComponent(orderId)}/reports/${report.id}`, { headers: identityHeaders() })
      if (!res.ok) throw new Error((await res.json().catch(() => ({}))).error || 'Download failed')
      const url = URL.createObjectURL(await res.blob())
      const a = document.createElement('a'); a.href = url; a.download = report.name
      document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(url), 10000)
    } catch (err) { setError(err.message) } finally { if (!inBatch) setDownloading('') }
  }

  return (
    <div className="space-y-4">
      <div className="p-5 rounded-2xl bg-white dark:bg-slate-900 shadow">
        <div className="flex flex-wrap items-center gap-3">
          <div className="flex-1">
            <div className="text-sm text-gray-500">Reseller · {me.name}</div>
            <div className="text-3xl font-extrabold">{me.reportsAffordable} report{me.reportsAffordable === 1 ? '' : 's'} left</div>
            <div className="text-sm text-gray-600 dark:text-gray-300">Balance Ksh {me.balance} · Ksh {me.price} per report (AI + Similarity)</div>
          </div>
          <button className="btn btn-outline" onClick={async () => { await account.signOut(); location.reload() }}>Sign out</button>
        </div>
        <div className="mt-4 text-sm font-semibold">Top up by M-Pesa: how many reports?</div>
        <form onSubmit={topup} className="mt-2 grid gap-2 sm:grid-cols-[1fr_1fr_auto]">
          <div className="flex items-center gap-2">
            <button type="button" className="btn btn-outline !px-4" aria-label="Fewer reports" onClick={() => pick(count - 1)} disabled={count <= 1}>−</button>
            <input className={`${input} text-center font-bold`} type="number" min="1" max={maxCount} step="1" aria-label="Number of reports"
              value={count} onChange={e => setCount(e.target.value === '' ? '' : Math.min(maxCount, Math.max(0, Math.floor(Number(e.target.value)))))} onBlur={() => pick(count)} />
            <button type="button" className="btn btn-outline !px-4" aria-label="More reports" onClick={() => pick(count + 1)}>+</button>
          </div>
          <input className={input} inputMode="tel" placeholder="M-Pesa number 07XXXXXXXX" value={phone} onChange={e => setPhone(e.target.value)} />
          <button className="btn btn-primary" disabled={Boolean(busy) || waitingTopup || !(count >= 1)}>{waitingTopup ? 'Waiting for payment…' : `💳 Pay Ksh ${(Number(count) || 0) * me.price}`}</button>
        </form>
        <div className="mt-4"><ReferralPanel kind="reseller" /></div>
      </div>

      <div className="p-5 rounded-2xl bg-white dark:bg-slate-900 shadow">
        <h2 className="text-lg font-bold">New order</h2>
        <div
          role="button" tabIndex={0}
          onClick={() => inputRef.current?.click()}
          onKeyDown={e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); inputRef.current?.click() } }}
          onDragOver={e => e.preventDefault()}
          onDrop={e => { e.preventDefault(); addFiles(e.dataTransfer.files) }}
          className="mt-3 cursor-pointer rounded-2xl border-[2.5px] border-dashed border-indigo-500 p-5 text-center"
        >
          <p className="font-bold">📄 Drop documents here, or tap to choose</p>
          <p className="text-xs text-gray-500 mt-1">PDF, DOC, DOCX, RTF or TXT · up to {max} per order · full report (AI + Similarity). PPTX: Similarity only.</p>
          <input ref={inputRef} type="file" multiple accept=".pdf,.doc,.docx,.rtf,.txt,.pptx" className="hidden" onChange={e => { addFiles(e.target.files); e.target.value = '' }} />
        </div>
        {files.length > 0 && (
          <div className="mt-3">
            <div className="flex flex-wrap items-center gap-3 text-sm">
              <label className="flex items-center gap-2 font-semibold">
                <input type="checkbox" className="h-4 w-4" checked={allSel} onChange={() => setFiles(files.map(f => ({ ...f, sel: !allSel })))} />
                Select all
              </label>
              <button type="button" className="text-red-600 underline disabled:opacity-40 disabled:no-underline" disabled={!anySel}
                onClick={() => setFiles(files.filter(f => !f.sel))}>Remove selected</button>
              {/* Only useful with 2+ documents; the label says what it sets. */}
              {me.similarityFilterChoice && files.length > 1 && (
                <label className="flex w-full sm:w-auto sm:ml-auto items-center gap-2">
                  <span className="shrink-0 text-gray-500">Similarity filter for all documents:</span>
                  <select className="min-w-0 flex-1 sm:flex-none rounded-lg border border-gray-300 dark:border-gray-700 bg-white dark:bg-slate-900 px-2 py-1" value=""
                    onChange={e => e.target.value && setFiles(files.map(f => ({ ...f, filter: e.target.value })))} aria-label="Similarity filtering for all documents">
                    <option value="">Set all…</option>
                    {filterOptions}
                  </select>
                </label>
              )}
            </div>
            <ul className="mt-2 space-y-2 text-sm">
              {files.map((f, i) => (
                <li key={f.file.name + i} className="flex flex-wrap items-center gap-2 rounded-xl border border-gray-200 dark:border-gray-700 p-2">
                  <input type="checkbox" className="h-4 w-4" checked={f.sel} aria-label={`Select ${f.file.name}`}
                    onChange={() => setFiles(files.map((x, k) => (k === i ? { ...x, sel: !x.sel } : x)))} />
                  <span className="flex-1 min-w-0 break-all">{i + 1}. {f.file.name}</span>
                  <button className="text-red-600 underline sm:order-last" onClick={() => setFiles(files.filter((_, k) => k !== i))}>Remove</button>
                  {/\.pptx$/i.test(f.file.name) && (f.pptxAsk ? (
                    <div className="w-full rounded-lg border border-amber-300 bg-amber-50 dark:border-amber-700 dark:bg-amber-900/30 p-2 space-y-2">
                      <p>ℹ️ <strong>PowerPoint: Similarity report only</strong> (Turnitin gives no AI report for slides), and it uses <strong>1 full report</strong> from your balance.
                        For both reports, save it as a PDF (File → Save As → PDF) and add that instead. The AI report needs enough full sentences (about 300 words).</p>
                      <div className="grid gap-2 sm:grid-cols-2">
                        <button type="button" className="btn btn-primary !py-1.5" onClick={() => setFiles(files.map((x, k) => (k === i ? { ...x, pptxAsk: false } : x)))}>
                          📊 Check Similarity only (1 report)
                        </button>
                        <button type="button" className="btn btn-outline !py-1.5" onClick={() => setFiles(files.filter((_, k) => k !== i))}>📄 I'll convert it to PDF</button>
                      </div>
                    </div>
                  ) : (
                    <span className="w-full text-xs text-gray-600 dark:text-gray-300">ℹ️ PowerPoint: Similarity report only (1 report).</span>
                  ))}
                  {me.similarityFilterChoice && (
                    <select className="w-full sm:w-auto rounded-lg border border-gray-300 dark:border-gray-700 bg-white dark:bg-slate-900 px-2 py-1" value={f.filter}
                      title="Similarity filtering" aria-label={`Similarity filtering for ${f.file.name}`}
                      onChange={e => setFiles(files.map((x, k) => (k === i ? { ...x, filter: e.target.value } : x)))}>
                      {filterOptions}
                    </select>
                  )}
                </li>
              ))}
            </ul>
          </div>
        )}
        {files.length > 0 && (
          <div className="mt-3">
            <div className="font-semibold">Total: Ksh {total} (from your balance)</div>
            {short && (
              <p className="text-sm text-amber-700 dark:text-amber-400">
                Your balance covers {me.reportsAffordable} report{me.reportsAffordable === 1 ? '' : 's'}.{' '}
                <button type="button" className="underline font-semibold" onClick={() => { pick(Math.ceil((total - me.balance) / me.price)); window.scrollTo({ top: 0, behavior: 'smooth' }) }}>
                  Top up {Math.ceil((total - me.balance) / me.price)} more report{Math.ceil((total - me.balance) / me.price) === 1 ? '' : 's'}
                </button>
              </p>
            )}
            {files.some(f => f.pptxAsk) && <p className="text-sm text-amber-700 dark:text-amber-400">Choose what to do with your PowerPoint file above.</p>}
            <button className="btn btn-primary mt-2 w-full" disabled={Boolean(busy) || short || files.some(f => f.pptxAsk)} onClick={submit}>Submit {files.length} document{files.length > 1 ? 's' : ''}</button>
          </div>
        )}
      </div>

      {(busy || error || notice) && (
        <p className={`rounded-xl p-3 text-sm ${error ? 'bg-red-50 text-red-700 dark:bg-red-950/40 dark:text-red-300' : 'bg-amber-50 dark:bg-amber-900/30'}`} role="status">{busy || error || notice}</p>
      )}

      <div className="p-5 rounded-2xl bg-white dark:bg-slate-900 shadow">
        <div className="flex items-center gap-2"><h2 className="text-lg font-bold flex-1">My reports</h2>
          <button className="btn btn-outline text-sm inline-flex items-center gap-1.5" onClick={manualRefresh} disabled={refreshing === 'busy'} aria-live="polite">
            <span className={refreshing === 'busy' ? 'inline-block animate-spin' : 'inline-block'} aria-hidden="true">{refreshing === 'done' ? '✅' : '🔄'}</span>
            {refreshing === 'busy' ? 'Refreshing…' : refreshing === 'done' ? 'Updated' : 'Refresh'}
          </button></div>
        {deletable.length > 0 && (
          <div className="mt-3 flex flex-wrap items-center gap-3 text-sm">
            <label className="flex items-center gap-2 font-semibold">
              <input type="checkbox" className="h-4 w-4" checked={allPicked}
                onChange={() => setPicked(allPicked ? new Set() : new Set(deletable.map(o => o.orderId)))} />
              Select all finished shown
            </label>
            <button type="button" className="btn btn-outline text-sm text-red-600" disabled={Boolean(busy) || selected.length === 0} onClick={deleteOrders}>
              🗑 Delete selected{selected.length ? ` (${selected.length})` : ''}
            </button>
            <span className="text-xs text-gray-500">Download your reports first. Orders still being checked can't be deleted yet.</span>
          </div>
        )}
        {me.orders.length === 0 ? <p className="mt-2 text-sm text-gray-500">No orders yet.</p> : (
          <div className="mt-3 space-y-3">
            {pagination.items.map(o => (
              <div key={o.orderId} className="rounded-xl border border-gray-200 dark:border-gray-700 p-3">
                <div className="flex flex-wrap items-center gap-2 text-sm">
                  {canDelete(o) && (
                    <input type="checkbox" className="h-4 w-4" checked={picked.has(o.orderId)} aria-label={`Select order ${o.orderId}`} onChange={() => togglePick(o.orderId)} />
                  )}
                  <strong>Order {o.orderId}</strong>
                  <span className="text-gray-500">{when(o.createdAt)}</span>
                  <span className="rounded-full bg-gray-100 dark:bg-slate-800 px-2">{STAGE[o.stage] || o.stage}</span>
                  {o.amount ? <span className="text-gray-500">Ksh {o.amount}</span> : null}
                </div>
                {(o.files || []).length > 0 && <div className="mt-1 text-xs text-gray-500">{o.files.map(f => f.name).join(' · ')}</div>}
                {/* JK_ORIGINALITY_HIGHLIGHTS_V1: AI highlights (free unless JK sets a reseller price). */}
                {(o.highlights || []).filter(h => h.state !== 'DELIVERED').map(h => (
                  <div key={h.id} className="mt-2 flex flex-wrap items-center gap-2 rounded-lg bg-indigo-50 dark:bg-indigo-950/40 p-2 text-sm">
                    <span className="w-full sm:w-auto sm:flex-1 min-w-0 [overflow-wrap:anywhere]">✨ AI highlights available for <strong>{h.name}</strong></span>
                    {h.state === 'AVAILABLE' ? (
                      <button type="button" className="btn btn-primary text-sm w-full sm:w-auto" disabled={Boolean(busy)} onClick={() => getHighlights(o, h)}>
                        {h.price ? `Get AI highlights · Ksh ${h.price}` : 'Get AI highlights (free)'}
                      </button>
                    ) : (
                      <span className="text-gray-500">{h.state === 'FAILED' || h.state === 'UNAVAILABLE' ? 'Not available' : 'Preparing… they appear here when ready'}</span>
                    )}
                  </div>
                ))}
                {/* JK_CANCEL_REFUND_V1: reports late → cancel; the reports go back to the balance. */}
                {o.cancelRefund?.cancelled && (
                  <p className="mt-2 text-sm text-amber-700 dark:text-amber-400">✖ Cancelled · Ksh {o.cancelRefund.amount} returned to your balance.</p>
                )}
                {o.cancelRefund && !o.cancelRefund.cancelled && o.cancelRefund.canCancel && (
                  <div className="mt-2 flex flex-wrap items-center gap-2">
                    <span className="text-xs text-gray-500">Taking longer than usual.</span>
                    <button type="button" className="btn btn-outline text-sm text-red-600" disabled={Boolean(busy)} onClick={() => cancelOrder(o)}>
                      ✖ Cancel &amp; get {Math.max(1, Math.round(o.cancelRefund.amount / me.price))} report{Math.round(o.cancelRefund.amount / me.price) === 1 ? '' : 's'} back
                    </button>
                  </div>
                )}
                {/* JK_RESELLER_DOWNLOADS_V1: one clear Download button per report, plus Download all. */}
                {(o.reports || []).length > 0 && (
                  <div className="mt-3 space-y-2">
                    {o.reports.length > 1 && (
                      <button type="button" className="btn btn-primary w-full text-sm" disabled={Boolean(downloading)} onClick={() => downloadAll(o)}>
                        {downloading === o.orderId + ':all' ? 'Downloading…' : `⬇️ Download all ${o.reports.length} reports`}
                      </button>
                    )}
                    {o.reports.map(r => (
                      <div key={r.id} className="flex items-center gap-2 rounded-lg bg-gray-50 dark:bg-slate-800 p-2">
                        <span className="flex-1 min-w-0 break-all text-sm">📄 {r.name}</span>
                        <button type="button" className="shrink-0 rounded-lg bg-emerald-600 px-3 py-2 text-sm font-bold text-white hover:bg-emerald-700 disabled:opacity-60"
                          disabled={Boolean(downloading)} onClick={() => download(o.orderId, r)} aria-label={`Download ${r.name}`}>
                          {downloading === o.orderId + ':' + r.id ? 'Downloading…' : '⬇️ Download'}
                        </button>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            ))}
          </div>
        )}
        <OrderPagination pagination={pagination} onPage={changePage} disabled={Boolean(busy)} />
      </div>

      <details className="p-5 rounded-2xl bg-white dark:bg-slate-900 shadow">
        <summary className="font-bold cursor-pointer">Statement</summary>
        {me.statement.length === 0 ? <p className="mt-2 text-sm text-gray-500">No activity yet.</p> : (
          <table className="mt-3 w-full text-sm">
            <tbody>
              {me.statement.map((l, i) => (
                <tr key={i} className="border-t border-gray-100 dark:border-gray-800">
                  <td className="py-1 text-gray-500">{when(l.at)}</td>
                  <td>{KIND[l.type] || l.type}</td>
                  <td className={l.amount > 0 ? 'text-emerald-700 dark:text-emerald-400' : ''}>{l.amount > 0 ? '+' : ''}{l.amount}</td>
                  <td className="text-gray-500">Ksh {l.balance}</td>
                  <td className="text-gray-500">{l.note}</td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </details>
    </div>
  )
}

function ResellerApp() {
  const [signedIn, setSignedIn] = useState(() => Boolean(currentAccount()))
  const [festive, setFestive] = useState(null)
  useEffect(() => {
    let active = true
    reportsApi.config().then(config => { if (active) setFestive(config.festive) }).catch(() => {})
    return () => { active = false }
  }, [])
  useEffect(() => {
    if (window.matchMedia?.('(prefers-color-scheme: dark)').matches) document.documentElement.classList.add('dark')
    const sync = () => setSignedIn(Boolean(currentAccount()))
    window.addEventListener('jk-account-changed', sync)
    return () => window.removeEventListener('jk-account-changed', sync)
  }, [])
  return (
    <div className="min-h-screen text-gray-900 dark:text-gray-100">
      <header className="site-header text-white shadow-lg">
        <div className="mx-auto max-w-3xl px-4 py-4 flex items-center gap-3">
          <a href="/" className="text-lg sm:text-xl font-extrabold leading-tight">JK Academic Tools Hub</a>
          <span className="ml-auto whitespace-nowrap rounded-full bg-white/20 px-3 py-1 text-sm font-semibold">🤝 Reseller</span>
          <InstallAppButton
            label="📲 App"
            appName="JK Reseller"
            installedKey="jk-reseller-app-installed"
            note="The JK Reseller app opens straight to your balance and reports."
            className="whitespace-nowrap rounded-full bg-white px-3 py-1 text-sm font-bold text-emerald-800 shadow hover:bg-emerald-50"
          />
        </div>
      </header>
      <main className="mx-auto max-w-3xl p-4">
        <FestiveBanner config={festive} variant="reseller" />
        {signedIn ? <Portal /> : <SignIn onSignedIn={() => setSignedIn(true)} />}
        <div className="mt-8 text-center">
          <p className="text-base font-semibold text-gray-700 dark:text-gray-200">Need help?</p>
          <a
            href="https://wa.me/254701730921?text=Hello%20JK%2C%20I%20am%20a%20reseller%20and%20need%20help."
            target="_blank"
            rel="noreferrer"
            className="mt-2 inline-flex items-center gap-3 rounded-2xl bg-[#25D366] px-6 py-3 text-lg font-bold text-white shadow-lg hover:bg-[#1ebe5b] transition"
          >
            <svg viewBox="0 0 32 32" width="28" height="28" fill="currentColor" aria-hidden="true">
              <path d="M16.04 3C8.85 3 3 8.83 3 16.01c0 2.3.6 4.54 1.75 6.52L3 29l6.65-1.74a13 13 0 0 0 6.39 1.63h.01C23.23 28.89 29 23.06 29 15.88 29 8.83 23.22 3 16.04 3Zm0 23.7h-.01a10.8 10.8 0 0 1-5.5-1.5l-.4-.24-3.95 1.03 1.05-3.85-.26-.4a10.7 10.7 0 0 1-1.65-5.73c0-5.96 4.86-10.8 10.83-10.8 5.96 0 10.72 4.84 10.72 10.67 0 5.97-4.86 10.82-10.83 10.82Zm5.94-8.1c-.33-.16-1.93-.95-2.23-1.06-.3-.11-.52-.16-.73.16-.22.33-.84 1.06-1.03 1.28-.19.22-.38.24-.7.08-.33-.16-1.38-.51-2.62-1.62-.97-.86-1.62-1.93-1.81-2.25-.19-.33-.02-.5.14-.66.15-.15.33-.38.49-.57.16-.19.22-.33.33-.54.11-.22.05-.41-.03-.57-.08-.16-.73-1.76-1-2.4-.26-.63-.53-.55-.73-.56h-.62c-.22 0-.57.08-.87.41-.3.33-1.14 1.11-1.14 2.71 0 1.6 1.17 3.15 1.33 3.36.16.22 2.3 3.5 5.56 4.91.78.34 1.39.54 1.86.69.78.25 1.49.21 2.05.13.63-.09 1.93-.79 2.2-1.55.27-.76.27-1.41.19-1.55-.08-.14-.3-.22-.62-.38Z"/>
            </svg>
            Chat with us on WhatsApp
          </a>
          <p className="mt-2 text-sm text-gray-500">0701 730 921</p>
        </div>
      </main>
    </div>
  )
}

// JK_RESELLER_APP_V1: the same service worker as the main site makes this page installable.
if (import.meta.env.PROD && 'serviceWorker' in navigator) {
  window.addEventListener('load', () => { navigator.serviceWorker.register('/sw.js').catch(() => {}) })
}

createRoot(document.getElementById('root')).render(<ResellerApp />)
