export function orderPage(items, requested, size) {
  const pages = Math.max(1, Math.ceil(items.length / size))
  const page = Math.max(1, Math.min(pages, Number.isSafeInteger(requested) ? requested : 1))
  return { page, pages, total: items.length, size, items: items.slice((page - 1) * size, page * size) }
}

export function canDeleteOrder(status) {
  return Boolean(status && !status.deleted && !status.missing && ['DELIVERED', 'CANCELLED', 'PAYMENT_FAILED'].includes(status.stage))
}

export function selectedOnPage(items, picked, eligible, key = o => o.orderId) {
  return items.filter(o => eligible(o) && picked.has(key(o)))
}
