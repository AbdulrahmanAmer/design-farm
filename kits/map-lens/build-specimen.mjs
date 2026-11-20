// Builds specimen.html and wiring.svg from tokens.css + components.css + diagrams.next.mjs and REAL map content:
// markup cut from the built page (dist/index.html) and records read from data/ (read only). Nothing here is lorem.
// Run: node docs/engine-map/design-language-2/build-specimen.mjs [--tokens <file>] [--extra <css file>] [--fonts <google css2 query>] [--out <file>]
// then shoot the result with ?theme=light and ?theme=dark.
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath, pathToFileURL } from 'node:url'

const dir = path.dirname(fileURLToPath(import.meta.url))
const map = path.join(dir, '..')
const arg = (k, d) => { const i = process.argv.indexOf('--' + k); return i > 0 ? process.argv[i + 1] : d }
const read = f => fs.readFileSync(f, 'utf8')
const esc = s => String(s ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;')

// diagrams.next.mjs imports './text.mjs' (its place in lib/). Stage both in a scratch folder so the import resolves here too.
const stage = arg('stage', 'D:/Temp/dl2/stage')
fs.mkdirSync(stage, { recursive: true })
fs.copyFileSync(path.join(dir, 'diagrams.next.mjs'), path.join(stage, 'diagrams.next.mjs'))
fs.copyFileSync(path.join(map, 'lib', 'text.mjs'), path.join(stage, 'text.mjs'))
const { seqSvg, smSvg, archSvg, LAYERS } = await import(pathToFileURL(path.join(stage, 'diagrams.next.mjs')).href + '?t=' + Date.now())

// ---------- real markup, cut from the built page ----------
const page = read(path.join(map, 'dist', 'index.html'))
/** The whole element that starts at the first match of `open` (a string that begins with "<tag"). */
const cut = (open, from = 0, src = page) => {
  const s = src.indexOf(open, from)
  if (s < 0) throw new Error('not in the built page: ' + open)
  const tag = /^<([a-z0-9]+)/.exec(open)[1], re = new RegExp(`<${tag}\\b|</${tag}>`, 'g')
  re.lastIndex = s
  let depth = 0, m
  while ((m = re.exec(src))) { depth += m[0][1] === '/' ? -1 : 1; if (!depth) return src.slice(s, m.index + m[0].length) }
  throw new Error('unbalanced: ' + open)
}
const firstRows = (tableHtml, n) => { let i = tableHtml.indexOf('<tbody>') + 7, k = 0; while (k < n) { const e = tableHtml.indexOf('</tr>', i); if (e < 0) break; i = e + 5; k++ } return tableHtml.slice(0, i) + '</tbody></table>' }
const firstItems = (listHtml, n, tag = 'li') => { let i = listHtml.indexOf('>') + 1, k = 0; const close = `</${tag}>`; while (k < n) { const e = listHtml.indexOf(close, i); if (e < 0) break; i = e + close.length; k++ } return listHtml.slice(0, i) + listHtml.slice(listHtml.lastIndexOf('</')) }

const nav = cut('<nav>').replace('<a href="#overview">', '<a href="#overview" aria-current="page">')
const ovAt = page.indexOf('id="overview"')
const stamp = cut('<p class="stamp">', ovAt), lede = cut('<p class="lede">', ovAt), answer = cut('<a class="answer', ovAt), strip = cut('<div class="strip', ovAt)
const tiles = cut('<div class="tiles">'), verdict = cut('<div class="verdict')
const e1At = page.indexOf('<section class="view engine e1"')
const e1Head = cut('<div class="head">', e1At), e1Lede = cut('<p class="lede">', e1At), e1Tabs = cut('<div class="tabs"', e1At)
const gcardsAll = cut('<div class="gcards">', e1At)
const gcards = firstItems(gcardsAll, 3, 'a').replace(/<\/a><\/div>$/, '</a></div>')
const io = cut('<div class="io">', e1At)
const filter = cut('<div class="filter">'), evTable = firstRows(cut('<table', page.indexOf('<div class="filter">')), 7)
const steps = firstItems(cut('<ol class="steps">'), 3)
const warn = cut('<p class="warn"').replace(' hidden', '')
const lanes = cut('<div class="lanes">'), ebars = cut('<div class="ebars">'), heat = cut('<table class="mx heat"')

// ---------- real records, read from data/ ----------
const J = f => JSON.parse(read(path.join(map, 'data', f)))
const e1 = J('internals/E1-infrastructure.json')
const ramp = J('design/E1-infrastructure/lifecycle-ramp.json').design
const item = (name, meta, body, open) => `<details class="it"${open ? ' open' : ''}><summary><b>${esc(name)}</b>${meta ? `<span class="meta">${meta}</span>` : ''}</summary><div class="body">${body}</div></details>`
const comp = ramp.components[0], comp2 = ramp.components[1], algo = ramp.algorithms[0]
const interfaces = item(comp.name, '', `<p>${esc(comp.responsibility)}</p>${comp.dependsOn ? `<p class="note">Depends on: ${esc(comp.dependsOn)}</p>` : ''}<pre class="code">${esc(String(comp.port).split('\n').slice(0, 16).join('\n'))}</pre>`, true)
  + item(comp2.name, '', `<p>${esc(comp2.responsibility)}</p>`, false)
  + item(algo.name, `${algo.steps.length} steps`, `<ol class="algo">${algo.steps.slice(0, 4).map(s => `<li>${esc(typeof s === 'string' ? s : s.text || JSON.stringify(s))}</li>`).join('')}</ol>`, false)
const colLines = c => String(c).split(/,\s*(?![^()]*\))/).slice(0, 7)
const tbls = `<div class="tbls">${ramp.tables.slice(0, 3).map(t => `<div class="tbl"><h4>${esc(t.name)}</h4>${t.purpose ? `<p>${esc(t.purpose)}</p>` : ''}<ul>${colLines(t.columns).map(c => { const m = /^(\S+)\s*([\s\S]*)$/.exec(c.trim()); return `<li><code>${esc(m[1])}</code> ${esc(m[2])}</li>` }).join('')}</ul></div>`).join('')}</div>`
const loop = ramp.controlLoops[0]
const lp = `<article class="lp"><header><span class="no">01</span><b>${esc(loop.name)}</b><span class="chip e1">E1</span><span class="trg">Runs: ${esc(loop.period || '')}. A person acts: ${esc(loop.humanOnlyWhen || 'never')}.</span></header><div class="sda3"><div><i>Senses</i>${esc(loop.sense)}</div><div><i>Decides</i>${esc(loop.decide)}</div><div><i>Acts</i>${esc(loop.act)}</div></div></article>`
const sm = ramp.stateMachines.find(s => s.name === 'Rest episode') || ramp.stateMachines[1]
const smFig = smSvg(sm, { label: sm.name + ' state machine' })
const seqSteps = e1.sequence.steps.slice(0, 8)
const seqFig = seqSvg(e1.sequence.actors, seqSteps, { label: e1.sequence.title, engineLanes: true })
const archFig = archSvg(e1.arch, { label: 'Infrastructure engine in six layers' })
const defs = `<dl class="defs">${ramp.events.slice(0, 3).map(ev => `<div><dt>${esc(ev.name)}<span>${esc(ev.direction)}</span></dt><dd>${esc(ev.when)}</dd></div>`).join('')}</dl>`

