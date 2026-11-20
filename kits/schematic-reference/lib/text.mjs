// Text helpers for build-time SVG. There is no browser at build time, so widths are estimated from a per-character table
// (IBM Plex Sans advance widths, rounded, plus a safety margin). IBM Plex Mono is a fixed 0.6 em.
export const esc = s => String(s ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;')
export const slugify = s => String(s).toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '')

const EM = {}
const set = (chars, w) => { for (const c of chars) EM[c] = w }
set('il.,:;|!\'`', 280); set('jI', 300); set('ftr()[]{}/\\-"*', 370); set(' ', 250)
set('abcdeghknopqsuvxyz', 565); set('0123456789', 600); set('mw', 870); set('MW', 890)
set('ABCDEFGHJKLNOPQRSTUVXYZ', 655); set('_=+<>~#$%&@?', 600); set('→←↑↓⇄…·↻', 820)

/** Estimated rendered width in px. */
export function tw(s, size, mono = false, bold = false) {
  s = String(s ?? '')
  if (mono) return s.length * size * 0.602
  let u = 0
  for (const c of s) u += EM[c] ?? 620
  return (u / 1000) * size * (bold ? 1.05 : 1) * 1.05
}

/** Wrap to a pixel width. Breaks over-long tokens at _ . / - : or a camelCase boundary. */
export function wrapPx(text, maxPx, size, opt = {}) {
  const { mono = false, bold = false, maxLines = Infinity } = opt
  const fits = s => tw(s, size, mono, bold) <= maxPx
  const out = []
  let line = ''
  const breakToken = w => {
    while (w.length > 1 && !fits(w)) {
      let cut = w.length - 1
      while (cut > 1 && !fits(w.slice(0, cut))) cut--
      let soft = -1
      for (let i = cut; i > Math.max(2, cut - 14); i--) {
        if (/[_./\-:,]/.test(w[i - 1]) || (/[A-Z]/.test(w[i]) && /[a-z0-9]/.test(w[i - 1]))) { soft = i; break }
      }
      const at = soft > 0 ? soft : cut
      out.push(w.slice(0, at))
      w = w.slice(at)
    }
    return w
  }
  for (const w of String(text ?? '').split(/\s+/).filter(Boolean)) {
    const cand = line ? line + ' ' + w : w
    if (fits(cand)) { line = cand; continue }
    if (line) out.push(line)
    line = breakToken(w)
  }
  if (line) out.push(line)
  if (out.length > maxLines) {
    const kept = out.slice(0, maxLines)
    let last = kept[maxLines - 1]
    while (last.length > 1 && !fits(last + '…')) last = last.slice(0, -1)
    kept[maxLines - 1] = last + '…'
    return kept
  }
  return out
}

/** One line, cut with an ellipsis when it is too wide. */
export function clipPx(s, maxPx, size, opt = {}) {
  s = String(s ?? '')
  const { mono = false, bold = false } = opt
  if (tw(s, size, mono, bold) <= maxPx) return s
  while (s.length > 1 && tw(s + '…', size, mono, bold) > maxPx) s = s.slice(0, -1)
  return s + '…'
}

export const tspans = (lines, x, lh) => lines.map((l, i) => `<tspan x="${x}" dy="${i ? lh : 0}">${esc(l)}</tspan>`).join('')
export const r1 = n => Math.round(n * 10) / 10
