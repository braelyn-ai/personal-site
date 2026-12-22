/**
 * Event tracking utility
 * Sends analytics events to the API, which adds location, device and referring site.
 * No cookies: a random visitor id lives in localStorage and a session id in sessionStorage
 * (the same keys the blog uses).
 */

import { analyticsAllowed } from './privacy'

const API_BASE = import.meta.env.VITE_API_URL || 'http://localhost:8000'

interface TrackEventOptions {
  eventType: string
  eventData?: string
}

function storedId(scope: 'localStorage' | 'sessionStorage', key: string): string | null {
  try {
    const store = window[scope]
    let v = store.getItem(key)
    if (!v) {
      v = crypto.randomUUID ? crypto.randomUUID() : String(Math.random()).slice(2)
      store.setItem(key, v)
    }
    return v
  } catch {
    return null
  }
}

const visitorId = analyticsAllowed() ? storedId('localStorage', 'bb_vid') : null
const sessionId = analyticsAllowed() ? storedId('sessionStorage', 'bb_sid') : null
const params = new URLSearchParams(location.search)

function context() {
  return {
    path: location.pathname,
    title: document.title,
    referrer: document.referrer || null,
    utm_source: params.get('utm_source') || params.get('ref'),
    utm_medium: params.get('utm_medium'),
    utm_campaign: params.get('utm_campaign'),
    visitor_id: visitorId,
    session_id: sessionId,
    screen: `${screen.width}x${screen.height}`,
    language: navigator.language,
    timezone: Intl.DateTimeFormat().resolvedOptions().timeZone,
  }
}

// Plain text so it can go as a beacon without a CORS preflight
function send(body: object, beacon = false): void {
  if (!analyticsAllowed()) return
  const data = JSON.stringify(body)
  if (beacon && navigator.sendBeacon?.(`${API_BASE}/slurp`, new Blob([data], { type: 'text/plain' }))) return
  fetch(`${API_BASE}/slurp`, {
    method: 'POST',
    headers: { 'Content-Type': 'text/plain' },
    body: data,
    keepalive: true,
  }).catch((error) => {
    // Silently log errors - we don't want tracking to affect user experience
    console.debug('Event tracking failed:', error)
  })
}

let referrerSent = false

/**
 * Track an event by sending it to the API.
 * This is fire-and-forget - errors are logged but not thrown.
 */
export function trackEvent({ eventType, eventData }: TrackEventOptions): void {
  // Track referrer on first event call
  if (!referrerSent) {
    referrerSent = true
    if (document.referrer && !document.referrer.includes(location.hostname)) {
      trackEvent({ eventType: 'referral', eventData: document.referrer })
    }
  }
  send({ ...context(), event_type: eventType, event_data: eventData ?? null })
}

/**
 * Record the page view now, and time on page when the visitor leaves or switches away.
 */
export function trackPageview(): void {
  if (!analyticsAllowed()) return
  trackEvent({ eventType: 'pageview' })
  // Page visibility can toggle repeatedly in one visit. Send cumulative
  // time and let the traffic report keep the highest value for this page.
  const key = crypto.randomUUID ? 'view:' + crypto.randomUUID() : null
  let visibleMs = 0
  let shownAt: number | null = document.visibilityState === 'visible' ? Date.now() : null
  const leave = () => {
    if (shownAt === null) return
    visibleMs += Date.now() - shownAt
    shownAt = null
    send({ ...context(), event_type: 'page_leave', event_data: key, duration_s: Math.round(visibleMs / 1000) }, true)
  }
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'hidden') leave()
    else if (shownAt === null) shownAt = Date.now()
  })
  window.addEventListener('pagehide', leave)
  window.addEventListener('pageshow', () => {
    if (!document.hidden && shownAt === null) shownAt = Date.now()
  })
}