// ---------- the wiring picture, hand-drawn in the language: isometric slabs (ref 014) ----------
// Engines are slabs standing on the kernel slab. A slab is a card seen from above: light top, the engine colour on its edge.
// 2:1 projection so every line lands on whole or half pixels. x runs down-right, y runs down-left, z is up.
function wiring() {
  const A = 28, B = 14, ox = 484, oy = 6
  const r = n => Math.round(n * 10) / 10
  const P = (x, y, z = 0) => [r(ox + (x - y) * A), r(oy + (x + y) * B - z)]
  const pt = a => a.join(' ')
  const poly = (cls, pts) => `<path class="${cls}" d="M${pts.map(pt).join('L')}z"/>`
  const seg = (cls, a, b) => `<path class="${cls}" d="M${pt(a)}L${pt(b)}"/>`
  const slab = ({ cx, cy, w, d, h, z = 0, cls, hid = true, sides = true }) => {
    const x0 = cx - w / 2, x1 = cx + w / 2, y0 = cy - d / 2, y1 = cy + d / 2, t = z + h
    return `<g class="${cls}">${sides ? poly('iso-l', [P(x0, y1, t), P(x1, y1, t), P(x1, y1, z), P(x0, y1, z)]) + poly('iso-r', [P(x1, y0, t), P(x1, y1, t), P(x1, y1, z), P(x1, y0, z)]) : ''}${poly('iso-top', [P(x0, y0, t), P(x1, y0, t), P(x1, y1, t), P(x0, y1, t)])}${hid ? seg('iso-hid', P(x0, y0, z), P(x1, y0, z)) + seg('iso-hid', P(x0, y0, z), P(x0, y1, z)) + seg('iso-hid', P(x0, y0, z), P(x0, y0, t)) : ''}</g>`
  }
  const chev = (tip, from, cls) => { const dx = tip[0] - from[0], dy = tip[1] - from[1], L = Math.hypot(dx, dy), ux = dx / L, uy = dy / L, bx = tip[0] - ux * 7, by = tip[1] - uy * 7; return `<path class="ah${cls}" d="M${r(bx - uy * 4.2)} ${r(by + ux * 4.2)}L${pt(tip)}L${r(bx + uy * 4.2)} ${r(by - ux * 4.2)}"/>` }
  const wire = (a, b, { both = false, cls = '' } = {}) => { const pa = P(...a), pb = P(...b); return `${seg('w' + cls, pa, pb)}${chev(pb, pa, cls)}${both ? chev(pa, pb, cls) : ''}` }
  // a wire is named at a dot on it; the second line is what comes back
  const label = (at, lines, { dx = 0, dy = 0, anchor = 'start', cls = '' } = {}) => { const p = P(...at); return `<circle class="iso-dot${cls}" cx="${p[0]}" cy="${p[1]}" r="3"/>${lines.map((t, i) => `<text class="${i ? 'iso-s' : 'iso-m'}${cls}" x="${r(p[0] + dx)}" y="${r(p[1] + dy + i * 14)}" text-anchor="${anchor}">${esc(t)}</text>`).join('')}` }
  const words = (at, z, lines) => { const p = P(at[0], at[1], z); return lines.map(([cls, t], i) => `<text class="${cls}" x="${p[0]}" y="${r(p[1] + i * 16 - (lines.length - 1) * 8 + 5)}" text-anchor="middle">${esc(t)}</text>`).join('') }
  // an outside service is named beside its slab, joined by a dotted leader (ref 014)
  const call = (at, to, lines, anchor) => { const p = P(...at), q = [p[0] + to[0], p[1] + to[1]]; return `${seg('iso-lead', p, q)}<circle class="iso-dot" cx="${p[0]}" cy="${p[1]}" r="3"/>${lines.map((t, i) => `<text class="${i ? 'iso-s' : 'iso-m'}" x="${r(q[0] + (anchor === 'end' ? -7 : 7))}" y="${r(q[1] + 4 + i * 15)}" text-anchor="${anchor}">${esc(t)}</text>`).join('')}` }
  const S = 3.6, H = 12, ROW = 5.2, E1Y = 12.2, X3 = 2.6, X2 = 9.2, X4 = 15.8, PW = 18.4, PY0 = 2.6, PY1 = 15.4
  const eng = [['e3', X3, ROW, 'E3', 'Lead intelligence'], ['e2', X2, ROW, 'E2', 'Sending'], ['e4', X4, ROW, 'E4', 'Channels and identity'], ['e1', X2, E1Y, 'E1', 'Infrastructure']]
  const EB = -0.6, EF = 18, EL = X2 - 2.1, ER = X2 + 2.1 // outside slabs: back row, front row, left and right of the E2 column
  const lo = ROW - S / 2, hi = ROW + S / 2
  let g = ''
  // the kernel: the slab everything stands on
  g += `<g id="kernel">${slab({ cx: PW / 2, cy: (PY0 + PY1) / 2, w: PW, d: PY1 - PY0, h: 18, z: -18, cls: 'iso-bus e0', hid: false })}${words([3.2, 11.6], 0, [['iso-t', 'Shared kernel'], ['iso-s', 'tenancy and auth, secrets vault,'], ['iso-s', 'compliance and suppression']])}${words([15.3, 11.6], 0, [['iso-s', 'event outbox and API, dashboard'], ['iso-s', 'and billing, admin console,'], ['iso-s', 'observability, test harness']])}</g>`
  // outside services: dashed outlines level with the kernel top, off its edge
  g += `<g id="outside">${[[EL, EB], [ER, EB], [EL, EF], [ER, EF]].map(([cx, cy]) => slab({ cx, cy, w: 3.4, d: 2.4, h: 0, cls: 'iso-ext', hid: false, sides: false })).join('')}</g>`
  // wires lie on the kernel top. An end that meets the back of a slab stops short of it, where the slab would hide it.
  g += `<g id="wires">`
  g += wire([X3 + S / 2 + 0.12, ROW], [X2 - S / 2 - 0.6, ROW], { both: true }) + wire([X2 + S / 2 + 0.12, ROW], [X4 - S / 2 - 0.6, ROW], { both: true })
  g += wire([X2 - 0.8, E1Y - S / 2 - 0.55], [X2 - 0.8, hi + 0.12]) + wire([X2 + 0.8, hi], [X2 + 0.8, E1Y - S / 2 - 0.6], { cls: ' fail' })
  g += wire([X2 - 0.9, EB + 1.25], [X2 - 0.9, lo - 0.6], { both: true }) + wire([X2 + 0.9, EB + 1.25], [X2 + 0.9, lo - 0.6], { both: true })
  g += wire([X2 - 0.9, E1Y + S / 2], [X2 - 0.9, EF - 1.25]) + wire([X2 + 0.9, EF - 1.2], [X2 + 0.9, E1Y + S / 2 + 0.12])
  g += `</g><g id="engines">`
  for (const [cls, cx, cy, code, name] of [...eng].sort((a, b) => a[1] + a[2] - b[1] - b[2])) g += slab({ cx, cy, w: S, d: S, h: H, cls: 'iso-eng ' + cls }) + words([cx, cy], H, [['iso-s', code], ['iso-t', name]])
  g += `</g><g id="labels">`
  g += label([(X3 + X2) / 2 - 0.2, ROW], ['verified leads', 'replies, bounces'], { dx: 9, dy: -20 })
  g += label([(X2 + X4) / 2 - 0.2, ROW], ['social steps', 'done, replies'], { dx: 9, dy: -20 })
  g += label([X2 - 0.8, 9.3], ['sendable inboxes, caps'], { dx: -9, dy: 4, anchor: 'end' }) + label([X2 + 0.8, 9.3], ['bounce, complaint, breaker'], { dx: 9, dy: 13, cls: ' fail' })
  g += call([EL - 1.7, EB - 1.2], [-58, -8], ["Recipients' mailboxes", 'mail out, replies and bounces in'], 'end')
  g += call([ER + 1.7, EB], [8, 44], ['Client CRM, webhooks,', 'booking links, form intake'], 'start')
  g += call([EL - 1.7, EF + 0.6], [-38, 78], ['Registrar, Cloudflare DNS,', 'Google and Microsoft admin APIs'], 'start')
  g += call([ER + 1.7, EF + 1.2], [22, 40], ['Postmaster Tools, DMARC reports,', 'blocklists, seed placement tests'], 'start')
  g += call([PW, PY1 - 0.8], [56, 46], ['Every engine stands on the kernel:', 'tenant id, secrets, suppression gate, audit'], 'start')
  g += `</g>`
  return `<svg class="isowire" viewBox="0 0 1016 540" width="1016" height="540" role="img" aria-labelledby="wt"><title id="wt">Wiring of the four engines, the kernel they stand on and the outside services</title>${g}</svg>`
}
const wiringSvg = wiring()
// the standalone file carries fallbacks for every token it reads, so it also opens on its own
const standalone = `<style>
.isowire text{font-family:Geist,"Segoe UI",system-ui,sans-serif}
.e0{--c:var(--e0,#4b5c6b)}.e1{--c:var(--e1,#0a7d72)}.e2{--c:var(--e2,#3d4fe0)}.e3{--c:var(--e3,#b45309)}.e4{--c:var(--e4,#b02a86)}
.iso-top{fill:var(--node,#fff);stroke:var(--node-edge,#cfcedb);stroke-width:1;stroke-linejoin:round}
.iso-l{fill:var(--c)}.iso-r{fill:var(--c);opacity:.72}
.iso-hid,.iso-lead{fill:none;stroke:var(--line-strong,#7f7d9c);stroke-width:1;stroke-dasharray:1.5 3.5;stroke-linecap:round}
.iso-bus .iso-top{fill:var(--bus-top,#e6e9ee);stroke:none}
.iso-ext .iso-top{fill:none;stroke:var(--line-strong,#7f7d9c);stroke-width:1.25;stroke-dasharray:5 4;opacity:1}
.iso-t{font:600 15px Urbanist,"Segoe UI",sans-serif;fill:var(--ink,#15153b)}.iso-s{font-size:11px;fill:var(--muted,#545470)}
.iso-m{font-size:11px;font-weight:500;fill:var(--ink,#15153b);paint-order:stroke;stroke:var(--surface,#fff);stroke-width:4px;stroke-linejoin:round}
.w,.ah{fill:none;stroke:var(--wire,#4b5c6b);stroke-width:1.75;stroke-linecap:round;stroke-linejoin:round}
.w.fail,.ah.fail{stroke:var(--gap,#c02a1c)}.w.fail{stroke-dasharray:5 4}
.iso-dot{fill:var(--wire,#4b5c6b)}.iso-dot.fail,.iso-m.fail{fill:var(--gap,#c02a1c)}
</style>`
fs.writeFileSync(path.join(dir, 'wiring.svg'), wiringSvg.replace('<svg ', '<svg xmlns="http://www.w3.org/2000/svg" ').replace(' width="1016" height="540"', '').replace('</title>', '</title>' + standalone) + '\n')

