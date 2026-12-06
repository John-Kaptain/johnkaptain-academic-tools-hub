// JK_SIGNIN_NUDGE_V1: the order card tells customers who aren't signed in why to sign in / get the app.
import assert from 'node:assert'
import fs from 'node:fs'

const read = p => fs.readFileSync(new URL(`../${p}`, import.meta.url), 'utf8')
const card = read('src/components/ReportsCheckout.jsx')
const box = card.slice(card.indexOf('function SignInNudge'), card.indexOf('function formatSize'))

assert(box.includes('if (signedIn ||'), 'hidden once signed in')
assert(box.includes("'jk-account-changed'"), 'disappears right after signing in')
assert(/\['PAID', 'PROCESSING', 'PARTLY_DELIVERED', 'DELIVERED'\]/.test(box), 'paid orders only')
assert(box.includes('c.canCancel') && box.includes('refundWaiting'), 'not doubled with the cancel / waiting-refund boxes')
for (const t of ['any phone or computer', 'get more from your orders', 'Recheck', 'money back', 'one tap', 'Get the app'])
  assert(box.includes(t), `mentions: ${t}`)
assert(box.includes("new Event('jk-open-account')"), 'button opens the sign-in window')
assert(card.includes('<SignInNudge status={status} />'), 'shown on the order card')

const app = read('src/App.jsx')
assert(/addEventListener\('jk-open-account', open\)/.test(app), 'App opens the account window')
assert(read('src/components/AccountModal.jsx').includes('z-[60]'), 'account window above the order card')
const install = read('src/components/InstallAppButton.jsx')
assert(/!hidden && \(before \|\| wrapperClassName/.test(install), 'app line hides with the button once installed')

console.log('PASS: sign-in / app box on the order card for customers who are not signed in')
