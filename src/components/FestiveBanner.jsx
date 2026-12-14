import React from 'react'
import './FestiveBanner.css'

// The API supplies plain text; React escapes it. Missing/false config renders nothing.
export default function FestiveBanner({ config, variant = 'hero' }) {
  if (config?.enabled !== true || typeof config.message !== 'string' || !config.message.trim()) return null
  return (
    <aside className={'jk-festive-banner' + (variant === 'reseller' ? ' jk-festive-reseller' : '')} aria-label="Seasonal greeting">
      <span className="jk-festive-glow" aria-hidden="true" />
      <div className="jk-festive-copy">
        <span className="jk-festive-kicker">Season’s greetings · JK Academic Tools Hub</span>
        <p className="jk-festive-message">{config.message}</p>
      </div>
    </aside>
  )
}
