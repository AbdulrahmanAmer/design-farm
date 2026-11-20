// WCAG contrast of every text/ground pair the language uses, read from a tokens file. Glass is composited over each wall colour.
// node contrast.mjs <tokens.css>   exit 1 when any pair is under its floor.
import fs from 'node:fs'
const css = fs.readFileSync(process.argv[2], 'utf8')
const block = (re) => { const m = re.exec(css); if (!m) throw new Error('block'); const o = {}; for (const d of m[1].matchAll(/--([a-z0-9-]+):\s*([^;]+);/g)) o[d[1]] = d[2].trim(); return o }
const light = block(/:root\{([\s\S]*?)\n\}/), dark = { ...light, ...block(/:root\[data-theme="dark"\]\{([\s\S]*?)\}/) }
const media = block(/@media \(prefers-color-scheme: dark\)\{:root:not\(\[data-theme="light"\]\)\{([\s\S]*?)\}\}/)
const parse = c => { c = c.trim(); let m
  if ((m = /^#([0-9a-f]{6})$/i.exec(c))) return [parseInt(m[1].slice(0, 2), 16), parseInt(m[1].slice(2, 4), 16), parseInt(m[1].slice(4, 6), 16), 1]
  if ((m = /^rgba?\(([^)]+)\)$/.exec(c))) { const p = m[1].split(',').map(Number); return [p[0], p[1], p[2], p[3] ?? 1] }
  throw new Error('colour? ' + c) }
const over = (f, b) => { const a = f[3]; return [0, 1, 2].map(i => f[i] * a + b[i] * (1 - a)).concat(1) }
const mix = (a, b, p) => [0, 1, 2].map(i => a[i] * p + b[i] * (1 - p)).concat(1)
const lum = c => { const f = v => { v /= 255; return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4 }; return 0.2126 * f(c[0]) + 0.7152 * f(c[1]) + 0.0722 * f(c[2]) }
const ratio = (a, b) => { const x = lum(a), y = lum(b); return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05) }
let bad = 0, worst = 99, rows = []
const check = (theme, T, what, fg, bg, floor = 4.5) => { const r = ratio(fg, bg); worst = Math.min(worst, r / floor * 4.5); if (r < floor) bad++; rows.push(`${r < floor ? 'FAIL' : 'ok  '} ${theme} ${r.toFixed(2).padStart(5)} (>=${floor}) ${what}`) }
for (const [theme, T] of [['light', light], ['dark', dark]]) {
  const c = k => parse(T[k]), bg = c('bg')
  const walls = { wall: bg, 'wall turn a': c('wall-a'), 'wall turn b': c('wall-b') }
  const grounds = { surface: c('surface'), 'surface-2': c('surface-2') }
  for (const [n, w] of Object.entries(walls)) {
    grounds['bare ' + n] = w
    grounds['pane on ' + n] = over(c('pane'), w)
    grounds['pane-bar on ' + n] = over(c('pane-bar'), w)
    grounds['lane on pane on ' + n] = over(c('lane'), over(c('pane'), w))
    grounds['canvas on ' + n] = over(c('canvas'), w)
    grounds['node on canvas on ' + n] = over(c('node'), over(c('canvas'), w))
  }
  for (const [g, col] of Object.entries(grounds)) { check(theme, T, `ink on ${g}`, c('ink'), col); check(theme, T, `muted on ${g}`, c('muted'), col) }
  check(theme, T, 'on-bead on bead', c('on-bead'), c('bead'))
  for (const e of ['e0', 'e1', 'e2', 'e3', 'e4']) { check(theme, T, `on-mark on ${e} (tile, chip)`, c('on-mark'), c(e)); check(theme, T, `${e} cap against a pane`, c(e), over(c('pane'), bg), 3) }
  check(theme, T, 'on-mark on ok', c('on-mark'), c('ok')); check(theme, T, 'on-mark on warn', c('on-mark'), c('warn')); check(theme, T, 'on-mark on gap', c('on-mark'), c('gap'))
  check(theme, T, 'on-rail-muted on rail', c('on-rail-muted'), c('rail')); check(theme, T, 'on-rail-muted on rail-2', c('on-rail-muted'), c('rail-2')); check(theme, T, 'on-rail-tile on rail-tile', c('on-rail-tile'), c('rail-tile'))
  check(theme, T, 'on-bus on bus', c('on-bus'), c('bus')); check(theme, T, 'code-ink on code-bg', c('code-ink'), c('code-bg')); check(theme, T, 'code-muted on code-bg', c('code-muted'), c('code-bg'))
  for (const s of ['ok', 'warn', 'gap', 'muted', 'ink']) for (const [g, col] of [['surface', c('surface')], ['pane on wall', over(c('pane'), bg)], ['pane on wall turn a', over(c('pane'), c('wall-a'))]]) check(theme, T, `${s} pill text on its 11% tint over ${g}`, c(s), mix(c(s), col, 0.11))
  for (const s of ['ok', 'warn', 'gap']) check(theme, T, `${s} banner tint 9% under ink`, c('ink'), mix(c(s), c('surface'), 0.09))
  check(theme, T, 'wire against canvas (3:1)', c('wire'), over(c('canvas'), bg), 3)
  check(theme, T, 'line-strong against surface (3:1)', c('line-strong'), c('surface'), 3)
  check(theme, T, 'gap line against canvas (3:1)', c('gap'), over(c('canvas'), bg), 3)
}
const same = Object.keys(media).every(k => media[k] === dark[k] || !(k in block(/:root\[data-theme="dark"\]\{([\s\S]*?)\}/)))
console.log(rows.filter(r => r.startsWith('FAIL')).join('\n') || 'no pair under its floor')
console.log(`pairs ${rows.length}, failing ${bad}, lowest (scaled to 4.5) ${worst.toFixed(2)}, media block equals data-theme block: ${same}`)
if (process.argv.includes('--all')) console.log(rows.join('\n'))
process.exit(bad ? 1 : 0)
