import { createClient, type Session } from '@supabase/supabase-js'

export const productionOrigin = 'https://radio.gtaviservice.com'
const storageKey = 'gta-radio-auth-sdk'
const legacyKey = 'gta-radio-auth-v1'
try {
  const legacy = localStorage.getItem(legacyKey)
  if (legacy && !localStorage.getItem(storageKey)) {
    const session = JSON.parse(legacy)
    if (session.access_token && session.refresh_token) localStorage.setItem(storageKey, legacy)
  }
  localStorage.removeItem(legacyKey)
  const verifier = sessionStorage.getItem('radio-pkce')
  if (verifier && new URLSearchParams(location.search).has('code')) {
    localStorage.setItem(storageKey + '-code-verifier', JSON.stringify(verifier))
    sessionStorage.removeItem('radio-pkce')
  }
} catch { /* The SDK handles unavailable storage. */ }

const callback = new URLSearchParams(location.hash.slice(1))
const legacyCallback = callback.has('access_token') && callback.has('refresh_token')

export const supabase = createClient(
  'https://ftyqcwukgtbiqieqvbxr.supabase.co',
  'sb_publishable_SU_VrOhkmqikee_5sNPZxQ_G_JF4P54',
  { auth: { storageKey, flowType: legacyCallback ? 'implicit' : 'pkce', experimental: { passkey: true } } },
)

export function result<T extends { error: { message: string } | null; data?: unknown }>(response: T): NonNullable<T['data']> {
  if (response.error) throw new Error(response.error.message)
  return response.data as NonNullable<T['data']>
}

export type AccountSession = Session
