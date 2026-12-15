import React, { useRef, useState } from 'react'

// JK_GPTZERO_V1: GPTZero AI reports. The price comes live from the hub
// (GPTZERO_PRICE_KES). When GPTZero is switched off (price 0 or no key) the card stays,
// marked "temporarily unavailable", with no upload box.
export const GPTZERO_IMAGE = 'https://gptzero.me/opengraph-image.png'

export default function GptzeroCard({ config, onChoose, hasOrders, onOpenOrders }) {
  const service = config?.gptzero
  const [dragging, setDragging] = useState(false)
  const inputRef = useRef(null)
  const loading = !config
  const closed = Boolean(config && (!config.enabled || !config.open))
  const unavailable = !loading && !closed && !service

  function start(fileList) {
    const files = Array.from(fileList || [])
    if (!files.length) return
    onChoose('GPTZERO', null, false, files)
  }

  return (
    <div className="relative flex h-full flex-col sm:flex-row lg:flex-col gap-4 rounded-2xl p-4 sm:p-5 bg-gradient-to-br from-white to-amber-50 dark:from-slate-900 dark:to-amber-950/30 ring-2 ring-amber-400 shadow-xl">
      <span className="absolute -top-3 left-4 rounded-full bg-amber-500 px-3 py-1 text-xs font-semibold text-white shadow">
        🤖 AI detection · Results in minutes
      </span>
      <img
        src={GPTZERO_IMAGE}
        alt="GPTZero AI detection result"
        className="w-full sm:w-2/5 sm:self-start aspect-square sm:aspect-auto sm:h-[18rem] lg:w-full lg:h-56 rounded-xl object-cover lg:object-contain bg-indigo-50"
        loading="lazy"
      />
      <div className="flex flex-1 flex-col">
        <h3 className="text-xl font-extrabold text-gray-900 dark:text-white">GPTZero AI Reports</h3>
        <p className="mt-1 text-sm text-gray-700 dark:text-gray-300">
          Check your document with GPTZero: AI, mixed and human percentages, GPTZero's verdict and the sentences it
          highlights as AI, shown right here. AI report only (no similarity).
        </p>
        {service && (
          <p className="mt-2 text-lg font-bold text-gray-900 dark:text-white">Ksh. {service.price} <span className="text-sm font-normal text-gray-600 dark:text-gray-300">per document</span></p>
        )}
        {/* JK_GPTZERO_WORD_LIMIT_V1: GPTZERO_MAX_WORDS on the hub. */}
        {service?.maxWords && (
          <p className="mt-1 text-sm font-semibold text-amber-800 dark:text-amber-300">
            📏 We check documents of up to {service.maxWords.toLocaleString('en-US')} words. Longer papers can't be checked.
          </p>
        )}

        {loading ? (
          <p className="mt-4 text-sm text-gray-500 dark:text-gray-400">Loading…</p>
        ) : closed ? (
          <p className="mt-4 rounded-xl bg-amber-100 dark:bg-amber-900/40 p-3 text-sm">
            {config.closedMessage || 'Website orders are temporarily unavailable.'}
          </p>
        ) : unavailable ? (
          <p className="mt-4 rounded-xl bg-amber-100 dark:bg-amber-900/40 p-3 text-sm font-semibold text-amber-900 dark:text-amber-200" role="status">
            ⏸️ GPTZero AI Reports are temporarily unavailable. Please check back later.
          </p>
        ) : (
          <>
            <ol className="mt-3 flex flex-wrap gap-1.5 text-xs font-semibold text-amber-900 dark:text-amber-200" aria-label="How it works">
              {['① Upload document', '② Pay (M-Pesa, Binance or balance)', '③ See your AI result'].map(step => (
                <li key={step} className="rounded-full bg-amber-100 dark:bg-amber-900/50 px-2.5 py-1">{step}</li>
              ))}
            </ol>
            <div
              role="button"
              tabIndex={0}
              aria-label="Choose a document for a GPTZero AI report"
              onClick={() => inputRef.current?.click()}
              onKeyDown={e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); inputRef.current?.click() } }}
              onDragOver={e => { e.preventDefault(); setDragging(true) }}
              onDragLeave={() => setDragging(false)}
              onDrop={e => { e.preventDefault(); setDragging(false); start(e.dataTransfer?.files) }}
              className={`mt-3 cursor-pointer rounded-2xl border-[2.5px] border-dashed px-4 py-3.5 text-center transition-colors focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-500 ${
                dragging
                  ? 'border-amber-600 bg-amber-50 dark:bg-amber-950/50'
                  : 'border-amber-500 bg-white hover:bg-amber-50/60 dark:border-amber-400 dark:bg-slate-900 dark:hover:bg-slate-800'
              }`}
            >
              <p className="text-base font-extrabold text-gray-900 dark:text-white"><span aria-hidden="true">📄 </span>Drop your document here, or tap to choose</p>
              <span className="mt-2 inline-block rounded-xl bg-amber-500 px-5 py-2 text-base font-bold text-white shadow hover:bg-amber-600">
                📤 Choose document
              </span>
              <p className="mt-2 text-xs text-gray-500 dark:text-gray-400">
                PDF, DOC, DOCX, RTF or TXT · up to {config.maxFiles || 10} files · 20 MB each
                {service.maxWords ? ` · up to ${service.maxWords.toLocaleString('en-US')} words each` : ''}
              </p>
              <input
                ref={inputRef}
                type="file"
                multiple
                accept=".pdf,.doc,.docx,.rtf,.txt"
                className="hidden"
                onChange={e => { start(e.target.files); e.target.value = '' }}
              />
            </div>
          </>
        )}
        {hasOrders && (
          <button
            type="button"
            className="mt-3 w-full rounded-xl border-2 border-amber-600 bg-white px-4 py-3 text-center text-sm font-extrabold text-amber-900 shadow transition-colors hover:bg-amber-50 dark:border-amber-400 dark:bg-slate-900 dark:text-amber-200 dark:hover:bg-slate-800"
            onClick={onOpenOrders}
          >
            📁 View my orders and results
          </button>
        )}
      </div>
    </div>
  )
}
