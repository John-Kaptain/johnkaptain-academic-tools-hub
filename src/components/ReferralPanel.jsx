import React, { useEffect, useState } from 'react'
import { account } from '../account.js'

// JK_REFERRALS_V1: the signed-in customer's own referral code and link.
// JK_RESELLER_REFERRALS_V1: on the reseller page (kind="reseller") the link opens the
// reseller page and the wording is about inviting resellers for Turnitin reports only.
const ordinal = n => (n === 1 ? 'first' : n === 2 ? 'first two' : n === 3 ? 'first three' : `first ${n}`)

export default function ReferralPanel({ kind = 'customer' }) {
  const [info, setInfo] = useState(null)
  const [copied, setCopied] = useState(false)
  const reseller = kind === 'reseller'

  useEffect(() => {
    let live = true
    account.referral(kind).then(r => live && setInfo(r)).catch(() => live && setInfo(false))
    return () => { live = false }
  }, [kind])

  if (!info || !info.percent) return null
  const first = ordinal(info.purchases)
  const text = reseller
    ? {
        title: `🤝 Invite a reseller, earn ${info.percent}%`,
        body: `Know someone who sells Turnitin reports? Share your reseller link. When they join as a reseller through it and JK approves them, you get ${info.percent}% of their ${first} report order${info.purchases === 1 ? '' : 's'}, added to your reseller balance.`,
        share: `I get Turnitin AI and similarity reports at reseller prices from JK Academic Tools Hub. Join as a reseller with my link: ${info.link}`,
        count: 'Resellers joined',
      }
    : {
        title: `🎁 Refer a friend, earn ${info.percent}%`,
        body: `Share your link. When a friend signs in for the first time through it, you get ${info.percent}% of their ${first} paid order${info.purchases === 1 ? '' : 's'} (reports or any other service), added to your wallet balance.`,
        share: `I check my papers for Turnitin AI and similarity on JK Academic Tools Hub. Sign up with my link: ${info.link}`,
        count: 'Friends joined',
      }
  const copy = async () => {
    try { await navigator.clipboard.writeText(info.link); setCopied(true); setTimeout(() => setCopied(false), 2000) } catch { /* clipboard blocked */ }
  }

  return (
    <section className="rounded-xl border border-emerald-300 dark:border-emerald-700 bg-emerald-50 dark:bg-emerald-900/25 p-3 text-sm">
      <h4 className="font-bold text-emerald-900 dark:text-emerald-200">{text.title}</h4>
      <p className="mt-1 text-gray-700 dark:text-gray-300">{text.body}</p>
      <div className="mt-2 flex flex-wrap items-center gap-2">
        <span className="rounded-lg bg-white dark:bg-slate-900 px-3 py-1.5 font-mono text-base font-bold tracking-widest">{info.code}</span>
        <button type="button" className="btn btn-outline !px-3 !py-1.5" onClick={copy}>
          {copied ? '✓ Link copied' : 'Copy link'}
        </button>
        <a className="btn !px-3 !py-1.5 bg-green-600 text-white hover:bg-green-700" target="_blank" rel="noreferrer"
          href={`https://wa.me/?text=${encodeURIComponent(text.share)}`}>
          Share on WhatsApp
        </a>
      </div>
      <p className="mt-2 break-all text-xs text-gray-500">{info.link}</p>
      <p className="mt-1 text-gray-700 dark:text-gray-300">
        {text.count}: <strong>{info.friends}</strong> · Earned: <strong>Ksh {info.earned}</strong>
      </p>
    </section>
  )
}
