import { useEffect, useState } from 'react'
import { Laptop, Smartphone } from 'lucide-react'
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

const formatTime = (value: string) => new Date(value).toLocaleString()

export function AccountActivity({ onSignOutAll }: { onSignOutAll: () => void }) {
  const [data, setData] = useState<Activity | null>()
  const [network, setNetwork] = useState('')
  const [confirm, setConfirm] = useState(false)

  useEffect(() => {
    const controller = new AbortController()
    void supabase.rpc('radio_account_activity').abortSignal(controller.signal).then(({ data, error }) => {
      if (!controller.signal.aborted) setData(error ? null : data as Activity)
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

  return <>
    <section className="account-card">
      <h3>Signed-in devices</h3>
      <p>Browser and device names are based on sign-in details. IP addresses show the network used for the session.{network && ' Your current network location is approximate.'}</p>
      {data === undefined && <p role="status">Loading devices…</p>}
      {data === null && <p role="alert">Couldn’t load devices. Reopen Activity to try again.</p>}
      {data && !data.devices.length && <p>No signed-in devices found.</p>}
      {data && <ul className="account-activity account-device-list">
        {data.devices.map((device, index) => {
          const Icon = /iPhone|iPad|Android|Mobile/i.test(device.user_agent || '') ? Smartphone : Laptop
          return <li key={index}>
            <Icon size={20} aria-hidden="true"/>
            <div>
              <strong>{deviceName(device.user_agent)}</strong>
              {device.current_device && <span className="account-linked">This device</span>}
              <p>{device.ip_address ? `Session IP ${device.ip_address}` : 'Session IP unavailable'}</p>
              {device.current_device && network && <p>Current network country: {network}</p>}
              <p>Signed in <time dateTime={device.signed_in_at}>{formatTime(device.signed_in_at)}</time></p>
              <p>Last session activity <time dateTime={device.last_active_at}>{formatTime(device.last_active_at)}</time></p>
            </div>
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
    <section className="account-card">
      <h3>Recent account activity</h3>
      <p>Sign-ins, sign-outs, and security changes from the last 30 days.</p>
      {data === undefined && <p role="status">Loading activity…</p>}
      {data === null && <p role="alert">Couldn’t load account activity.</p>}
      {data && !data.activity.length && <p>No recent activity to show.</p>}
      {data && <ul className="account-activity">
        {data.activity.map(event => <li key={event.key}>
          <div><strong>{event.event}</strong>{event.ip_address && <p>IP {event.ip_address}</p>}</div>
          <time dateTime={event.created_at}>{formatTime(event.created_at)}</time>
        </li>)}
      </ul>}
    </section>
  </>
}
