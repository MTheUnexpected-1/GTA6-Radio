import { defaults, type Settings } from './data'

export const preferenceRanges = {
  neon: [0, 100, 1],
  brightness: [30, 155, 1],
  saturation: [0, 180, 1],
  blur: [0, 12, 1],
  speed: [.5, 2, .05],
  rotation: [10, 180, 1],
  volume: [0, 1, .01],
  crossfade: [0, 5, .1],
  low: [-12, 12, 1],
  mid: [-12, 12, 1],
  high: [-12, 12, 1],
  ambient: [0, 1, .01],
  engine: [0, 1, .01],
  rain: [0, 1, .01],
  saver: [10, 180, 1],
} as const

export const preferenceOptions = {
  theme: ['pink', 'cyan', 'orange'],
  mode: ['standard', 'cruise', 'immersive', 'compact', 'screensaver'],
  quality: ['high', 'low'],
  videoQuality: ['1080p', '1440p', '4K'],
} satisfies Partial<Record<keyof Settings, string[]>>

export function cleanPreferences(input: unknown): Partial<Settings> {
  if (!input || typeof input !== 'object' || Array.isArray(input)) return {}
  const values = input as Record<string, unknown>
  const clean: Partial<Settings> = {}
  for (const key of Object.keys(defaults) as (keyof Settings)[]) {
    const value = values[key]
    if (typeof value !== typeof defaults[key]) continue
    const bounds = preferenceRanges[key as keyof typeof preferenceRanges]
    if (typeof value === 'number') {
      if (!Number.isFinite(value)) continue
      Object.assign(clean, { [key]: bounds ? Math.min(bounds[1], Math.max(bounds[0], value)) : value })
    } else {
      const choices = preferenceOptions[key as keyof typeof preferenceOptions]
      if (!choices || choices.includes(String(value))) Object.assign(clean, { [key]: value })
    }
  }
  return clean
}
