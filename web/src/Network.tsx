import { useState, useRef, useMemo } from 'react'
import { forceSimulation, forceCollide, forceLink, forceX, forceY, scaleLinear, extent } from 'd3'
import { Plus, Minus, Download } from 'lucide-react'
import {
  data,
  doc,
  docs,
  pairs,
  param,
  t,
  url,
  patch,
  groups,
  label,
  members,
  key,
  inside,
  usable,
  pos,
  colors,
  families,
  pairUrl,
  cellUrl,
  readUrl,
  fmt,
  ratio,
  svg,
  script,
  search,
  matches,
  type Row,
  type Pair,
} from './core'
import { Heading, Section, Reset, Select, Switch, OptionDoc, Export, Empty, Legend, Tag } from './ui'

function disjoint(edges: Pair[], name: string) {
  const map = new Map<string, string[]>(),
    owner = new Map<string, string>()
  for (const p of edges) {
    const [a, b] = doc[p.a].latin === name ? [p.a, p.b] : [p.b, p.a]
    map.set(a, [...(map.get(a) || []), b])
  }
  function add(x: string, seen: Set<string>): boolean {
    for (const y of map.get(x) || []) {
      if (seen.has(y)) continue
      seen.add(y)
      if (!owner.has(y) || add(owner.get(y)!, seen)) {
        owner.set(y, x)
        return true
      }
    }
    return false
  }
  for (const x of map.keys()) add(x, new Set())
  return owner.size
}
type Point = { x: number; y: number; id: string }
const W = 940,
  H = 640
