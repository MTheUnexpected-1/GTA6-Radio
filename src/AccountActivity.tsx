import { useEffect, useState } from 'react'
import { Laptop, LogIn, LogOut, Shield, Smartphone } from 'lucide-react'
import { productionOrigin, supabase } from './auth'

type Device = {
  current_device: boolean
  signed_in_at: string
  last_active_at: string
  user_agent: string | null
  ip_address: string | null
}
type Activity = {
  devices: Device[]
  activity: { key: string; event: string; created_at: string; ip_address: string | null }[]
}

function deviceName(agent: string | null) {
  const ua = agent || ''
  const system = /iPad/i.test(ua) ? 'iPad' : /iPhone|iPod/i.test(ua) ? 'iPhone' :
    /Android/i.test(ua) ? 'Android' : /Windows/i.test(ua) ? 'Windows' :
    /Macintosh/i.test(ua) ? 'macOS' : /CrOS/i.test(ua) ? 'ChromeOS' :
    /Linux/i.test(ua) ? 'Linux' : ''
  const browser = /Edg(?:e|A|iOS)?\//i.test(ua) ? 'Edge' : /OPR\//i.test(ua) ? 'Opera' :
    /Firefox\/|FxiOS\//i.test(ua) ? 'Firefox' : /Chrome\/|CriOS\//i.test(ua) ? 'Chromium' :
    /Safari\//i.test(ua) ? 'Safari' : ''
  return [browser, system].filter(Boolean).join(' · ') || 'Unknown device'
}

function timestamp(value: string | null | undefined) {
  return typeof value === 'string' && Number.isFinite(Date.parse(value)) ? value : undefined
}

function ActivityTime({ value }: { value: string }) {
  const date = timestamp(value)
  return date
    ? <time dateTime={date}>{new Date(date).toLocaleString(undefined, { dateStyle: 'medium', timeStyle: 'short' })}</time>
    : <span className="account-muted">Time unavailable</span>
}

function parseActivity(value: unknown): Activity | null {
  if (!value || typeof value !== 'object') return null
  const record = value as Partial<Activity>
  if (!Array.isArray(record.devices) || !Array.isArray(record.activity)) return null
  return {
    devices: record.devices.filter(device => device && typeof device.current_device === 'boolean'),
    activity: record.activity.filter(event => event && typeof event.key === 'string' && typeof event.event === 'string'),
  }
}

export function AccountActivity({ onSignOutAll }: { onSignOutAll: () => void }) {
  const [data, setData] = useState<Activity | null>()
  const [network, setNetwork] = useState('')
  const [confirm, setConfirm] = useState(false)

  useEffect(() => {
    const controller = new AbortController()
    void supabase.rpc('radio_account_activity').abortSignal(controller.signal).then(({ data, error }) => {
      if (!controller.signal.aborted) setData(error ? null : parseActivity(data))
    })
    if (location.origin === productionOrigin) {
      void fetch('/cdn-cgi/trace', { signal: controller.signal, cache: 'no-store' })
        .then(response => response.ok ? response.text() : '')
        .then(trace => {
          const country = trace.match(/^loc=([A-Z]{2})$/m)?.[1]
          if (country && country !== 'XX' && !controller.signal.aborted) {
            setNetwork(new Intl.DisplayNames([navigator.language], { type: 'region' }).of(country) || country)
          }
        })
        .catch(() => { /* The session IP is available independently. */ })
    }
    return () => controller.abort()
  }, [])

  return <div className="account-activity-layout">
    <section className="account-card account-devices">
      <header className="account-card-heading">
        <span aria-hidden="true"><Laptop size={20}/></span>
        <div><h3>Signed-in devices</h3><p>Sessions currently signed in to your account.</p></div>
      </header>
      {data === undefined && <p role="status">Loading devices…</p>}
      {data === null && <p role="alert">Couldn’t load devices. Reopen Activity to try again.</p>}
      {data && !data.devices.length && <p>No signed-in devices found.</p>}
      {data && <ul className="account-activity account-device-list">
        {data.devices.map((device, index) => {
          const Icon = /iPhone|iPad|Android|Mobile/i.test(device.user_agent || '') ? Smartphone : Laptop
          return <li key={index}>
            <div className="account-device-title">
              <Icon size={19} aria-hidden="true"/>
              <strong>{deviceName(device.user_agent)}</strong>
              {device.current_device && <span className="account-linked">This device</span>}
            </div>
            <dl className="account-device-details">
              <div><dt>Session IP</dt><dd>{device.ip_address || 'Unavailable'}</dd></div>
              {device.current_device && network && <div><dt>Current network country</dt><dd>{network} <small>(approx.)</small></dd></div>}
              <div><dt>Signed in</dt><dd><ActivityTime value={device.signed_in_at}/></dd></div>
              <div><dt>Last active</dt><dd><ActivityTime value={device.last_active_at}/></dd></div>
            </dl>
          </li>
        })}
      </ul>}
      {confirm ? <>
        <p role="status">This signs you out here too. Other devices will need to sign in again when their current access expires.</p>
        <div className="account-actions">
          <button className="account-primary" onClick={() => { setConfirm(false); onSignOutAll() }}>Confirm sign out of all devices</button>
          <button onClick={() => setConfirm(false)}>Cancel</button>
        </div>
      </> : <button onClick={() => setConfirm(true)}>Sign out of all devices</button>}
    </section>
    <section className="account-card account-timeline">
      <header className="account-card-heading">
        <span aria-hidden="true"><Shield size={20}/></span>
        <div><h3>Recent account activity</h3><p>Sign-ins, sign-outs, and security changes from the last 30 days.</p></div>
      </header>
      {data === undefined && <p role="status">Loading activity…</p>}
      {data === null && <p role="alert">Couldn’t load account activity.</p>}
      {data && !data.activity.length && <p>No recent activity to show.</p>}
      {data && <ul className="account-activity">
        {data.activity.map(event => {
          const Icon = event.event === 'Sign-in recorded' ? LogIn : event.event === 'Sign-out recorded' ? LogOut : Shield
          return <li key={event.key}>
            <span className="account-event-icon"><Icon size={16} aria-hidden="true"/></span>
            <div><strong>{event.event}</strong>{event.ip_address && <p>IP {event.ip_address}</p>}</div>
            <ActivityTime value={event.created_at}/>
          </li>
        })}
      </ul>}
    </section>
  </div>
}
