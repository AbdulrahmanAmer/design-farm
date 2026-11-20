// Drop-in for lib/diagrams.mjs in design language 2 ("Lens ledger", see LANGUAGE.md, "How to apply").
// Build-time SVG renderers. No library, no runtime. Every colour comes from a CSS class that reads the :root tokens.
// The layouts are the map's own and stay collision-free by construction; what changed is how a mark is drawn:
//   node      = a card: a shade pooled 2px under it (.dg-sh), a hairline rim, the engine cap that follows its top corners (.dg-eng)
//   arrowhead = an open chevron with round joins (a path, not a filled triangle)
//   origin    = a port: a dot inside a ring (.dg-port)
//   elbows    = rounded, radius 8
//   seqSvg  - ledger: full step text on the left, one arrow per row across narrow actor lanes on the right.
//   smSvg   - ladder: one row per state, its outgoing transitions listed under it, each wired to a vertical bus
//             that turns into the target state. A filled dot starts the ladder, a doubled outline is an end state.
//   archSvg - six layers as lanes, each named in the gutter with a plain sub-line; orthogonal edges in per-gutter tracks.
// Blocks that carry an explanation are wrapped in <g class="hb" data-x="N" tabindex="0" role="button">. N is the index
// of the block's record in the page's explanation table (lib/explain.mjs). The last child of each such group is a
// transparent <rect class="hz"> (hit zone) over the block: it is the hover target and it carries the focus ring.
// o.gaps is a Map(record index -> 'h' | 's'): blocks in it get a small diamond, the gap marker.
import { esc, tw, wrapPx, clipPx, tspans, r1 } from './text.mjs'

export const stats = { seq: 0, arch: 0, sm: 0, droppedEdges: 0 }
export const HINT = '<p class="hint">Hover or tap a block for what it gets, does and sends. Click it for how it works.</p>'

// an open chevron whose tip is at x, y
const ah = (x, y, dir, cls) => {
  const s = 4, L = 6
  const p = dir === 'r' ? [[x - L, y - s], [x, y], [x - L, y + s]]
    : dir === 'l' ? [[x + L, y - s], [x, y], [x + L, y + s]]
      : dir === 'd' ? [[x - s, y - L], [x, y], [x + s, y - L]]
        : [[x - s, y + L], [x, y], [x + s, y + L]]
  return `<path class="${cls}" d="M${p.map(q => q.map(r1).join(' ')).join('L')}"/>`
}
const svgOpen = (W, H, label) => `<svg viewBox="0 0 ${r1(W)} ${r1(H)}" width="${r1(W)}" height="${r1(H)}" role="img" aria-label="${esc(label)}">`
const hit = (x, y, w, h, rx = 0) => `<rect class="hz" x="${r1(x)}" y="${r1(y)}" width="${r1(w)}" height="${r1(h)}"${rx ? ` rx="${rx}"` : ''}/>`
// gm: the gap marker, a small diamond. Solid = the design cannot wire this block, hollow = only its failure path or its tie to the rest is missing.
const gm = (G, x, cx, cy) => (x != null && G && G.has(x) ? `<path class="gapm${G.get(x) === 's' ? ' soft' : ''}" d="M${r1(cx)} ${r1(cy - 4.5)}l4.5 4.5l-4.5 4.5l-4.5-4.5z"/>` : '')
const blk = (x, inner, hitRect) => (x == null ? inner : `<g class="hb" data-x="${x}" tabindex="0" role="button">${inner}${hitRect}</g>`)
// a failure path: wrap the block in <g class="fail">
const fail = (on, inner) => (on ? `<g class="fail">${inner}</g>` : inner)
// a node card: the shade first, then the body. shade = false for outlines that cast nothing (outside services)
const node = (cls, x, y, w, h, rx = 8, shade = true) => `${shade ? `<rect class="dg-sh" x="${r1(x)}" y="${r1(y + 2)}" width="${r1(w)}" height="${r1(h)}" rx="${rx}"/>` : ''}<rect class="${cls}" x="${r1(x)}" y="${r1(y)}" width="${r1(w)}" height="${r1(h)}" rx="${rx}"/>`
// the engine cap: the top 4px of a node whose outer corner radius is r
const cap = (x, y, w, r, cls) => { const h = 4, dx = r1(r - Math.sqrt(r * r - (r - h) * (r - h))); return `<path class="dg-eng${cls}" d="M${r1(x + dx)} ${r1(y + h)}A${r} ${r} 0 0 1 ${r1(x + r)} ${r1(y)}H${r1(x + w - r)}A${r} ${r} 0 0 1 ${r1(x + w - dx)} ${r1(y + h)}z"/>` }
// a port: where a line starts
const port = (x, y, cls) => `<circle class="dg-port" cx="${r1(x)}" cy="${r1(y)}" r="5.5"/><circle class="${cls}" cx="${r1(x)}" cy="${r1(y)}" r="2.5"/>`
// an orthogonal polyline with rounded elbows
const rpath = (pts, r = 8) => {
  let d = `M${r1(pts[0][0])} ${r1(pts[0][1])}`
  for (let i = 1; i < pts.length - 1; i++) {
    const [px, py] = pts[i - 1], [x, y] = pts[i], [nx, ny] = pts[i + 1]
    const q = Math.min(r, Math.hypot(x - px, y - py) / 2, Math.hypot(nx - x, ny - y) / 2)
    const ux = Math.sign(x - px), uy = Math.sign(y - py), vx = Math.sign(nx - x), vy = Math.sign(ny - y)
    if (q < 1 || (ux === vx && uy === vy)) { d += `L${r1(x)} ${r1(y)}`; continue }
    d += `L${r1(x - ux * q)} ${r1(y - uy * q)}Q${r1(x)} ${r1(y)} ${r1(x + vx * q)} ${r1(y + vy * q)}`
  }
  const e = pts[pts.length - 1]
  return d + `L${r1(e[0])} ${r1(e[1])}`
}
const KEY = {
  seq: '<p class="dkey"><span><i class="k-eng"></i>lane, the cap is the engine</span><span><i class="k-wire"></i>message, from its port</span></p>',
  sm: '<p class="dkey"><span><i></i>state</span><span><i class="k-end"></i>end state</span><span><i class="k-wire"></i>transition</span></p>',
  arch: '<p class="dkey"><span><i></i>ours</span><span><i class="k-out"></i>outside vendor</span><span><i class="k-wire"></i>call, labelled with its verb</span></p>',
}
const wrapDia = (svg, hinted, kind) => `${hinted ? HINT : ''}<div class="dia">${svg}</div>${KEY[kind] || ''}`