// ---------- the page ----------
const tokensFile = arg('tokens', path.join(dir, 'tokens.css')), extra = arg('extra', '')
const fonts = arg('fonts', 'family=Urbanist:wght@500;600;700&family=Geist:wght@400;500;600&family=Geist+Mono:wght@400;500;600')
const sub = (t, body) => `<div class="sub"><h3>${t}</h3>${body}</div>`
const html = `<!doctype html>
<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover">
<title>Outreach Engine Map: design language 2 specimen</title>
<script>(function(){var t=new URLSearchParams(location.search).get('theme');if(t)document.documentElement.setAttribute('data-theme',t);if(/[?&]shot=1/.test(location.search))document.documentElement.classList.add('shot')})();</script>
<link rel="stylesheet" href="https://fonts.googleapis.com/css2?${fonts}&display=swap">
<style>
${read(tokensFile)}
${read(path.join(dir, 'components.css'))}
${extra ? read(extra) : ''}
/* specimen only: the floating panel is shown in the flow */
.xp.demo{position:relative;left:auto;top:auto;pointer-events:auto;margin-top:8px}
.row{display:flex;flex-wrap:wrap;gap:8px;align-items:center}
/* a full-page screenshot is one tall viewport: let the wall span the page and repeat the swirl every 1080px */
html.shot body{position:relative}html.shot body::before,html.shot body::after{position:absolute}
html.shot body::after{-webkit-mask-size:100% 1080px;mask-size:100% 1080px;-webkit-mask-repeat:repeat-y;mask-repeat:repeat-y}
</style></head><body>
${nav}
<div class="wrap">
<section class="view" id="overview" style="border-top:0">
  ${stamp}
  <h1>Outreach Engine Map</h1>
  ${lede}
  ${answer}
  ${strip}
  ${sub('What is drawn in this map', tiles)}
  ${verdict}
</section>
<section class="view" id="wiring">
  <h2>How the engines connect</h2>
  <p>Sending sits in the middle. Leads come in from E3, sendable inboxes come up from E1, social steps go out to E4. Every engine stands on the shared kernel for tenant isolation, secrets, the suppression gate and the audit trail. Dashed slabs are outside services, each behind an adapter with a fake.</p>
  <div class="dia">${wiringSvg}</div>
  <p class="dkey"><span><i class="k-eng e2"></i>engine, the edge is its colour</span><span><i class="k-out"></i>outside service</span><span><i class="k-wire"></i>what flows, named at its dot</span><span><i class="k-fail"></i>failure path</span></p>
</section>
<section class="view engine e1" id="e1">
  ${e1Head}
  ${e1Lede}
  ${e1Tabs.replace('<a role="tab" href="#e1-flow"', '<a role="tab" href="#e1-flow"').replace(/<\/div>$/, '<a role="tab" href="#x" aria-selected="false">Flows<span>23</span></a><a role="tab" href="#x" aria-selected="false">States<span>8</span></a></div>')}
  <div data-panel>
  ${sub('Module groups (5)', gcards)}
  ${sub('Runs alone', io)}
  ${sub('The engine in six layers', `<p class="note">A request enters at the top. Core modules decide, jobs do the slow work, state lands in our own tables, and every outside service is reached through a port that also has a fake.</p><figure>${archFig}<figcaption class="legend">${LAYERS.map(([, s, t]) => `<span><b>${s}</b> ${esc(t)}</span>`).join('')}</figcaption></figure>`)}
  ${sub(esc(e1.sequence.title), `<figure>${seqFig}<figcaption>The first ${seqSteps.length} of ${e1.sequence.steps.length} steps. Read down the left column. Each row is one step, and the arrow shows who calls whom.</figcaption></figure>`)}
  ${sub(esc(sm.name) + ', as a state machine', `<figure>${smFig}</figure>`)}
  ${sub('Interfaces and algorithms', `<div class="tools"><p class="note">Each component with its responsibility and its TypeScript port. The port is the contract a developer codes against.</p><button type="button" class="btn">Open all</button></div>${interfaces}`)}
  ${sub('Tables (3 of ' + ramp.tables.length + ')', tbls)}
  ${sub('A control loop: what it senses, how it decides, what it does', lp)}
  </div>
</section>
<section class="view" id="events">
  <h2>Events</h2>
  ${filter.replace('aria-pressed="false">E1<', 'aria-pressed="true">E1<')}
  <div class="scroll">${evTable}</div>
  ${sub('Who produces for whom', `<div class="scroll">${heat}</div>`)}
  ${sub('Events as definition rows', defs)}
</section>
<section class="view" id="work">
  <h2>Work</h2>
  ${warn}
  ${sub('Work packages by engine and size', ebars)}
  ${sub('Bring-up order', steps)}
  ${sub('Build-order lanes', `<div class="scroll">${lanes}</div>`)}
  ${sub('Tags, chips and the floating panel', `<p class="row"><span class="tag st-specified">happy path</span><span class="tag st-researched">recovery path</span><span class="tag st-gap">failure path</span><span class="chip">ConsumerRuntime</span><span class="chip e1">E1</span><span class="chip e2">E2</span><span class="chip e3">E3</span><span class="chip e4">E4</span><span class="chip e0">Kernel</span><span class="need need-design">design</span><span class="need need-experiment">experiment</span><span class="need need-legal">legal</span><span class="sz sz-S">S</span><span class="sz sz-M">M</span><span class="sz sz-L">L</span></p>
  <div class="xp pin demo"><div class="xp-h"><span class="xp-k">Component</span><b class="xp-t">${esc(comp.name)}</b><button type="button" class="xp-x">Close</button></div><div class="xp-b"><dl><dt>Does</dt><dd>${esc(String(comp.responsibility).split('. ')[0])}.</dd><dt>Depends on</dt><dd>${esc(String(comp.dependsOn || '').split('. ')[0])}</dd></dl></div><div class="xp-f"><button type="button" class="btn xp-more">More: how it works</button></div></div>`)}
</section>
<footer><p class="note">Specimen of design language 2. Every block above is cut from the built map or read from its data files.</p></footer>
</div>
<script>if(/[?&]wide=1/.test(location.search))document.body.insertAdjacentHTML('beforeend','<div style="width:600px;min-width:600px;height:1px"></div>');if(/[?&]probe=1/.test(location.search))addEventListener('load',function(){var d=document.documentElement,p=document.createElement('div');p.id='probe';p.style.cssText='position:absolute;left:0;top:0;height:1px;width:'+d.scrollWidth+'px';p.setAttribute('data-inner',innerWidth);document.body.appendChild(p)})</script>
</body></html>
`
const out = arg('out', path.join(dir, 'specimen.html'))
fs.writeFileSync(out, html)
console.log('wrote', out, (html.length / 1024).toFixed(0) + ' KB')
