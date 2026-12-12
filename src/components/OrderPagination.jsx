import React from 'react'

export default function OrderPagination({ pagination, onPage, disabled = false }) {
  const { page, pages, total, size } = pagination
  if (pages <= 1) return null
  const numbers = [...new Set([1, page - 2, page - 1, page, page + 1, page + 2, pages])].filter(n => n >= 1 && n <= pages).sort((a, b) => a - b)
  const button = (n, label, off = false) => (
    <button type="button" className={`btn ${n === page && typeof label === 'number' ? 'btn-primary' : 'btn-outline'} text-sm`}
      disabled={disabled || off} aria-current={typeof label === 'number' && n === page ? 'page' : undefined}
      onClick={() => onPage(n)}>{label}</button>
  )
  return <nav aria-label="Order pages" className="mt-3 flex flex-wrap items-center gap-2">
    {button(page - 1, 'Previous', page === 1)}
    {numbers.map((n, i) => <React.Fragment key={n}>{i > 0 && n - numbers[i - 1] > 1 && <span>…</span>}{button(n, n)}</React.Fragment>)}
    {button(page + 1, 'Next', page === pages)}
    <span className="text-xs text-gray-500">{(page - 1) * size + 1}–{Math.min(page * size, total)} of {total}</span>
  </nav>
}
