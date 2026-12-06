// JK_PPTX_CHOICE_V1: a PowerPoint gets a Similarity report only; the customer / reseller chooses
// "Check Similarity only" or "I'll convert it to PDF" before paying.
import assert from 'node:assert'
import fs from 'node:fs'

const read = p => fs.readFileSync(new URL(`../${p}`, import.meta.url), 'utf8')
const c = read('src/components/ReportsCheckout.jsx')
assert(c.includes("const pptxType = ['SIMILARITY', 'CHECK', 'RESALE'].find(t => services.some(s => s.type === t && !s.needsCode))"),
  'Similarity price, else the full price')
assert(c.includes("next.push({ file, type: pptxType, filter: 'FILTERED', pptxAsk: true })"), 'asks first')
assert(c.includes('📊 Check Similarity only') && c.includes("📄 I'll convert it to PDF"), 'two choices')
assert(c.includes("if (files.some(f => f.pptxAsk)) return setError("), 'no payment before choosing')
assert.equal((c.match(/disabled=\{!files\.length \|\| files\.some\(f => f\.pptxAsk\)/g) || []).length, 5, 'all pay buttons wait')
assert(c.includes("f.type === 'CHECK' && !isPptx(f.file.name) ? { ...f, type: 'RECHECK' }"), 'no Recheck for a PowerPoint')
assert(c.includes("isPptx(f.file.name) ? 'Similarity report only' : s.label"), 'honest label at the full price')

const r = read('src/reseller.jsx')
assert(r.includes("'.pptx'].includes(ext)") && r.includes('accept=".pdf,.doc,.docx,.rtf,.txt,.pptx"'), 'resellers can add PPTX')
assert(r.includes('📊 Check Similarity only (1 report)') && r.includes('1 full report'), 'reseller: one full report')
assert(r.includes('disabled={Boolean(busy) || short || files.some(f => f.pptxAsk)}'), 'reseller: waits for the choice')
assert(read('src/reportsApi.js').includes('acceptSimilarityOnly: true'), 'tells the server')
console.log('PASS: PowerPoint choice on the website (customers and resellers): Similarity only, or convert to PDF')