// ---------- sequence ledger ----------
const engClass = a => {
  const m = /\bE([1-4])\b/.exec(a.label || '') || /^e([1-4])$/i.exec(a.id || '')
  if (m) return ' e' + m[1]
  return /^kernel\b/i.test(a.label || '') || /^kernel$/i.test(a.id || '') ? ' e0' : ''
}
export function seqSvg(actors, steps, o = {}) {
  actors = (actors || []).map(a => ({ ...a }))
  steps = steps || []
  const idx = new Map(actors.map((a, i) => [a.id, i]))
  for (const s of steps) for (const k of [s.from, s.to]) if (!idx.has(k)) { idx.set(k, actors.length); actors.push({ id: k, label: String(k) }) }
  if (!actors.length || !steps.length) return ''
  const xs = o.xs || { steps: [], actors: [] }, G = o.gaps
  const n = actors.length, numW = 32, textW = 294, x0 = numW + textW + 14 // the text column ends by 326 px so a phone shows it whole
  const pitch = n <= 5 ? 112 : Math.max(92, Math.min(112, Math.floor((1014 - x0) / n)))
  const W = x0 + pitch * n + 6
  const cx = i => x0 + pitch * i + pitch / 2
  const heads = actors.map(a => wrapPx(a.label, pitch - 14, 11, { bold: true, maxLines: 4 }))
  const headH = 18 + Math.max(...heads.map(h => h.length)) * 13
  const short = i => clipPx(actors[i].label, 150, 11)
  let y = headH + 10
  const rows = steps.map(s => {
    const a = idx.get(s.from), b = idx.get(s.to)
    const lines = wrapPx(s.text, textW - 6, 12)
    const r = { y, h: 31 + lines.length * 15, a, b, lines, who: a === b ? `${short(a)}, inside itself` : `${short(a)} → ${short(b)}` }
    y += r.h
    return r
  })
  const H = y + 6
  let g = ''
  rows.forEach((r, i) => { if (i % 2 === 0) g += `<rect class="sq-band" x="0" y="${r.y}" width="${W}" height="${r.h}" rx="8"/>` })
  actors.forEach((a, i) => { g += `<line class="sq-life" x1="${cx(i)}" y1="${headH + 5}" x2="${cx(i)}" y2="${H - 2}"/>` })
  actors.forEach((a, i) => {
    const ls = heads[i], hx = cx(i) - pitch / 2 + 4, hw = pitch - 8, hh = headH - 3, ec = o.engineLanes ? engClass(a) : ''
    g += blk(xs.actors[i],
      `${node('sq-head', hx, 1.5, hw, hh)}${ec ? cap(hx - 0.5, 1, hw + 1, 8.5, ec) : ''}<text class="sq-actor" text-anchor="middle" x="${cx(i)}" y="${r1(5 + (hh - 4 - ls.length * 13) / 2 + 10)}">${tspans(ls, cx(i), 13)}</text>${gm(G, xs.actors[i], cx(i), headH + 5)}`,
      hit(hx, 1.5, hw, hh, 8))
  })
  rows.forEach((r, i) => {
    const ay = r.y + 19, x1 = cx(r.a), x2 = cx(r.b)
    let s = `<circle class="sq-num" cx="16" cy="${ay}" r="10"/><text class="sq-numt" text-anchor="middle" x="16" y="${ay + 4}">${i + 1}</text>`
    s += `<text class="sq-text" x="${numW + 4}" y="${r.y + 23}">${tspans(r.lines, numW + 4, 15)}</text>`
    s += `<text class="sq-who" x="${numW + 4}" y="${r.y + 22 + r.lines.length * 15}">${esc(r.who)}</text>`
    if (r.a === r.b) {
      s += `<path class="sq-arrow" d="M${x1} ${ay - 6}h14a6 6 0 0 1 0 12h-12"/>${ah(x1 + 1.5, ay + 6, 'l', 'sq-ah')}${port(x1, ay - 6, 'sq-dot')}`
    } else {
      const d = x2 > x1 ? 1 : -1
      s += `<line class="sq-arrow" x1="${x1}" y1="${ay}" x2="${x2 - d * 1.5}" y2="${ay}"/>${ah(x2 - d * 1, ay, d > 0 ? 'r' : 'l', 'sq-ah')}${port(x1, ay, 'sq-dot')}`
    }
    g += fail(steps[i].fail, blk(xs.steps[i], s + gm(G, xs.steps[i], 30, r.y + 8), hit(0, r.y, W, r.h, 8)))
  })
  stats.seq++
  return wrapDia(`${svgOpen(W, H, o.label || 'Sequence diagram')}${g}</svg>`, !!o.xs, 'seq')
}

