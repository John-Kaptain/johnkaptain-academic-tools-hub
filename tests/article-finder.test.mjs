// JK_ARTICLE_FINDER_V1: wiring checks for the search step on Article Unlocks / Ebooks (no network).
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
const read = f => readFileSync(new URL('../' + f, import.meta.url), 'utf8')
const modal = read('src/components/Modal.jsx')
assert(modal.includes("const FINDER = { 'article-unlocks': 'article', ebooks: 'book' }"))
assert(modal.includes("apiJson('/api/shop/find'"), 'searches before paying')
assert(modal.includes('const readyToPay = !finderKind || Boolean(lookup)'), 'payment shows after the check')
assert((modal.match(/\.\.\.\(request \? \{ request \} : \{\}\)/g) || []).length === 2, 'M-Pesa and abroad checkouts carry the request')
assert(read('src/components/ShopWallet.jsx').includes('...(request ? { request } : {})'), 'balance payments carry the request')
assert(modal.includes("setStep(lookupRef.current?.found ? 'success' : 'delivery')"), 'found files go straight to the chat')
assert(!/lookup\.url|downloadUrl/.test(modal), 'no download link before payment')
// JK_FINDER_ALTERNATIVES_V1: a chosen alternative is what gets ordered and delivered.
assert(modal.includes('const request = finderKind && selected ? { text: reqText.trim(), lookupId: selected.lookupId } : null'), 'the chosen file is ordered')
assert(modal.includes('useEffect(() => { lookupRef.current = selected }, [selected])'), 'a chosen alternative goes straight to the chat')
assert(modal.includes('Available on support request') && modal.includes('you get a full refund'), 'support request wording with refund')
assert(modal.includes('Or download one of these right away') && modal.includes('setChoice(a.lookupId)'))
assert(!/we.ll source|JK will get it/i.test(modal), 'no promise to source it')
assert(!/a\.source/.test(modal), 'where a file comes from is never shown')
console.log('PASS: article/ebook finder on the cards: check first, same price, file in the order chat after paying; downloadable alternatives; support request with refund')