function layout(view: string) {
  const sig = view === 'signatures',
    pca = view === 'PC',
    map = pca || view === 'MDS'
  const names = sig ? groups() : docs.filter((d) => !map || d.eligible).map((d) => d.id)
  const nodes = names.map((id, i) => ({
    id,
    x: W / 2 + 330 * Math.cos(i * 2.4) * Math.sqrt(i / names.length),
    y: H / 2 + 240 * Math.sin(i * 2.4) * Math.sqrt(i / names.length),
  }))
  if (map) {
    const x = scaleLinear()
      .domain(extent(nodes, (n) => doc[n.id][view + '1']) as [number, number])
      .range([62, W - 60])
    const y = scaleLinear()
      .domain(extent(nodes, (n) => doc[n.id][view + '2']) as [number, number])
      .range([H - 62, 58])
    nodes.forEach((n) => {
      n.x = x(doc[n.id][view + '1'])
      n.y = y(doc[n.id][view + '2'])
    })
    return { nodes, origin: [x(0), y(0)] }
  }
  const links = pairs
    .filter(pos)
    .map((p) => ({ source: sig ? doc[p.a].latin : p.a, target: sig ? doc[p.b].latin : p.b }))
    .filter((l) => l.source !== l.target)
  const sim = forceSimulation(nodes)
    .force('x', forceX(W / 2).strength(0.042))
    .force('y', forceY(H / 2).strength(0.08))
    .force(
      'link',
      forceLink<Point, any>(links)
        .id((n) => n.id)
        .distance(sig ? 200 : 125)
        .strength(0.08),
    )
    .force('collide', forceCollide(sig ? 83 : 48).iterations(4))
    .stop()
  sim.tick(340)
  const sx = scaleLinear()
    .domain(extent(nodes, (n) => n.x) as [number, number])
    .range(sig ? [105, W - 105] : [48, W - 48])
  const sy = scaleLinear()
    .domain(extent(nodes, (n) => n.y) as [number, number])
    .range([66, H - 48])
  nodes.forEach((n) => {
    n.x = sx(n.x)
    n.y = sy(n.y)
  })
  return { nodes, origin: [0, 0] }
}
export function Network() {
  const view = ['PC', 'MDS', 'signatures'].includes(param('view')) ? param('view') : 'articles'
  const sig = view === 'signatures',
    map = ['PC', 'MDS'].includes(view),
    pick = param('node')
  const tier = param('tier', 'both'),
    rel = param('rel'),
    scr = param('scr'),
    orig = param('orig'),
    min = +param('min'),
    topic = param('topic'),
    family = param('family'),
    who = param('who'),
    which = param('which')
  const [move, M] = useState<Record<string, Point>>({}),
    [query, Q] = useState('')
  const [hover, over] = useState('')
  const drag = useRef<Row | null>(null),
    root = useRef<SVGSVGElement>(null)
  const { nodes, origin } = useMemo(() => layout(view), [view])
  const points = Object.fromEntries(nodes.map((n) => [n.id, (!map && move[n.id]) || n]))
  const z = Math.min(5, Math.max(0.6, Number(param('z', '1')) || 1)),
    x = Number(param('x')) || 0,
    y = Number(param('y')) || 0
  const focus = hover || pick
  const filtered = pairs.filter((p) => {
    const a = doc[p.a],
      b = doc[p.b]
    return (
      usable(p) &&
      (!rel || (a.latin === b.latin) === (rel === 'same')) &&
      (!scr || p.same_script === (scr === 'same')) &&
      (!orig || [a.script, b.script].includes(orig)) &&
      Math.min(a.tokens, b.tokens) >= min &&
      (!topic || p.content_top_decile === (topic === 'high')) &&
      (!family || p.support.includes(family)) &&
      (!who || [a.latin, b.latin].includes(who)) &&
      (!which || [a.id, b.id].includes(which))
    )
  })
  const grouped: Record<string, { a: string; b: string; list: Pair[] }> = {}
  filtered.forEach((p) => {
    const a = sig ? doc[p.a].latin : p.a,
      b = sig ? doc[p.b].latin : p.b
    ;(grouped[key(a, b)] ??= { a, b, list: [] }).list.push(p)
  })
  const edges = Object.values(grouped)
    .map(({ a, b, list }) => {
      const ps = list.filter((p) => pos(p) && (tier === 'both' || p.decision === 'priority'))
      return {
        a,
        b,
        n: list.length,
        ps,
        active: !focus || focus === a || focus === b,
        priority: ps.some((p) => p.decision === 'priority'),
        href: sig ? cellUrl(a, b) : pairUrl(a, b),
      }
    })
    .filter((e) => e.ps.length)
  const near = edges.filter((e) => e.active),
    visible = new Set(near.flatMap((e) => [e.a, e.b]))
  const selected = nodes.find((n) => n.id === pick)
  const info = selected && (sig ? members(pick) : [doc[pick]])
  const options = { '': t('Sve', 'All') }
  const reset = () => {
    M({})
    Q('')
    over('')
    location.hash = url('network', { view })
  }
  const select = (id: string) => {
    over('')
    Q('')
    patch({ node: id === pick ? null : id })
  }
  function down(e: React.PointerEvent<SVGSVGElement>) {
    const el = (e.target as Element).closest('[data-node]')
    if ((e.target as Element).closest('a')) return
    const id = el?.getAttribute('data-node')
    e.currentTarget.setPointerCapture(e.pointerId)
    drag.current = {
      id,
      x: e.clientX,
      y: e.clientY,
      baseX: id ? points[id].x : x,
      baseY: id ? points[id].y : y,
      ratio: W / e.currentTarget.getBoundingClientRect().width,
    }
  }
  function moving(e: React.PointerEvent<SVGSVGElement>) {
    const d = drag.current
    if (!d) return
    const dx = (e.clientX - d.x) * d.ratio,
      dy = (e.clientY - d.y) * d.ratio
    if (Math.abs(dx) + Math.abs(dy) < 4) return
    d.moved = true
    if (d.id) {
      if (!map) M({ ...move, [d.id]: { id: d.id, x: d.baseX + dx / z, y: d.baseY + dy / z } })
    } else patch({ x: Math.round(d.baseX + dx), y: Math.round(d.baseY + dy) }, true)
  }
  function keyPan(e: React.KeyboardEvent) {
    const offset: Row = { ArrowUp: [0, 48], ArrowDown: [0, -48], ArrowLeft: [48, 0], ArrowRight: [-48] }
    if (offset[e.key]) {
      e.preventDefault()
      patch({ x: x + offset[e.key][0], y: y + offset[e.key][1] }, true)
    }
  }
  const table = edges.map((e) => ({
    a: e.a,
    b: e.b,
    nominated: e.ps.length,
    usable: e.n,
    articles: new Set(e.ps.flatMap((p) => [p.a, p.b])).size,
    disjoint: sig && e.a !== e.b ? disjoint(e.ps, e.a) : null,
    priority: e.ps.filter((p) => p.decision === 'priority').length,
  }))
  const mapRows = nodes.map((n) => ({
    id: n.id,
    script: doc[n.id]?.script,
    [view + '1']: doc[n.id]?.[view + '1'],
    [view + '2']: doc[n.id]?.[view + '2'],
  }))
  return (
    <>
      <Heading
        title={map ? t('Stilska mapa', 'Style map') : t('Mreža veza', 'Relationship network')}
        actions={
          <>
            <Reset onClick={reset} />
            <Export name="network" rows={map ? mapRows : table} />
            <button className="small" onClick={() => svg('network')}>
              <Download /> SVG
            </button>
          </>
        }
      >
        {map
          ? t(
              '41 članak. PCA prikazuje standardizovane odlike, MDS projekciju udaljenosti. Dve ose gube informacije i ne pružaju nezavisnu potvrdu.',
              '41 articles. PCA projects standardized features and MDS projects distances. Two axes discard information and supply no independent confirmation.',
            )
          : t(
              'Linije prate nominacije. Razmak čvorova služi čitljivosti. Putanja kroz mrežu ne dokazuje zajedničko autorstvo.',
              'Lines trace nominations. Node spacing serves legibility. Paths through the graph cannot establish shared authorship.',
            )}
      </Heading>
      <div className="bar">
        <Switch
          value={view}
          options={{
            articles: t('Članci', 'Articles'),
            signatures: t('Potpisi', 'Signatures'),
            PC: 'PCA',
            MDS: 'MDS',
          }}
          onChange={(v) => {
            M({})
            Q('')
            over('')
            patch({ view: v, node: null, z: null, x: null, y: null })
          }}
        />
        {!map && (
          <Switch
            value={tier}
            options={{
              both: t('Oba nivoa', 'Both tiers'),
              priority: t('Prioritetne', 'Priority only'),
            }}
            onChange={(tier) => patch({ tier })}
          />
        )}
      </div>
      {!map && (
        <details
          className="filters"
          open={!!(rel || scr || orig || min || topic || family || who || which)}
        >
          <summary>
            {t('Filteri veza', 'Filter links')} · {edges.length} / {filtered.length}{' '}
            {t('linija / upotrebljivih parova', 'links / usable pairs')}
          </summary>
          <div className="controls">
            <Select
              title={t('Potpisi', 'Signatures')}
              value={rel}
              options={{ ...options, same: t('Isti', 'Same'), cross: t('Različiti', 'Different') }}
              onChange={(rel) => patch({ rel })}
            />
            <Select
              title={t('Pisma', 'Scripts')}
              value={scr}
              options={{ ...options, same: t('Isto', 'Same'), cross: t('Različita', 'Different') }}
              onChange={(scr) => patch({ scr })}
            />
            <Select
              title={t('Bar jedan na pismu', 'At least one in')}
              value={orig}
              options={{ ...options, Latin: script('Latin'), Cyrillic: script('Cyrillic') }}
              onChange={(orig) => patch({ orig })}
            />
            <Select
              title={t('Najmanje tokena', 'Min. tokens')}
              value={String(min)}
              options={{ '0': '500', '750': '750', '1000': '1 000', '1500': '1 500' }}
              onChange={(min) => patch({ min })}
            />
            <Select
              title={t('Sadržaj', 'Content')}
              value={topic}
              options={{
                ...options,
                high: t('Najbližih 10%', 'Closest 10%'),
                low: t('Ostali', 'Others'),
              }}
              onChange={(topic) => patch({ topic })}
            />
            <Select
              title={t('Podrška', 'Supporting family')}
              value={family}
              options={{ ...options, ...families() }}
              onChange={(family) => patch({ family })}
            />
            <Select
              title={t('Potpis', 'Signature')}
              value={who}
              options={['', ...groups()]}
              onChange={(who) => patch({ who })}
            />
            <OptionDoc
              title={t('Članak', 'Article')}
              value={which}
              empty={t('Svi', 'All')}
              set={(which) => patch({ which })}
            />
          </div>
        </details>
      )}
      <div className="matrixLayout graph">
        <div>
          <div className="bar">
            {map ? (
              <div>
                ● {script('Latin')}　◆ {script('Cyrillic')}
              </div>
            ) : (
              <Legend />
            )}
            <div className="actions">
              <button aria-label={t('Umanji', 'Zoom out')} onClick={() => patch({ z: z / 1.25 })}>
                <Minus />
              </button>
              {Math.round(z * 100)}%
              <button aria-label={t('Uvećaj', 'Zoom in')} onClick={() => patch({ z: z * 1.25 })}>
                <Plus />
              </button>
            </div>
          </div>
          <svg
            id="network"
            ref={root}
            viewBox={'0 0 ' + W + ' ' + H}
            role="group"
            aria-label={view}
            tabIndex={0}
            onKeyDown={keyPan}
            onPointerDown={down}
            onPointerMove={moving}
            onPointerUp={() => {
              const d = drag.current
              drag.current = null
              if (d && !d.moved) select(d.id || '')
            }}
            onPointerCancel={() => (drag.current = null)}
            onPointerLeave={() => over('')}
          >
            <g
              transform={
                'translate(' +
                (W / 2 + x) +
                ' ' +
                (H / 2 + y) +
                ') scale(' +
                z +
                ') translate(' +
                -W / 2 +
                ' ' +
                -H / 2 +
                ')'
              }
            >
              {map ? (
                <g stroke="#c3bcae">
                  <path d={'M' + origin[0] + ',28V600M32,' + origin[1] + 'H915'} />
                  <text x={888} y={origin[1] - 8} stroke="none">
                    {view}1
                  </text>
                  <text x={origin[0] + 5} y={24} stroke="none">
                    {view}2
                  </text>
                </g>
              ) : (
                edges.map((e) => {
                  const a = points[e.a],
                    b = points[e.b],
                    line =
                      'M' +
                      a.x +
                      ',' +
                      a.y +
                      (a === b ? 'c -65,-67 65,-67 0,0' : 'L' + b.x + ',' + b.y),
                    text = e.a + ' × ' + e.b + ' · ' + e.ps.length + ' / ' + e.n
                  return (
                    <a
                      key={text}
                      href={e.href}
                      aria-label={text}
                      style={{ opacity: e.active ? 1 : 0.1 }}
                    >
                      <title>{text}</title>
                      <path d={line} stroke="transparent" strokeWidth={15} fill="none" />
                      <path
                        d={line}
                        fill="none"
                        stroke={e.priority ? colors.priority : colors.secondary}
                        strokeDasharray={e.priority ? '' : '6 4'}
                        strokeWidth={e.priority ? 3 : 2}
                      />
                    </a>
                  )
                })
              )}
              {nodes.map(({ id }) => {
                const { x, y } = points[id],
                  active = map ? !focus || focus === id : visible.has(id) || focus === id
                const highlight = id === focus,
                  clr = map && doc[id].script === 'Cyrillic',
                  name = sig ? label(id) : id
                return (
                  <g
                    key={id}
                    data-node={id}
                    role="button"
                    aria-label={name}
                    aria-pressed={pick === id}
                    tabIndex={0}
                    transform={'translate(' + x + ' ' + y + ')'}
                    opacity={active ? 1 : focus ? 0.23 : 0.58}
                    onMouseEnter={() => !drag.current && over(id)}
                    onMouseLeave={() => over('')}
                    onKeyDown={(e) => {
                      if (['Enter', ' '].includes(e.key)) {
                        e.preventDefault()
                        select(id)
                      }
                    }}
                  >
                    <title>{sig ? name : id + ' · ' + doc[id].title}</title>
                    <circle r={18} fill="transparent" />
                    <circle
                      r={highlight ? 12 : map ? 7 : 9}
                      stroke="#fcf9ef"
                      strokeWidth="2"
                      fill={highlight || clr ? colors.priority : map ? colors.secondary : '#282a27'}
                      transform={clr ? 'scale(0)' : ''}
                    />
                    {clr && <path d="M0 -9L9 0L0 9L-9 0Z" fill={colors.priority} stroke="#fff" />}
                    {(!map || highlight || z > 1.6) && (
                      <text
                        y={map ? -14 : 27}
                        fontSize={map ? 14 / z + 5 : 17}
                        textAnchor="middle"
                        fontWeight={highlight ? 750 : 600}
                        stroke="#faf7ee"
                        paintOrder="stroke"
                        strokeWidth={5}
                      >
                        {name}
                      </text>
                    )}
                  </g>
                )
              })}
            </g>
          </svg>
          <p className="caption">
            {map
              ? t(
                  'Izaberite tačku za koordinate. Uvećanjem se vide oznake.',
                  'Select a point for coordinates. Zoom to reveal labels.',
                )
              : t(
                  'Izaberite čvor za susede ili liniju za poređenje. Prevucite čvor ili pozadinu. Strelice pomeraju prikaz. Isprekidane veze su sekundarne.',
                  'Select a node for neighbors or a line to compare. Drag nodes or background. Arrow keys pan. Dashed lines show secondary links.',
                )}
          </p>
        </div>
        <aside className="rail">
          <input
            type="search"
            aria-label={t('Pronađi čvor', 'Find node')}
            value={query}
            placeholder={t('Pronađi čvor…', 'Find a node…')}
            onChange={(e) => Q(e.target.value)}
          />
          {query && (
            <div className="nodeList">
              {nodes
                .filter((n) => (sig ? search(label(n.id), query) : matches(doc[n.id], query)))
                .map((n) => (
                  <button key={n.id} onClick={() => select(n.id)}>
                    {label(n.id)} {sig ? '' : doc[n.id].literal}
                  </button>
                ))}
            </div>
          )}
          {info ? (
            <>
              <div className="bar">
                <h2>{label(pick)}</h2>
                <button onClick={() => select(pick)} aria-label={t('Poništi izbor', 'Deselect')}>
                  ×
                </button>
              </div>
              {info.map((d) => (
                <a key={d.id} className="railLink" href={readUrl(d.id)}>
                  {d.id} · {d.title} ↗
                </a>
              ))}
              {map && (
                <p>
                  {script(doc[pick].script)} · {view}1 {fmt(doc[pick][view + '1'])} · {view}2{' '}
                  {fmt(doc[pick][view + '2'])}
                </p>
              )}
            </>
          ) : (
            <h2>{map ? t('Koordinate', 'Coordinates') : t('Veze', 'Links')}</h2>
          )}
          {sig && (
            <p className="caption">
              {t(
                'Po filteru su dati broj nominacija prema upotrebljivim parovima, broj različitih članaka i maksimum parova bez zajedničkog članka za različite potpise. Veća produkcija pruža više prilika za nominaciju.',
                'Filtered nominations over usable pairs, distinct articles and maximum disjoint pairs across labels. Prolific signatures have more opportunities for nomination.',
              )}
            </p>
          )}
          {map && !info && (
            <div className="nodeList">
              {nodes.map((n) => (
                <button key={n.id} onClick={() => select(n.id)}>
                  {n.id} · {fmt(doc[n.id][view + '1'])}　{fmt(doc[n.id][view + '2'])}
                </button>
              ))}
            </div>
          )}
          {!map && (
            <div className="edgeList">
              {edges
                .filter((e) => !pick || [e.a, e.b].includes(pick))
                .map((e) => {
                  const r = table[edges.indexOf(e)]
                  return (
                    <a className="railLink" key={e.a + e.b} href={e.href}>
                      <b>
                        {label(e.a)} × {label(e.b)} ↗
                      </b>
                      {sig ? (
                        <small>
                          {r.nominated} / {r.usable} ({ratio(r.nominated, r.usable)}) · {r.articles}{' '}
                          {t('čl.', 'art.')} · {r.disjoint ?? '—'} {t('bez prekl.', 'disjoint')} · P{' '}
                          {r.priority}
                        </small>
                      ) : (
                        <small>
                          <Tag p={e.ps[0]} /> · {fmt(e.ps[0].distance)}
                        </small>
                      )}
                    </a>
                  )
                })}
              {!edges.some((e) => !pick || [e.a, e.b].includes(pick)) && <Empty />}
            </div>
          )}
        </aside>
      </div>
    </>
  )
}
