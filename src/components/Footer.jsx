import React from 'react'

// JK_FOOTER_BUTTONS_V1: the WhatsApp group links are clear green buttons (phones have no hover).
const GROUPS = [
  { href: 'https://chat.whatsapp.com/II1haBXUzowJQnn3Dm5Q33', label: 'Join our WhatsApp group', note: 'No adverts' },
  { href: 'https://chat.whatsapp.com/KQeiCiTeFyc7pRHxDzqQzl?mode=wwt', label: 'Join our ChatGPT group', note: 'Subscribers only' },
]

function ChatIcon() {
  return (
    <svg aria-hidden="true" viewBox="0 0 24 24" className="h-5 w-5 lg:h-4 lg:w-4 shrink-0" fill="currentColor">
      <path d="M12 2a10 10 0 0 0-8.6 15.1L2 22l5-1.3A10 10 0 1 0 12 2Zm0 18.2a8.2 8.2 0 0 1-4.2-1.2l-.3-.2-3 .8.8-2.9-.2-.3A8.2 8.2 0 1 1 12 20.2Zm4.5-6.1c-.2-.1-1.5-.7-1.7-.8-.2-.1-.4-.1-.6.1l-.8 1c-.1.2-.3.2-.5.1a6.7 6.7 0 0 1-3.3-2.9c-.3-.4.3-.4.7-1.3.1-.2 0-.3 0-.4l-.8-1.8c-.2-.5-.4-.4-.6-.4h-.5a1 1 0 0 0-.7.3 3 3 0 0 0-.9 2.2 5.2 5.2 0 0 0 1.1 2.7 11.8 11.8 0 0 0 4.5 4c1.7.7 2.3.8 3.2.6.5-.1 1.5-.6 1.7-1.2.2-.6.2-1.1.1-1.2l-.4-.2Z" />
    </svg>
  )
}

export default function Footer() {
  return (
    <footer className="bg-gradient-to-r from-slate-900 via-slate-800 to-slate-900 text-slate-100 mt-12 lg:mt-0">
      <div className="container-narrow pt-10 pb-32 text-center space-y-4 lg:py-2 lg:space-y-0 lg:flex lg:flex-wrap lg:items-center lg:justify-center lg:gap-x-6 lg:gap-y-1 lg:text-sm">
        <div className="flex flex-col items-center gap-3 lg:flex-row lg:gap-3">
          {GROUPS.map(g => (
            <a
              key={g.href}
              href={g.href}
              target="_blank"
              rel="noreferrer"
              className="inline-flex w-full max-w-xs lg:w-auto lg:max-w-none items-center justify-center gap-2 rounded-full bg-green-600 px-5 py-3 lg:px-4 lg:py-1.5 font-semibold text-white shadow-md ring-1 ring-white/20 transition hover:bg-green-500 active:scale-[0.98] focus:outline-none focus-visible:ring-2 focus-visible:ring-white"
            >
              <ChatIcon />
              <span className="flex flex-col leading-tight lg:flex-row lg:items-baseline lg:gap-1.5">
                <span>{g.label}</span>
                <span className="text-xs font-normal text-green-100">
                  <span className="hidden lg:inline">· </span>
                  {g.note}
                </span>
              </span>
            </a>
          ))}
        </div>

        {/* Phone number dials directly */}
        <div className="text-white">
          Contact:{' '}
          <a className="underline hover:no-underline" href="tel:+254701730921" aria-label="Call 0701730921">
            0701730921
          </a>
        </div>

        <div className="text-sm text-slate-200/90 lg:text-xs">
          © {new Date().getFullYear()} JK Academic Tools Hub. All rights reserved.
        </div>
      </div>
    </footer>
  )
}
