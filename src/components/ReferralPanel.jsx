import React, { useEffect, useState } from 'react'
import { account } from '../account.js'

// JK_REFERRALS_V1: the signed-in customer's (or reseller's) own referral code and link.
export default function ReferralPanel({ balanceLabel = 'wallet balance' }) {
  const [info, setInfo] = useState(null)
  const [copied, setCopied] = useState('')

  useEffect(() => {
    let live = true
    account.referral().then(r => live && setInfo(r)).catch(() => live && setInfo(false))
    return () => { live = false }
  }, [])

  if (!info || !info.percent) return null
  const message = `I check my papers for Turnitin AI and similarity on JK Academic Tools Hub. Sign up with my link: ${info.link}`
  const copy = async (text, what) => {
    try { await navigator.clipboard.writeText(text); setCopied(what); setTimeout(() => setCopied(''), 2000) } catch { /* clipboard blocked */ }
  }
  const times = info.purchases === 1 ? 'first paid report order' : info.purchases === 2 ? 'first and second paid report orders (Turnitin or GPTZero)' : `first ${info.purchases} paid report orders`

  return (
    <section className="rounded-xl border border-emerald-300 dark:border-emerald-700 bg-emerald-50 dark:bg-emerald-900/25 p-3 text-sm">
      <h4 className="font-bold text-emerald-900 dark:text-emerald-200">🎁 Refer a friend, earn {info.percent}%</h4>
      <p className="mt-1 text-gray-700 dark:text-gray-300">
        Share your link. When a friend signs in for the first time through it, you get {info.percent}% of their {times}, added to
        your {balanceLabel}.
      </p>
      <div className="mt-2 flex flex-wrap items-center gap-2">
        <span className="rounded-lg bg-white dark:bg-slate-900 px-3 py-1.5 font-mono text-base font-bold tracking-widest">{info.code}</span>
        <button type="button" className="btn btn-outline !px-3 !py-1.5" onClick={() => copy(info.link, 'link')}>
          {copied === 'link' ? '✓ Link copied' : 'Copy link'}
        </button>
        <a className="btn !px-3 !py-1.5 bg-green-600 text-white hover:bg-green-700" target="_blank" rel="noreferrer"
          href={`https://wa.me/?text=${encodeURIComponent(message)}`}>
          Share on WhatsApp
        </a>
      </div>
      <p className="mt-2 break-all text-xs text-gray-500">{info.link}</p>
      <p className="mt-1 text-gray-700 dark:text-gray-300">
        Friends joined: <strong>{info.friends}</strong> · Earned: <strong>Ksh {info.earned}</strong>
      </p>
    </section>
  )
}
