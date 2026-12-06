import React, { useEffect, useState } from 'react'

// "📲 App": always offered on the website (except inside the installed app).
// - Chrome/Edge/Samsung Internet that can install: their install prompt.
// - Otherwise (e.g. opened inside Telegram or WhatsApp, or the browser hasn't
//   offered it yet): simple steps for this phone.
const DEFAULT_KEY = 'jk-app-installed'
const isStandalone = () =>
  window.matchMedia?.('(display-mode: standalone)').matches || window.navigator.standalone === true
const ua = () => navigator.userAgent || ''
const isIos = () => /iPhone|iPad|iPod/.test(ua())
// Browsers built into chat/social apps cannot install web apps.
const inAppBrowser = () => /Telegram|WhatsApp|FBAN|FBAV|Instagram|Line\/|MicroMessenger|; wv\)/i.test(ua())

// JK_INSTALL_HELP_V1: the browser's install offer can arrive before React has drawn the
// button, so it is caught as soon as this file loads and kept for the button.
let earlyPrompt = null
if (typeof window !== 'undefined') {
  window.addEventListener('beforeinstallprompt', e => {
    e.preventDefault()
    earlyPrompt = e
    window.dispatchEvent(new Event('jk-install-ready'))
  })
}
const isEdge = () => /EdgA\/|EdgiOS\//.test(ua())
const isSamsung = () => /SamsungBrowser\//.test(ua())
const isFirefox = () => /Firefox\/|FxiOS\//.test(ua())
const isOpera = () => /OPR\/|OPX\//.test(ua())

// JK_RESELLER_APP_V1: the reseller page is a separate app, remembered under its own key.
export default function InstallAppButton({ className = '', label = '📲 Install app', appName = 'JK Tools Hub', installedKey = DEFAULT_KEY,
  note = 'The app opens straight to your orders and can notify you when your reports are ready.',
  before = null, wrapperClassName = '' }) {
  const remembered = () => { try { return localStorage.getItem(installedKey) === '1' } catch { return false } }
  const remember = () => { try { localStorage.setItem(installedKey, '1') } catch { /* ignore */ } }
  const [prompt, setPrompt] = useState(() => earlyPrompt)
  const [hidden, setHidden] = useState(() => {
    if (isStandalone()) { remember(); return true } // opened as the app: this phone has it
    return remembered()
  })
  const [help, setHelp] = useState(false)

  useEffect(() => {
    const onPrompt = () => {
      if (!earlyPrompt) return
      setPrompt(earlyPrompt)
      // The browser offers install, so the app isn't installed here (any more).
      try { localStorage.removeItem(installedKey) } catch { /* ignore */ }
      setHidden(isStandalone())
    }
    const onInstalled = () => { remember(); setHidden(true); setPrompt(null) }
    if (earlyPrompt) onPrompt()
    window.addEventListener('jk-install-ready', onPrompt)
    window.addEventListener('appinstalled', onInstalled)
    return () => {
      window.removeEventListener('jk-install-ready', onPrompt)
      window.removeEventListener('appinstalled', onInstalled)
    }
  }, [])

  if (hidden && !help) return null

  const onClick = async () => {
    if (prompt) {
      prompt.prompt()
      const choice = await prompt.userChoice.catch(() => null)
      if (choice?.outcome === 'accepted') { remember(); setHidden(true); setHelp('installed') }
      earlyPrompt = null
      setPrompt(null)
    } else {
      setHelp(true)
    }
  }

  // Steps for the browser this page is open in (each keeps "install" in a different menu).
  const steps = help === 'installed'
    ? [
        <>Wait a few seconds while your phone adds <strong>{appName}</strong>.</>,
        <>Swipe up to open your <strong>app list</strong> and search for <strong>{appName}</strong>. Some phones (e.g. Samsung) don't put new apps on the home screen.</>,
        <>Long-press it and choose <strong>Add to Home</strong> to put it on your home screen.</>,
      ]
    : inAppBrowser()
    ? [
        <>This page is open inside another app (e.g. WhatsApp), which can't install apps.</>,
        <>Tap <strong>⋮</strong> or <strong>⋯</strong> at the top and choose <strong>Open in Chrome</strong> (or “Open in browser”).</>,
        <>Then tap <strong>📲 App</strong> again.</>,
      ]
    : isIos()
    ? [
        inAppBrowser() ? <>Tap <strong>⋯</strong> or <strong>Share</strong> and choose <strong>Open in Safari</strong>.</> : <>Make sure this page is open in <strong>Safari</strong>.</>,
        <>Tap the <strong>Share</strong> button (square with an arrow).</>,
        <>Choose <strong>Add to Home Screen</strong>, then <strong>Add</strong>.</>,
      ]
    : isEdge()
    ? [
        <>Tap <strong>☰</strong> at the bottom right of Edge.</>,
        <>Tap <strong>Add to phone</strong> (you may need to swipe the menu left to find it), then <strong>Install</strong>.</>,
        <>Find <strong>{appName}</strong> in your app list (swipe up) if it doesn't appear on the home screen.</>,
      ]
    : isSamsung()
    ? [
        <>Tap <strong>☰</strong> at the bottom right of Samsung Internet.</>,
        <>Tap <strong>Add page to</strong> → <strong>Home screen</strong> (or <strong>Install</strong> if offered).</>,
        <>Find <strong>{appName}</strong> on your home screen or app list.</>,
      ]
    : isFirefox() || isOpera()
    ? [
        <>Tap the browser menu (<strong>⋮</strong>).</>,
        <>Tap <strong>Install</strong> or <strong>Add to Home screen</strong>.</>,
        <>For the best result, open this page in <strong>Chrome</strong> and tap <strong>📲 App</strong> there.</>,
      ]
    : [
        <>Tap <strong>⋮</strong> at the top right of Chrome.</>,
        <>Tap <strong>Install app</strong> (or <strong>Add to Home screen</strong> → <strong>Install</strong>).</>,
        <>Wait a few seconds, then find <strong>{appName}</strong> in your app list (swipe up). Some phones don't add it to the home screen — long-press it there and choose <strong>Add to Home</strong>.</>,
      ]

  return (
    <>
      {/* JK_SIGNIN_NUDGE_V1: `before` (e.g. a short line about the app) shows only while the button does. */}
      {!hidden && (before || wrapperClassName
        ? <div className={wrapperClassName}>{before}<button type="button" onClick={onClick} className={className}>{label}</button></div>
        : <button type="button" onClick={onClick} className={className}>{label}</button>)}
      {help && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Get the app"
          className="fixed inset-0 z-[100] flex items-end sm:items-center justify-center bg-black/50 p-4"
          onClick={() => setHelp(false)}
        >
          <div
            className="w-full max-w-sm rounded-2xl bg-white dark:bg-slate-900 p-5 text-gray-900 dark:text-gray-100 shadow-xl"
            onClick={e => e.stopPropagation()}
          >
            <h2 className="text-lg font-bold">{help === 'installed' ? `✅ Installing ${appName}` : `📲 Get the ${appName} app`}</h2>
            <ol className="mt-3 list-decimal space-y-2 pl-5 text-sm">
              {steps.map((s, i) => <li key={i}>{s}</li>)}
            </ol>
            <p className="mt-3 text-xs text-gray-500 dark:text-gray-400">{note}</p>
            <button
              type="button"
              onClick={() => setHelp(false)}
              className="mt-4 w-full rounded-xl bg-blue-700 px-4 py-2 font-bold text-white hover:bg-blue-800"
            >
              Got it
            </button>
          </div>
        </div>
      )}
    </>
  )
}
