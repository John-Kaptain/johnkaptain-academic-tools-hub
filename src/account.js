// JK_CUSTOMER_ACCOUNTS_V1: optional sign-in (emailed 6-digit code) so a
// customer's Turnitin and shop orders follow them to any device. The session
// is remembered on this device until they sign out (renewed on each visit).
import { REPORTS_API, savedOrders, rememberOrder } from './reportsApi.js'
import { savedShopOrders, rememberShopOrder } from './shopChat.js'

const KEY = 'jk-account'
const SITE_REF_KEY = 'jk-ref'
// JK_RESELLER_REFERRALS_V1: a reseller's invite link opens /reseller; it is kept apart
// from website referral links so each only applies on its own page.
const onResellerPage = () => typeof window !== 'undefined' && /^\/reseller(\.html)?\/?$/.test(window.location.pathname)
const REF_KEY = onResellerPage() ? 'jk-reseller-ref' : SITE_REF_KEY

// JK_REFERRALS_V1: a friend's link (?ref=CODE) is remembered on this device until
// they sign in for the first time; the hub links new accounts only.
export function pendingRef() {
  try { return localStorage.getItem(REF_KEY) || '' } catch { return '' }
}
if (typeof window !== 'undefined') {
  try {
    const url = new URL(window.location.href)
    const ref = (url.searchParams.get('ref') || '').trim().toUpperCase()
    if (/^[A-Z2-9]{6}$/.test(ref)) {
      try { localStorage.setItem(REF_KEY, ref) } catch { /* storage unavailable */ }
    }
    if (url.searchParams.has('ref')) {
      url.searchParams.delete('ref')
      window.history.replaceState(null, '', url.pathname + url.search + url.hash)
    }
  } catch { /* ignore */ }
}

export function currentAccount() {
  try {
    const a = JSON.parse(localStorage.getItem(KEY) || 'null')
    return a?.session && a?.email ? a : null
  } catch {
    return null
  }
}
function setAccount(a) {
  try {
    if (a) localStorage.setItem(KEY, JSON.stringify(a))
    else localStorage.removeItem(KEY)
  } catch {
    /* storage unavailable */
  }
  window.dispatchEvent(new Event('jk-account-changed'))
}

async function call(path, { method = 'GET', json } = {}) {
  const a = currentAccount()
  const res = await fetch(`${REPORTS_API}/api/web/account${path}`, {
    method,
    headers: { ...(json ? { 'Content-Type': 'application/json' } : {}), ...(a ? { 'X-Account-Session': a.session } : {}) },
    body: json ? JSON.stringify(json) : undefined,
  })
  const data = await res.json().catch(() => ({}))
  if (res.status === 401 && a) setAccount(null) // signed out elsewhere or expired
  if (!res.ok) throw new Error(data?.error || `Request failed (${res.status})`)
  return data
}

const localOrders = () => [
  ...savedOrders().map(o => ({ kind: 'report', id: o.orderId, token: o.token })),
  ...savedShopOrders().map(o => ({ kind: 'shop', id: o.orderId, token: o.token })),
]

export const account = {
  sendCode: email => call('/code', { method: 'POST', json: { email } }),
  async verify(email, code, name = '') {
    const ref = pendingRef()
    const r = await call('/verify', { method: 'POST', json: { email, code, name, ...(ref ? { ref, ...(onResellerPage() ? { refKind: 'reseller' } : {}) } : {}) } })
    setAccount({ session: r.session, email: r.email, name: r.name || null })
    try { localStorage.removeItem(REF_KEY) } catch { /* storage unavailable */ }
    // Orders already on this device join the account.
    await call('/claim', { method: 'POST', json: { orders: localOrders() } }).catch(() => {})
    return r
  },
  async list() {
    const r = await call('')
    const a = currentAccount()
    if (a && (a.name || null) !== (r.name || null)) setAccount({ ...a, name: r.name || null })
    return r
  },
  // JK_CUSTOMER_NAMES_V1: optional name so JK can recognise the customer's orders.
  async setName(name) {
    const r = await call('/name', { method: 'POST', json: { name } })
    const a = currentAccount()
    if (a) setAccount({ ...a, name: r.name })
    return r
  },
  // Which of these file names can be RECHECKed (same file, first check paid in the last 24 h).
  recheck: names => call('/recheck', { method: 'POST', json: { names } }),
  // Opening an order from the account on this device: save a key for it here.
  async open(kind, id) {
    const local = kind === 'shop' ? savedShopOrders().find(o => o.orderId === id) : savedOrders().find(o => o.orderId === id)
    if (local) return local
    const { token } = await call(`/orders/${kind}/${encodeURIComponent(id)}/key`, { method: 'POST' })
    if (kind === 'shop') rememberShopOrder({ orderId: id, token })
    else rememberOrder(id, token)
    return { orderId: id, token }
  },
  // JK_REFERRALS_V1: { code, link, percent, purchases, friends, earned }
  referral: (kind = 'customer') => call(kind === 'reseller' ? '/referral?kind=reseller' : '/referral'),
  async signOut() {
    await call('/signout', { method: 'POST' }).catch(() => {})
    setAccount(null)
  },
}

// New orders on this device join the account automatically.
if (typeof window !== 'undefined') {
  window.addEventListener('jk-order-saved', e => {
    if (!currentAccount() || !e.detail?.id) return
    call('/claim', { method: 'POST', json: { orders: [e.detail] } }).catch(() => {})
  })
}
