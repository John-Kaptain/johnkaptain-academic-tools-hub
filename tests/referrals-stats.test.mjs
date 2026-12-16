// JK_REFERRALS_V1 / JK_PUBLIC_STATS_V1 / JK_DETECTION_LAYOUT_V1: wiring checks (no network).
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
const read = f => readFileSync(new URL('../' + f, import.meta.url), 'utf8')

const acct = read('src/account.js')
assert(acct.includes("url.searchParams.get('ref')") && acct.includes('/^[A-Z2-9]{6}$/'), '?ref=CODE is captured and checked')
assert(acct.includes("window.history.replaceState"), 'the code is removed from the address bar')
assert(acct.includes('...(ref ? { ref } : {})'), 'the code goes with the first sign-in')
assert(acct.includes("referral: () => call('/referral')"))
assert(read('src/components/AccountModal.jsx').includes('<ReferralPanel />'), 'customers see their link')
assert(read('src/reseller.jsx').includes('<ReferralPanel balanceLabel="reseller balance" />'), 'resellers see their link')
const app = read('src/App.jsx')
assert(app.includes('<StatsSection />'), 'stats section at the end of the catalogue')
assert(app.includes('Earn 15% for every friend you refer.'), 'welcome box mentions the 15% referral')
assert(read('src/components/StatsSection.jsx').includes('/api/web/stats'))
for (const f of ['src/components/TurnitinCard.jsx', 'src/components/GptzeroCard.jsx'])
  assert(!read(f).includes('col-span'), f + ' sits in its own row, not stretched across the tools grid')
assert(app.includes('lg:fixed lg:inset-x-0 lg:bottom-0') && app.includes("'--jk-bottom'"), 'stats and footer pinned on computers only, page keeps room for them')
const footer = read('src/components/Footer.jsx')
assert((footer.match(/chat\.whatsapp\.com/g) || []).length === 2 && footer.includes('rounded-full bg-green-600'), 'both WhatsApp group links are buttons')
console.log('PASS: WhatsApp group buttons; stats and footer pinned at the bottom on computers; referral link capture and panels, welcome referral box, orders delivered stats, detection cards side by side')
