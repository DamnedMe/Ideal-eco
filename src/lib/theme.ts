import type { RemoteSyntaxColors, RemoteTheme } from '../shared/remote/protocol'

const THEME_KEY = 'damnedcloud.theme'

/** RemoteSyntaxColors key → the editor's CSS variable (styles.css has defaults per theme). */
const SYNTAX_VARS: Record<keyof RemoteSyntaxColors, string> = {
  keyword: '--syn-keyword',
  controlFlow: '--syn-control',
  type: '--syn-type',
  identifier: '--syn-ident',
  number: '--syn-number',
  string: '--syn-string',
  comment: '--syn-comment',
  delimiter: '--syn-delim',
  method: '--syn-method'
}
const HEX = /^#[0-9a-f]{6}$/i

function rgba(hex: string, alpha: number): string {
  const n = parseInt(hex.slice(1), 16)
  return `rgba(${(n >> 16) & 255}, ${(n >> 8) & 255}, ${n & 255}, ${alpha})`
}

/**
 * Applies the desktop theme (dark/light + Ideal style + primary color + layout + editor colors), like the IDE does in App.tsx.
 * Without one (bridge up to IDE 0.1.2, or offline) the last theme seen is kept.
 */
export function applyTheme(theme: RemoteTheme | null | undefined): void {
  let t = theme
  try {
    if (t) localStorage.setItem(THEME_KEY, JSON.stringify(t))
    else t = JSON.parse(localStorage.getItem(THEME_KEY) ?? 'null') as RemoteTheme | null
  } catch {
    /* storage unavailable: defaults below */
  }
  const root = document.documentElement
  root.dataset.theme = t?.mode === 'light' ? 'light' : 'dark'
  // the desktop's Ideal style (Indaco / Lavanda): the brand palette over the theme's tokens
  if (t?.palette === 'ideal') root.dataset.palette = 'ideal'
  else delete root.dataset.palette
  // the theme's own accent stays when the desktop sends none or a malformed one
  for (const prop of ['--accent', '--accent-dim', '--accent-soft']) root.style.removeProperty(prop)
  if (t?.accent && HEX.test(t.accent)) {
    root.style.setProperty('--accent', t.accent)
    root.style.setProperty('--accent-dim', rgba(t.accent, 0.13))
    root.style.setProperty('--accent-soft', rgba(t.accent, 0.06))
  }
  // Settings › Theme › Layout on the desktop: rounded tiles with even gaps
  if (t?.layout === 'bento') root.dataset.layout = 'bento'
  else delete root.dataset.layout
  // …and the spacing chosen there (Settings › Theme › Layout › spacing): one gap for every tile; 12px when absent
  if (typeof t?.gap === 'number' && t.gap >= 0 && t.gap <= 32) root.style.setProperty('--b-gap', `${t.gap}px`)
  else root.style.removeProperty('--b-gap')
  // the IDE editor's colors for the code view; the theme's defaults where one is missing
  for (const [key, prop] of Object.entries(SYNTAX_VARS) as [keyof RemoteSyntaxColors, string][]) {
    const c = t?.syntax?.[key]
    if (c && HEX.test(c)) root.style.setProperty(prop, c)
    else root.style.removeProperty(prop)
  }
  document.querySelector('meta[name="theme-color"]')?.setAttribute('content', getComputedStyle(root).getPropertyValue('--bg-elev').trim())
}
