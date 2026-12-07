import { useEffect, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { ArrowLeft, Check, ChevronRight, Cloud, History, KeyRound, Link2, Shield, UserRound, X } from 'lucide-react'
import type { Factor, PasskeyListItem } from '@supabase/supabase-js'
import { productionOrigin, result, supabase, verifyCurrentPassword, type AccountSession } from './auth'

import { AccountActivity } from './AccountActivity'

const auth = supabase.auth
const providers = { google: 'Google', discord: 'Discord', github: 'GitHub' } as const
type Provider = keyof typeof providers
const providerIds = Object.keys(providers) as Provider[]
const linkReturnKey = 'radio-account-link-return'
const sections = [
  { id: 'profile', label: 'Profile', icon: UserRound },
  { id: 'security', label: 'Security', icon: Shield },
  { id: 'activity', label: 'Activity', icon: History },
  { id: 'cloud', label: 'Cloud library', icon: Cloud },
] as const

export function AccountControl({ onSync, reduced }: {
  reduced: boolean
  onSync: (session: AccountSession, action: 'save' | 'restore') => Promise<string>
}) {
  const [session, setSession] = useState<AccountSession | null>(null)
  const [open, setOpen] = useState(() => !!sessionStorage.getItem(linkReturnKey))
  const [section, setSection] = useState<(typeof sections)[number]['id']>(
    () => sessionStorage.getItem(linkReturnKey) ? 'security' : 'profile',
  )
  const dialog = useRef<HTMLDialogElement>(null)
  const [busy, setBusy] = useState(false)
  const [authReady, setAuthReady] = useState(false)
  const [checked, setChecked] = useState(false)
  const [assuranceFailed, setAssuranceFailed] = useState(false)
  const [verified, setVerified] = useState(false)
  const [recovery, setRecovery] = useState(false)
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')
  const [currentPassword, setCurrentPassword] = useState('')
  const [passwordSet, setPasswordSet] = useState<boolean | null>(null)
  const [passwordStatusError, setPasswordStatusError] = useState(false)
  const [signInEmail, setSignInEmail] = useState('')
  const [signup, setSignup] = useState(false)
  const [name, setName] = useState('')
  const [code, setCode] = useState('')
  const [factorId, setFactorId] = useState('')
  const [factors, setFactors] = useState<Factor[]>([])
  const [passkeys, setPasskeys] = useState<PasskeyListItem[] | null>(null)
  const [setup, setSetup] = useState<{ id: string; qr: string; secret: string }>()
  const [signOutAfterPassword, setSignOutAfterPassword] = useState(false)
  const [message, setMessage] = useState('')
  const [error, setError] = useState('')
  const passkeyAvailable = window.isSecureContext && !!window.PublicKeyCredential && location.origin === productionOrigin

  useEffect(() => {
    const { data: { subscription } } = auth.onAuthStateChange((event, next) => {
      setSession(next)
      setAuthReady(true)
      if (event === 'PASSWORD_RECOVERY') {
        setRecovery(true)
        setOpen(true)
      }
    })
    return () => subscription.unsubscribe()
  }, [])

  useEffect(() => {
    if (!authReady || !checked) return
    const pending = sessionStorage.getItem(linkReturnKey)
    if (!pending) return
    sessionStorage.removeItem(linkReturnKey)
    const [expectedUser, provider] = pending.split(':') as [string, Provider]
    if (session?.user.id === expectedUser && session.user.identities?.some(identity => identity.provider === provider)) {
      setMessage(`${providers[provider]} linked to your account.`)
    } else {
      setError('The sign-in method could not be linked. Check whether you completed approval with the provider.')
    }
  }, [authReady, checked, session])

  const accountId = session?.user.id
  useEffect(() => {
    setName(session?.user.user_metadata.full_name ?? session?.user.user_metadata.name ?? '')
    setCode('')
    setSetup(undefined)
    setPasskeys(null)
    setSignOutAfterPassword(false)
    setFactorId('')
    setPasswordSet(null)
    setSignInEmail('')
    setConfirmPassword('')
    setCurrentPassword('')
  }, [accountId])

  useEffect(() => {
    let current = true
    setChecked(false)
    setAssuranceFailed(false)
    setVerified(false)
    if (!session) {
      setChecked(authReady)
      return
    }
    void (async () => {
      try {
        const assurance = result(await auth.mfa.getAuthenticatorAssuranceLevel(session.access_token))
        if (!current) return
        const allowed = assurance.nextLevel !== 'aal2' || assurance.currentLevel === 'aal2'
        setVerified(allowed)
        if (!allowed) setOpen(true)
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
  }, [authReady, session?.access_token])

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
    if (!open || !session || !verified || recovery || section !== 'security') return
    let current = true
    setPasswordStatusError(false)
    void supabase.rpc('radio_has_password').then(({ data, error }) => {
      if (!current) return
      if (error || typeof data !== 'boolean') {
        setPasswordSet(null)
        setPasswordStatusError(true)
      } else setPasswordSet(data)
    })
    return () => { current = false }
  }, [open, accountId, verified, recovery, section])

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
  const accountPage = !!session && checked && verified && !recovery
  const linkedProviders = new Set(session?.user.identities?.map(identity => identity.provider) ?? session?.user.app_metadata.providers)
  const openSection = (target: typeof section, heading?: string) => {
    setSection(target)
    setPassword('')
    setConfirmPassword('')
    setCurrentPassword('')
    setSignOutAfterPassword(false)
    setError('')
    setMessage('')
    dialog.current?.scrollTo({ top: 0 })
    if (heading) requestAnimationFrame(() => {
      dialog.current?.querySelector<HTMLElement>(heading)?.focus()
    })
  }
  const link = (provider: Provider) => run(async () => {
    if (!session || !verified || linkedProviders.has(provider)) return
    const { data, error } = await auth.linkIdentity({
      provider,
      options: { redirectTo, skipBrowserRedirect: true },
    })
    if (error?.code === 'manual_linking_disabled') {
      throw new Error('Account linking is disabled for this site. Enable manual linking in the Supabase Auth settings.')
    }
    if (error?.code === 'identity_already_exists') {
      throw new Error('This provider account is already linked to another account.')
    }
    if (error) throw error
    if (!data.url) throw new Error('The provider did not return an authorization URL.')
    sessionStorage.setItem(linkReturnKey, `${session.user.id}:${provider}`)
    location.assign(data.url)
  })
  const accountName = session?.user.user_metadata.full_name || session?.user.user_metadata.name || session?.user.email
  const verify = (id: string) => run(async () => {
    result(await auth.mfa.challengeAndVerify({ factorId: id, code }))
    setSetup(undefined)
    setCode('')
    setMessage('Two-factor verification complete.')
  })

  return <>
    <button className="icon top-tool" title={accountName || 'Sign in'} aria-label={session ? 'Account' : 'Sign in'} onClick={() => setOpen(true)}><UserRound size={18}/></button>
    {open && createPortal(<dialog ref={dialog} className={`account-dialog${accountPage ? ' account-page' : ''}${reduced ? ' reduce-motion' : ''}`} aria-labelledby="account-title"
      onCancel={event => { event.preventDefault(); setOpen(false) }}
      onClick={event => { if (event.target === event.currentTarget) {
        const bounds = event.currentTarget.getBoundingClientRect()
        if (event.clientX < bounds.left || event.clientX > bounds.right || event.clientY < bounds.top || event.clientY > bounds.bottom) setOpen(false)
      } }}>
        <header className="account-heading">
          {accountPage && <span className="account-avatar" aria-hidden="true">{accountName?.trim().slice(0,1).toUpperCase() || <UserRound size={24}/>}</span>}
          <div>
            <h2 id="account-title">{accountPage ? 'Your account' : session ? 'Verify your account' : 'Welcome to GTA VI Radio'}</h2>
            {accountPage && session.user.email && <p>{session.user.email}</p>}
          </div>
          <button className="account-close" aria-label={accountPage ? 'Back to radio' : 'Close account'} onClick={() => setOpen(false)} autoFocus>
            {accountPage ? <><ArrowLeft size={16}/> Back to radio</> : <X size={20}/>}
          </button>
        </header>
        {accountPage && <nav className="account-navigation" aria-label="Account sections">
          {sections.map(({ id, label, icon: Icon }) => <button key={id} aria-current={section === id ? 'page' : undefined} onClick={() => openSection(id)}><Icon size={18}/>{label}</button>)}
        </nav>}
        <fieldset key={accountPage ? section : undefined} className={accountPage ? 'account-content' : undefined} disabled={busy || !checked}>
          {busy && <p className="account-feedback" role="status">Working…</p>}
          {message && <p className="account-feedback" role="status">{message}</p>}
          {error && <p className="account-feedback" role="alert">{error}</p>}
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
            {accountPage && section === 'profile' && <section className="account-card account-profile">
              <h3>Display name</h3>
              <form onSubmit={event => {
                event.preventDefault()
                void run(async () => {
                  result(await auth.updateUser({ data: { full_name: name.trim() } }))
                  setMessage('Profile updated.')
                })
              }}>
                <label><input aria-label="Display name" value={name} onChange={event => setName(event.target.value)} /></label>
                <button className="account-primary">Save profile</button>
              </form>
            </section>}
            {accountPage && section === 'profile' && <section className="account-card">
              <h3>Quick links</h3>
              <div className="account-setup">
                {providerIds.some(provider => !linkedProviders.has(provider)) && <button onClick={() => openSection('security')}><Link2 size={18}/> <span>Link another sign-in method</span><ChevronRight size={16} aria-hidden="true"/></button>}
                {passkeys?.length === 0 && <button onClick={() => openSection('security', '#account-passkeys')}><KeyRound size={18}/> <span>Set up a passkey</span><ChevronRight size={16} aria-hidden="true"/></button>}
                {factors.length === 0 && <button onClick={() => openSection('security', '#account-two-factor')}><Shield size={18}/> <span>Set up two-factor authentication</span><ChevronRight size={16} aria-hidden="true"/></button>}
                <button onClick={() => openSection('cloud')}><Cloud size={18}/> <span>Sync favourites and playlists</span><ChevronRight size={16} aria-hidden="true"/></button>
              </div>
            </section>}
            {(recovery || accountPage && section === 'security') && <section className="account-methods" aria-labelledby={recovery ? undefined : 'account-sign-in-methods'}>
              {!recovery && <h3 id="account-sign-in-methods">Sign-in methods</h3>}
              {accountPage && <section className="account-card">
                <h4>Connected accounts</h4>
                <p>Link another provider to sign in to this account with it.</p>
                {providerIds.map(provider => <div className="account-row account-provider" key={provider}>
                  <strong>{providers[provider]}</strong>
                  {linkedProviders.has(provider)
                    ? <span className="account-linked"><Check size={16}/> Connected</span>
                    : <button onClick={() => void link(provider)}>Link {providers[provider]}</button>}
                </div>)}
              </section>}
              {accountPage && <section className="account-card">
                <h4>Sign-in email</h4>
                {session.user.email && <p>Current email: {session.user.email}</p>}
                {session.user.new_email && <p>Awaiting confirmation for {session.user.new_email}.</p>}
                <form onSubmit={event => {
                  event.preventDefault()
                  void run(async () => {
                    const { user } = result(await auth.updateUser({ email: signInEmail.trim() }, { emailRedirectTo: redirectTo }))
                    setSignInEmail('')
                    setMessage(user?.new_email ? 'Check your inboxes for confirmation links.' : 'Sign-in email updated.')
                  })
                }}>
                  <label>{session.user.email ? 'New email address' : 'Email address'}<input type="email" autoComplete="email" value={signInEmail} onChange={event => setSignInEmail(event.target.value)} required/></label>
                  <button disabled={!signInEmail.trim() || signInEmail.trim().toLowerCase() === session.user.email?.toLowerCase()}>Save email address</button>
                </form>
              </section>}
              <section className="account-card">
                <h4>{recovery ? 'Reset password' : passwordSet ? 'Change password' : passwordSet === false ? 'Set a password' : 'Password'}</h4>
                {!recovery && passwordSet === null && <p role="status">{passwordStatusError ? 'Password status is unavailable. Reopen Security to retry.' : 'Checking password status…'}</p>}
                {(recovery || (passwordSet !== null && session.user.email)) && <form onSubmit={event => {
                  event.preventDefault()
                  if (password.length < 8 || password !== confirmPassword || (!recovery && passwordSet === null)) return
                  void run(async () => {
                    const changing = !recovery && passwordSet === true
                    if (changing) await verifyCurrentPassword(session, currentPassword)
                    result(await auth.updateUser({ password, ...(changing ? { current_password: currentPassword } : {}) }))
                    setPassword('')
                    setConfirmPassword('')
                    setCurrentPassword('')
                    setPasswordSet(true)
                    setRecovery(false)
                    setSignOutAfterPassword(false)
                    if (signOutAfterPassword) {
                      const { error } = await auth.signOut({ scope: 'global' })
                      if (error) throw new Error('Password saved. Signing out of all devices failed. Retry from Activity.')
                      setMessage('Password saved. You’ve been signed out. Sign in with your new password.')
                    } else setMessage('Password saved.')
                  })
                }}>
                  {!recovery && passwordSet && <label>Current password<input type="password" autoComplete="current-password" value={currentPassword} onChange={event => setCurrentPassword(event.target.value)} required/></label>}
                  <label>New password<input type="password" autoComplete="new-password" minLength={8} value={password} onChange={event => setPassword(event.target.value)} required/></label>
                  <label>Confirm new password<input type="password" autoComplete="new-password" value={confirmPassword} onChange={event => setConfirmPassword(event.target.value)} required/></label>
                  {confirmPassword && password !== confirmPassword && <p role="status">Passwords must match.</p>}
                  <label className="account-option">
                    <input type="checkbox" checked={signOutAfterPassword} onChange={event => setSignOutAfterPassword(event.target.checked)}/>
                    <span>Sign out of all devices after saving<small>This includes the device you’re using now.</small></span>
                  </label>
                  <button className="account-primary" disabled={password.length < 8 || password !== confirmPassword || (!recovery && passwordSet === true && !currentPassword)}>Save password</button>
                </form>}
                {!recovery && !session.user.email && <p>Add and confirm a sign-in email to use a password.</p>}
                {!recovery && passwordSet && session.user.email && <button onClick={() => void run(async () => {
                  result(await auth.resetPasswordForEmail(session.user.email!, { redirectTo }))
                  setMessage('Check your email for a password reset link.')
                })}>Send password reset link</button>}
              </section>
            </section>}
            {accountPage && section === 'cloud' && <section className="account-card">
              <h3>Cloud library</h3>
              <p>Transfer your favourites and playlists between devices using your account.</p>
              <div className="account-actions">
                <button className="account-primary" onClick={() => void run(async () => setMessage(await onSync(session, 'save')))}>Upload to cloud</button>
                <button onClick={() => void run(async () => setMessage(await onSync(session, 'restore')))}>Download and merge</button>
              </div>
            </section>}
            {accountPage && section === 'security' && <>
              <section className="account-card">
              <h3 id="account-passkeys" tabIndex={-1}>Passkeys</h3>
              {passkeyAvailable ? <>
                <button onClick={() => void run(async () => {
                  result(await auth.registerPasskey())
                  setPasskeys(result(await auth.passkey.list()))
                  setMessage('Passkey added.')
                })}>Add passkey</button>
                {passkeys?.map(key => <div className="account-row" key={key.id}>
                  <span>{key.friendly_name || 'Passkey'} · {new Date(key.created_at).toLocaleDateString()}</span>
                  <button aria-label={`Remove ${key.friendly_name || 'passkey'}`} onClick={() => void run(async () => {
                    result(await auth.passkey.delete({ passkeyId: key.id }))
                    setPasskeys(previous => previous?.filter(item => item.id !== key.id) ?? null)
                    setMessage('Passkey removed.')
                  })}>Remove</button>
                </div>)}
              </> : <p>Passkeys are available on the live site in a supported browser.</p>}
              </section>
              <section className="account-card">
              <h3 id="account-two-factor" tabIndex={-1}>Two-factor authentication</h3>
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
              </section>
            </>}
          </>}
          {accountPage && section === 'activity' && <AccountActivity key={accountId} onSignOutAll={() => void run(async () => {
            result(await auth.signOut({ scope: 'global' }))
            setMessage('You’ve been signed out. Other devices will need to sign in again.')
          })}/>}
          {session ? <button className="account-signout" onClick={() => void run(async () => {
            result(await auth.signOut({ scope: 'local' }))
            setRecovery(false)
            setPassword('')
          })}>Sign out</button> : <>
            <form onSubmit={event => {
              event.preventDefault()
              if (signup && (password.length < 8 || password !== confirmPassword)) return
              void run(async () => {
                if (signup) {
                  const data = result(await auth.signUp({ email: email.trim(), password, options: { emailRedirectTo: redirectTo } }))
                  setMessage(data.session ? 'Account created.' : 'Check your email to confirm your account.')
                } else {
                  result(await auth.signInWithPassword({ email: email.trim(), password }))
                }
                setPassword('')
                setConfirmPassword('')
              })
            }}>
              <label>Email<input type="email" autoComplete="email" value={email} onChange={event => setEmail(event.target.value)} required/></label>
              <label>Password<input type="password" autoComplete={signup ? 'new-password' : 'current-password'} minLength={signup ? 8 : undefined} value={password} onChange={event => setPassword(event.target.value)} required/></label>
              {signup && <label>Confirm password<input type="password" autoComplete="new-password" value={confirmPassword} onChange={event => setConfirmPassword(event.target.value)} required/></label>}
              {signup && confirmPassword && password !== confirmPassword && <p role="status">Passwords must match.</p>}
              <button disabled={!email || !password || (signup && (password.length < 8 || password !== confirmPassword))}>{signup ? 'Create account with email' : 'Sign in with email'}</button>
            </form>
            <button onClick={() => {
              setSignup(!signup)
              setPassword('')
              setConfirmPassword('')
            }}>{signup ? 'Back to sign in' : 'Create account'}</button>
            <button disabled={!email} onClick={() => void run(async () => {
              result(await auth.resetPasswordForEmail(email, { redirectTo }))
              setMessage('If the account exists, a reset email has been requested.')
            })}>Forgot password?</button>
            {passkeyAvailable && <button onClick={() => void run(async () => {
              result(await auth.signInWithPasskey())
              setPassword('')
            })}>Sign in with a passkey</button>}
            {providerIds.map(provider =>
              <button key={provider} onClick={() => void run(async () => {
                result(await auth.signInWithOAuth({ provider, options: { redirectTo } }))
              })}>Continue with {providers[provider]}</button>
            )}
            <button onClick={() => setOpen(false)}>Continue as guest</button>
          </>}
        </fieldset>
    </dialog>, document.body)}
  </>
}