// ---------- state ladder ----------
export function smSvg(m, o = {}) {
  const declared = new Set(m.states || [])
  const states = [...(m.states || [])]
  const trs = (m.transitions || []).filter(t => t && t.from != null && t.to != null)
  for (const t of trs) for (const s of [t.from, t.to]) if (!states.includes(s)) states.push(s)
  if (!states.length) return ''
  const xs = o.xs || { states: new Map(), trans: [] }, G = o.gaps
  const ix = new Map(states.map((s, i) => [s, i]))
  const failed = new Set(states.filter(st => { const inc = trs.filter(t => t.to === st && t.from !== st); return inc.length && inc.every(t => t.fail) }))
  const outs = states.map(() => [])
  trs.forEach((t, k) => outs[ix.get(t.from)].push({ t, k }))
  const padL = 30, boxH = 26, fs = 12
  const boxW = Math.round(Math.min(200, Math.max(104, ...states.map(s => tw(s, 11, true) + 28))))
  const LW = Math.round(Math.min(250, Math.max(120, ...trs.map(t => tw(t.on || '', fs) + 4))))
  const tgtW = Math.round(Math.min(190, Math.max(44, ...states.map(s => tw('→ ' + s, 11, true) + 4))))
  const trunkX = padL + 14, lx = padL + 28, laneR = lx + LW + 10 + tgtW
  const boxR = padL + boxW, bus0 = Math.max(laneR, boxR + 18) + 18
  let y = 8
  const band = states.map((s, i) => {
    const top = y
    let ly = top + boxH + 9
    const lanes = outs[i].map(({ t, k }) => {
      const lines = wrapPx(t.on || '(event not named)', LW, fs)
      const h = lines.length * 14 + 8
      const lane = { t, k, top: ly, h, lines, wy: r1(ly + h - 2.5) }
      ly += h
      return lane
    })
    y = (lanes.length ? ly : top + boxH) + 14
    return { s, i, top, lanes, inY: top + boxH / 2 }
  })
  const H = y
  const buses = new Map()
  for (const b of band) for (const l of b.lanes) {
    const ti = ix.get(l.t.to)
    if (ti === b.i) { l.self = true; continue }
    if (!buses.has(ti)) buses.set(ti, { ti, ys: [band[ti].inY] })
    l.bus = buses.get(ti)
    l.bus.ys.push(l.wy)
    l.back = ti < b.i
  }
  const tracks = []
  for (const b of [...buses.values()].map(b => Object.assign(b, { lo: Math.min(...b.ys), hi: Math.max(...b.ys) })).sort((p, q) => (p.hi - p.lo) - (q.hi - q.lo))) {
    let t = 0
    while (tracks[t] && tracks[t].some(q => !(b.hi + 6 < q.lo || b.lo - 6 > q.hi))) t++
    ;(tracks[t] ||= []).push(b)
    b.x = bus0 + t * 12
  }
  const W = (tracks.length ? bus0 + (tracks.length - 1) * 12 : laneR) + 14
  let g = ''
  for (const b of buses.values()) {
    const iy = band[b.ti].inY, q = 8
    // the bus runs down (or up) to the target row and turns into the state with a rounded elbow
    if (b.lo < iy - q) g += `<path class="sm-bus" d="M${b.x} ${b.lo}V${r1(iy - q)}Q${b.x} ${iy} ${b.x - q} ${iy}"/>`
    if (b.hi > iy + q) g += `<path class="sm-bus" d="M${b.x} ${b.hi}V${r1(iy + q)}Q${b.x} ${iy} ${b.x - q} ${iy}"/>`
    g += `<line class="sm-bus" x1="${b.x - q}" y1="${iy}" x2="${boxR + 3}" y2="${iy}"/>${ah(boxR + 2.5, iy, 'l', 'sm-ah')}`
  }
  const sy = band[0].inY
  g += `<circle class="sm-start" cx="8" cy="${sy}" r="5"/><line class="sm-bus" x1="13" y1="${sy}" x2="${padL - 3}" y2="${sy}"/>${ah(padL - 2.5, sy, 'r', 'sm-ah')}`
  for (const b of band) {
    if (b.lanes.length) g += `<line class="sm-trunk" x1="${trunkX}" y1="${b.top + boxH + 2}" x2="${trunkX}" y2="${r1(b.lanes[b.lanes.length - 1].wy - 6)}"/>`
    const end = !b.lanes.length, und = !declared.has(b.s)
    let box = node(`sm-box${b.i === 0 ? ' sm-first' : ''}${end ? ' sm-end' : ''}${und ? ' sm-und' : ''}${failed.has(b.s) ? ' sm-failed' : ''}`, padL, b.top, boxW, boxH, 8)
    if (end) box += `<rect class="sm-inner" x="${padL + 3}" y="${b.top + 3}" width="${boxW - 6}" height="${boxH - 6}" rx="5"/>`
    box += `<text class="sm-t" text-anchor="middle" x="${padL + boxW / 2}" y="${b.top + 17}">${esc(clipPx(b.s, boxW - 18, 11, { mono: true }))}</text>`
    g += blk(xs.states.get(b.s), box + gm(G, xs.states.get(b.s), padL + boxW - 6, b.top + 1.5), hit(padL, b.top, boxW, boxH, 8))
    for (const l of b.lanes) {
      const ex = l.self ? laneR : l.bus.x
      // each transition leaves the trunk with a rounded elbow
      let s = `<path class="sm-wire${l.back ? ' back' : ''}" d="M${trunkX} ${r1(l.wy - 6)}Q${trunkX} ${l.wy} ${trunkX + 6} ${l.wy}H${ex}"/>`
      if (!l.self) s += `<circle class="sm-dot" cx="${ex}" cy="${l.wy}" r="2.5"/>`
      s += `<text class="sm-el" x="${lx}" y="${r1(l.top + 10.5)}">${tspans(l.lines, lx, 14)}</text>`
      const tgt = l.self ? '↻ stays' : (l.back ? '↑ ' : '→ ') + clipPx(l.t.to, tgtW - 13, 11, { mono: true })
      s += `<text class="sm-to" text-anchor="end" x="${laneR}" y="${r1(l.wy - 5)}">${esc(tgt)}</text>`
      g += fail(l.t.fail, blk(xs.trans[l.k], s + gm(G, xs.trans[l.k], lx - 6, l.top + 6.5), hit(trunkX + 1, l.top - 1, laneR - trunkX + 3, l.h - 1, 4)))
    }
  }
  stats.sm++
  return wrapDia(`${svgOpen(W, H, o.label || 'State machine diagram')}${g}</svg>`, !!o.xs, 'sm')
}

