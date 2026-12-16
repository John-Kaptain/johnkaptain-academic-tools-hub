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
console.log('PASS: article/ebook finder on the cards: check first, same price, file in the order chat after paying')
