import { useEffect, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { UserRound } from 'lucide-react'
import type { Factor, PasskeyListItem } from '@supabase/supabase-js'
import { productionOrigin, result, supabase, type AccountSession } from './auth'

const auth = supabase.auth

export function AccountControl({ onSession, onSync, shareListening, setShareListening }: {
  shareListening: boolean
  setShareListening: (share: boolean) => void
  onSession: (session: AccountSession | null) => void
  onSync: (session: AccountSession, action: 'save' | 'restore') => Promise<string>
}) {
  const [session, setSession] = useState<AccountSession | null>(null)
  const [open, setOpen] = useState(false)
  const dialog = useRef<HTMLDialogElement>(null)
  const [busy, setBusy] = useState(false)
  const [checked, setChecked] = useState(false)
  const [assuranceFailed, setAssuranceFailed] = useState(false)
  const [verified, setVerified] = useState(false)
  const [recovery, setRecovery] = useState(false)
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [name, setName] = useState('')
  const [code, setCode] = useState('')
  const [factorId, setFactorId] = useState('')
  const [factors, setFactors] = useState<Factor[]>([])
  const [passkeys, setPasskeys] = useState<PasskeyListItem[]>([])
  const [setup, setSetup] = useState<{ id: string; qr: string; secret: string }>()
  const [notifications, setNotifications] = useState<{ id: number; event: string; created_at: string }[]>([])
  const [notificationError, setNotificationError] = useState(false)
  const [message, setMessage] = useState('')
  const [error, setError] = useState('')
  const passkeyAvailable = window.isSecureContext && !!window.PublicKeyCredential && location.origin === productionOrigin

  useEffect(() => {
    const { data: { subscription } } = auth.onAuthStateChange((event, next) => {
      setSession(next)
      if (event === 'PASSWORD_RECOVERY') {
        setRecovery(true)
        setOpen(true)
      }
    })
    return () => subscription.unsubscribe()
  }, [])

  const accountId = session?.user.id
  useEffect(() => {
    setName(session?.user.user_metadata.full_name ?? session?.user.user_metadata.name ?? '')
    setCode('')
    setSetup(undefined)
    setPasskeys([])
    setNotifications([])
    setFactorId('')
  }, [accountId])

  useEffect(() => {
    let current = true
    setChecked(false)
    setAssuranceFailed(false)
    setVerified(false)
    onSession(null)
    if (!session) {
      setChecked(true)
      return
    }
    void (async () => {
      try {
        const assurance = result(await auth.mfa.getAuthenticatorAssuranceLevel(session.access_token))
        if (!current) return
        const allowed = assurance.nextLevel !== 'aal2' || assurance.currentLevel === 'aal2'
        setVerified(allowed)
        if (!allowed) setOpen(true)
        if (allowed && !recovery) onSession(session)
      } catch (err) {
        if (current) {
          setAssuranceFailed(true)
          setError(err instanceof Error ? err.message : 'Could not verify your session.')
          setOpen(true)
        }
      } finally {
        if (current) setChecked(true)
      }
    })()
    return () => { current = false }
  }, [session?.access_token, recovery, onSession])

  useEffect(() => {
    if (!open || !accountId || !checked) return
    let current = true
    void auth.mfa.listFactors().then(({ data, error }) => {
      if (!current) return
      if (error) setError(error.message)
      else setFactors(data.totp)
    })
    if (verified && passkeyAvailable && !recovery) void auth.passkey.list().then(({ data, error }) => {
      if (!current) return
      if (error) setError(error.message)
      else setPasskeys(data)
    })
    return () => { current = false }
  }, [open, accountId, checked, verified, passkeyAvailable, recovery])

  useEffect(() => {
    if (!open || !accountId || !checked || !verified || recovery || busy) return
    let current = true
    void supabase.from('radio_security_notifications').select('id,event,created_at')
      .eq('user_id', accountId).order('created_at', { ascending: false }).limit(15)
      .then(({ data, error }) => {
        if (!current) return
        setNotificationError(!!error)
        if (data) setNotifications(data)
      })
    return () => { current = false }
  }, [open, accountId, checked, verified, recovery, busy])

  useEffect(() => {
    if (open) dialog.current?.showModal()
  }, [open])

  async function run(action: () => Promise<void>) {
    setError('')
    setMessage('')
    setBusy(true)
    try {
      await action()
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Request failed.')
    } finally {
      setBusy(false)
    }
  }

  const redirectTo = location.origin + '/'
  const selectedFactor = factorId || factors[0]?.id
  const accountName = session?.user.user_metadata.full_name || session?.user.user_metadata.name || session?.user.email
  const verify = (id: string) => run(async () => {
    result(await auth.mfa.challengeAndVerify({ factorId: id, code }))
    setSetup(undefined)
    setCode('')
    setMessage('Two-factor verification complete.')
  })

  return <>
    <button className="icon top-tool" title={accountName || 'Sign in'} aria-label={session ? 'Account' : 'Sign in'} onClick={() => setOpen(true)}><UserRound size={18}/></button>
    {open && createPortal(<dialog ref={dialog} className="account-dialog" aria-labelledby="account-title"
      onCancel={event => { event.preventDefault(); setOpen(false) }}
      onClick={event => { if (event.target === event.currentTarget) {
        const bounds = event.currentTarget.getBoundingClientRect()
        if (event.clientX < bounds.left || event.clientX > bounds.right || event.clientY < bounds.top || event.clientY > bounds.bottom) setOpen(false)
      } }}>
        <button className="account-close" aria-label="Close account" onClick={() => setOpen(false)} autoFocus>×</button>
        <h2 id="account-title">{session ? 'Your account' : 'Welcome to GTA VI Radio'}</h2>
        <fieldset disabled={busy || !checked}>
          {session && !checked && <p role="status">Checking session…</p>}
          {session && checked && !verified && !assuranceFailed && <>
            <p>Enter a code from your authenticator to finish signing in.</p>
            {factors.length > 1 && <label>Authenticator<select value={selectedFactor} onChange={event => setFactorId(event.target.value)}>
              {factors.map(factor => <option key={factor.id} value={factor.id}>{factor.friendly_name || 'Authenticator'}</option>)}
            </select></label>}
            <label>Verification code<input autoComplete="one-time-code" inputMode="numeric" maxLength={6} value={code} onChange={event => setCode(event.target.value)}/></label>
            <button disabled={!selectedFactor || !/^\d{6}$/.test(code)} onClick={() => selectedFactor && void verify(selectedFactor)}>Verify code</button>
          </>}
          {session && checked && verified && <>
            <p>{session.user.email}</p>
            {!recovery && <>
              <label>Display name<input value={name} onChange={event => setName(event.target.value)}/></label>
              <button onClick={() => void run(async () => {
                result(await auth.updateUser({ data: { full_name: name.trim() } }))
                setMessage('Profile updated.')
              })}>Save profile</button>
            </>}
            <label>{recovery ? 'Choose a new password' : 'New password'}<input type="password" autoComplete="new-password" value={password} onChange={event => setPassword(event.target.value)}/></label>
            <button disabled={password.length < 8} onClick={() => void run(async () => {
              result(await auth.updateUser({ password }))
              setPassword('')
              setRecovery(false)
              setMessage('Password updated.')
            })}>Update password</button>
            {!recovery && <>
              <h3>Cloud synchronization</h3>
              <p>Transfer your favourites and playlists between devices using your account.</p>
              <button onClick={() => void run(async () => setMessage(await onSync(session, 'save')))}>Upload to cloud</button>
              <button onClick={() => void run(async () => setMessage(await onSync(session, 'restore')))}>Download and merge from cloud</button>
              <h3>Worldwide statistics</h3>
              <label className="account-opt-in"><input type="checkbox" checked={shareListening} onChange={event => setShareListening(event.target.checked)}/> Include my catalogue listening from this device</label>
              <h3>Security notifications</h3>
              {notificationError ? <p>Security notifications are temporarily unavailable.</p>
                : notifications.length ? <ul>{notifications.map(notification => <li key={notification.id}>
                  {notification.event} · <time dateTime={notification.created_at}>{new Date(notification.created_at).toLocaleString()}</time>
                </li>)}</ul> : <p>No recent account security changes.</p>}
              <h3>Passkeys</h3>
              {passkeyAvailable ? <>
                <button onClick={() => void run(async () => {
                  result(await auth.registerPasskey())
                  setPasskeys(result(await auth.passkey.list()))
                  setMessage('Passkey added.')
                })}>Add passkey</button>
                {passkeys.map(key => <div className="account-row" key={key.id}>
                  <span>{key.friendly_name || 'Passkey'} · {new Date(key.created_at).toLocaleDateString()}</span>
                  <button aria-label={`Remove ${key.friendly_name || 'passkey'}`} onClick={() => void run(async () => {
                    result(await auth.passkey.delete({ passkeyId: key.id }))
                    setPasskeys(previous => previous.filter(item => item.id !== key.id))
                    setMessage('Passkey removed.')
                  })}>Remove</button>
                </div>)}
              </> : <p>Passkeys are available on the live site in a supported browser.</p>}
              <h3>Two-factor authentication</h3>
              {factors.map(factor => <div className="account-row" key={factor.id}>
                <span>{factor.friendly_name || 'Authenticator'}</span>
                <button aria-label={`Remove ${factor.friendly_name || 'authenticator'}`} onClick={() => void run(async () => {
                  result(await auth.mfa.unenroll({ factorId: factor.id }))
                  setFactors(previous => previous.filter(item => item.id !== factor.id))
                  setMessage('Authenticator removed.')
                })}>Remove</button>
              </div>)}
              {setup ? <>
                <p>Scan this QR code with an authenticator app, or enter the setup key manually.</p>
                <img alt="Authenticator setup QR code" src={setup.qr} width={180} height={180}/>
                <code className="account-secret">{setup.secret}</code>
                <label>Verification code<input autoComplete="one-time-code" inputMode="numeric" maxLength={6} value={code} onChange={event => setCode(event.target.value)}/></label>
                <button disabled={!/^\d{6}$/.test(code)} onClick={() => void verify(setup.id)}>Confirm authenticator</button>
                <button onClick={() => void run(async () => {
                  result(await auth.mfa.unenroll({ factorId: setup.id }))
                  setSetup(undefined)
                  setCode('')
                })}>Cancel setup</button>
              </> : <button onClick={() => void run(async () => {
                const factor = result(await auth.mfa.enroll({ factorType: 'totp' }))
                setSetup({ id: factor.id, qr: factor.totp.qr_code, secret: factor.totp.secret })
              })}>Add authenticator</button>}
            </>}
          </>}
          {session ? <button onClick={() => void run(async () => {
            result(await auth.signOut({ scope: 'local' }))
            setRecovery(false)
            setPassword('')
          })}>Sign out</button> : <>
            <form onSubmit={event => {
              event.preventDefault()
              void run(async () => {
                result(await auth.signInWithPassword({ email, password }))
                setPassword('')
              })
            }}>
              <label>Email<input type="email" autoComplete="email" value={email} onChange={event => setEmail(event.target.value)} required/></label>
              <label>Password<input type="password" autoComplete="current-password" value={password} onChange={event => setPassword(event.target.value)} required/></label>
              <button disabled={!email || !password}>Sign in with email</button>
            </form>
            <button disabled={!email || password.length < 8} onClick={() => void run(async () => {
              const data = result(await auth.signUp({ email, password, options: { emailRedirectTo: redirectTo } }))
              setPassword('')
              setMessage(data.session ? 'Account created.' : 'Check your email to confirm your account.')
            })}>Create account</button>
            <button disabled={!email} onClick={() => void run(async () => {
              result(await auth.resetPasswordForEmail(email, { redirectTo }))
              setMessage('If the account exists, a reset email has been requested.')
            })}>Forgot password?</button>
            {passkeyAvailable && <button onClick={() => void run(async () => {
              result(await auth.signInWithPasskey())
              setPassword('')
            })}>Sign in with a passkey</button>}
            {(['google', 'discord', 'github'] as const).map(provider =>
              <button key={provider} onClick={() => void run(async () => {
                result(await auth.signInWithOAuth({ provider, options: { redirectTo } }))
              })}>Continue with {{ google: 'Google', discord: 'Discord', github: 'GitHub' }[provider]}</button>
            )}
            <button onClick={() => setOpen(false)}>Continue as guest</button>
          </>}
        </fieldset>
        {busy && <p role="status">Working…</p>}
        {message && <p role="status">{message}</p>}
        {error && <p role="alert">{error}</p>}
    </dialog>, document.body)}
  </>
}