// ---------- layered architecture ----------
export const LAYERS = [
  ['entry', 'Entry', 'APIs, screens and events coming in'],
  ['core', 'Core', 'modules that decide'],
  ['jobs', 'Jobs', 'queues, workers and schedulers that do the slow work'],
  ['data', 'Data', 'our own tables'],
  ['adapters', 'Ports', 'our interfaces to the outside, each with a fake'],
  ['outside', 'Outside', 'vendor services'],
]
export function archSvg(arch, o = {}) {
  if (!arch) return ''
  const xs = o.xs || new Map(), G = o.gaps
  const W = 1016, boxH = 54, gapX = 12, labW = 104 // the gutter holds the layer name and its sub-line, written level
  const rows = LAYERS.map(([k]) => arch[k] || [])
  const at = new Map()
  rows.forEach((ns, r) => ns.forEach((n, i) => at.set(n.id, { r, i, n: ns.length, node: n, T: [], B: [] })))
  const E = []
  for (const e of arch.edges || []) {
    const a = at.get(e.from), b = at.get(e.to)
    if (!a || !b || a === b) { stats.droppedEdges++; continue }
    E.push({ e, a, b, span: b.r - a.r })
  }
  // side rails for edges that skip a layer
  const frac = p => (p.i + 0.5) / p.n
  const rails = { L: [], R: [] }
  for (const x of E.filter(x => Math.abs(x.span) >= 2).sort((p, q) => Math.abs(p.span) - Math.abs(q.span))) {
    x.side = (frac(x.a) + frac(x.b)) / 2 < 0.5 ? 'L' : 'R'
    x.g1 = x.span > 0 ? x.a.r : x.a.r - 1
    x.g2 = x.span > 0 ? x.b.r - 1 : x.b.r
    const lo = Math.min(x.g1, x.g2), hi = Math.max(x.g1, x.g2), tr = rails[x.side]
    let t = 0
    while (tr[t] && tr[t].some(s => !(hi < s[0] || lo > s[1]))) t++
    ;(tr[t] ||= []).push([lo, hi])
    x.rt = t
  }
  const railL = labW + (rails.L.length ? rails.L.length * 9 + 8 : 4), railR = rails.R.length ? rails.R.length * 9 + 10 : 8
  for (const x of E) if (x.side) x.rx = x.side === 'L' ? railL - 7 - x.rt * 9 : W - railR + 7 + x.rt * 9
  // boxes
  const usable = W - railL - railR
  rows.forEach(ns => {
    const bw = Math.min(184, (usable - (ns.length - 1) * gapX) / Math.max(ns.length, 1))
    const x0 = railL + (usable - (ns.length * bw + (ns.length - 1) * gapX)) / 2
    ns.forEach((n, i) => { const p = at.get(n.id); p.x = x0 + i * (bw + gapX); p.w = bw; p.cx = p.x + bw / 2 })
  })
  // ports: spread the edge ends along the top and bottom of each box, ordered by where the other end is
  for (const x of E) {
    const sS = x.span >= 0 ? 'B' : 'T', tS = x.span > 0 ? 'T' : 'B'
    x.sS = sS; x.tS = tS
    x.a[sS].push({ x, end: 's', other: x.side ? x.rx : x.b.cx })
    x.b[tS].push({ x, end: 't', other: x.side ? x.rx : x.a.cx })
  }
  for (const p of at.values()) for (const side of ['T', 'B']) {
    const list = p[side].sort((u, v) => u.other - v.other)
    list.forEach((u, k) => { u.x[u.end + 'x'] = r1(p.x + (p.w * (k + 1)) / (list.length + 1) + (side === 'T' ? 3 : -3)) })
  }
  // horizontal segments, one track each inside its gutter
  const gut = LAYERS.map(() => [])
  for (const x of E) {
    const lw = x.e.label ? tw(x.e.label, 11, true) + 12 : 0
    const seg = (g, x1, x2, lab) => { const c = (x1 + x2) / 2, s = { g, lo: Math.min(x1, x2, lab ? c - lw / 2 : Infinity) - 8, hi: Math.max(x1, x2, lab ? c + lw / 2 : -Infinity) + 8, c, lab }; gut[g].push(s); return s }
    if (x.side) { x.s1 = seg(x.g1, x.sx, x.rx, true); x.s2 = seg(x.g2, x.rx, x.tx, false) }
    else x.s1 = seg(x.span === -1 ? x.b.r : x.a.r, x.sx, x.tx, true)
  }
  const gTracks = gut.map(segs => {
    const tr = []
    for (const s of segs.sort((p, q) => p.lo - q.lo)) {
      let t = 0
      while (tr[t] && tr[t].some(q => !(s.hi < q.lo || s.lo > q.hi))) t++
      ;(tr[t] ||= []).push(s)
      s.t = t
    }
    return tr.length
  })
  const gh = gTracks.map(n => (n ? 22 + n * 14 : 8) + 16)
  const ry = [12]
  for (let r = 1; r < LAYERS.length; r++) ry[r] = ry[r - 1] + boxH + gh[r - 1]
  const last = LAYERS.length - 1
  const H = ry[last] + boxH + (gTracks[last] ? gh[last] : 12)
  const ty = (g, t) => ry[g] + boxH + 24 + t * 14
  let bg = '', eg = '', lg = '', ng = ''
  LAYERS.forEach(([k, short, sub], r) => {
    const subL = wrapPx(sub, labW - 20, 11, { maxLines: 3 })
    const ly = ry[r] + (boxH - (14 + subL.length * 12)) / 2 + 11
    bg += `<rect class="ar-band" x="0" y="${ry[r] - 8}" width="${W}" height="${boxH + 16}" rx="12"/><text class="ar-layer" x="12" y="${r1(ly)}">${short}</text><text class="ar-sub" x="12" y="${r1(ly + 13)}">${tspans(subL, 12, 12)}</text>`
    for (const n of rows[r]) {
      const p = at.get(n.id)
      const l1 = wrapPx(n.label, p.w - 14, 12, { bold: true, maxLines: 2 })
      const l2 = n.note ? wrapPx(n.note, p.w - 14, 11, { maxLines: 3 - l1.length }) : []
      const th = l1.length * 14 + l2.length * 12, y0 = ry[r] + (boxH - th) / 2 + 11
      let s = `${node(`ar-box ar-${k}`, p.x, ry[r], p.w, boxH, 8, k !== 'outside')}<text class="ar-t" text-anchor="middle" x="${r1(p.cx)}" y="${r1(y0)}">${tspans(l1, r1(p.cx), 14)}</text>`
      if (l2.length) s += `<text class="ar-n" text-anchor="middle" x="${r1(p.cx)}" y="${r1(y0 + l1.length * 14 - 1)}">${tspans(l2, r1(p.cx), 12)}</text>`
      ng += blk(xs.get(n.id), s + gm(G, xs.get(n.id), p.x + p.w - 4, ry[r] + 1), hit(p.x, ry[r], p.w, boxH, 8))
    }
  })
  for (const x of E) {
    const sy = x.sS === 'B' ? ry[x.a.r] + boxH : ry[x.a.r], ey = x.tS === 'T' ? ry[x.b.r] : ry[x.b.r] + boxH
    const y1 = ty(x.s1.g, x.s1.t), y2 = x.side ? ty(x.s2.g, x.s2.t) : 0
    const dir = x.tS === 'T' ? 'd' : 'u', tip = ey + (dir === 'd' ? -2 : 2 + 2)
    const s0 = sy + (x.sS === 'B' ? 2 : 0)
    const pts = x.side
      ? [[x.sx, s0], [x.sx, y1], [x.rx, y1], [x.rx, y2], [x.tx, y2], [x.tx, tip]]
      : [[x.sx, s0], [x.sx, y1], [x.tx, y1], [x.tx, tip]]
    eg += fail(x.e.fail, `<path class="ar-edge${x.side ? ' ar-skip' : ''}" d="${rpath(pts)}"/>${ah(x.tx, tip, dir, 'ar-ah')}<circle class="sm-dot" cx="${x.sx}" cy="${r1(x.sS === 'B' ? sy + 4.5 : sy - 3)}" r="2.5"/>`)
    if (x.e.label) { const lw = tw(x.e.label, 11, true) + 8; lg += `<rect class="ar-elb" x="${r1(x.s1.c - lw / 2)}" y="${r1(y1 - 7)}" width="${r1(lw)}" height="14" rx="4"/><text class="ar-el" text-anchor="middle" x="${r1(x.s1.c)}" y="${r1(y1 + 3.5)}">${esc(x.e.label)}</text>` }
  }
  stats.arch++
  return wrapDia(`${svgOpen(W, H, o.label || 'Layered architecture diagram')}${bg}${eg}${ng}${lg}</svg>`, !!o.xs, 'arch')
}
