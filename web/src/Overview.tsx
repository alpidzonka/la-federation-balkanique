import { useState, useEffect } from 'react'
import { ArrowUpRight, ArrowRight, Maximize2 } from 'lucide-react'
import {
  t,
  docs,
  pairs,
  doc,
  url,
  key,
  readUrl,
  pos,
  colors,
  caseList,
  cell,
  cellUrl,
  pairUrl,
  triangle,
  primary,
  teal,
  ink,
  groups,
  members,
  label,
  patch,
  param,
  fmt,
  type Pair,
} from './core'
import { Legend, Switch, PairTable, Section } from './ui'

const order = [
  'M. Vladimirov',
  'Janko M. Milić',
  'Nikola Mermet.',
  'P. Bastajić',
  'M. Dubravić',
  'N. Obarov',
  'V. Nikolić',
  'L. Perković',
  'P. R.',
  'I. Žanić',
  'J. Žanić',
  'M. Sarajić',
  'I. Kulov',
  'Nikola Nenadović',
  'N. Nikolić',
  'Pol Luj',
  'G. K.',
  'Unsigned [T039]',
]
const point = (a: number, r = 1) => [390 + 214 * r * Math.cos(a), 242 + 190 * r * Math.sin(a)]
export function Wheel({ focus, setFocus }: { focus: string[]; setFocus: (s: string[]) => void }) {
  const [narrow, N] = useState(innerWidth <= 630)
  useEffect(() => {
    const resize = () => N(innerWidth <= 630)
    window.addEventListener('resize', resize)
    return () => window.removeEventListener('resize', resize)
  }, [])
  const visible = pairs.filter(
    (p) => pos(p) && (param('tier') !== 'priority' || p.decision === 'priority'),
  )
  const isOn = (g: string) => !focus.length || focus.includes(g)
  const positions: Record<string, number> = {}
  const docsByGroup = order.map((s) => members(s))
  const step = (Math.PI * 2 - 0.065 * 18) / 44
  let cur = -Math.PI / 2 - 7.5 * step
  const arcs = docsByGroup.map((list, i) => {
    const start = cur
    list.forEach((d) => {
      positions[d.id] = cur + step / 2
      cur += step
    })
    const a = (start + cur) / 2
    const [x, y] = point(a)
    const [ex, ey] = point(a, 1.105)
    const side = ex > 390 ? 1 : -1
    cur += 0.065
    return { list, g: order[i], start, end: cur - 0.065, a, x, y, ex, ey, side, ly: ey }
  })
  for (const side of [-1, 1]) {
    const column = arcs
      .slice(1)
      .filter((l) => l.side === side)
      .sort((a, b) => a.ey - b.ey)
    let y = 22
    for (const k of column) {
      k.ly = Math.max(y, k.ey)
      y = k.ly + 28
    }
    y = 464
    for (const k of column.reverse()) {
      k.ly = Math.min(y, k.ly)
      y = k.ly - 28
    }
  }
  const [hover, H] = useState('')
  const linked = (p: Pair) =>
    focus.length === 2
      ? key(doc[p.a].latin, doc[p.b].latin) === key(...(focus as [string, string]))
      : focus.length
        ? isOn(doc[p.a].latin) || isOn(doc[p.b].latin)
        : true
  return (
    <div
      className="wheel"
      onMouseLeave={() => {
        setFocus([])
        H('')
      }}
    >
      <svg
        viewBox={narrow ? '100 0 580 488' : '0 0 780 488'}
        aria-label={t(
          'Članci po potpisima i nominovane veze',
          'Articles by signature and nominated edges',
        )}
        role="group"
      >
        {visible
          .sort((a, b) => Number(a.decision === 'priority') - Number(b.decision === 'priority'))
          .map((p) => {
            const a = positions[p.a],
              b = positions[p.b]
            const h = hover ? hover === p.a || hover === p.b : linked(p)
            const c = p.decision === 'priority'
            const text = p.a + ' – ' + p.b + ' · ' + fmt(p.distance)
            return (
              <a key={p.a + p.b} href={pairUrl(p.a, p.b)} aria-label={text}>
                <title>{text}</title>
                <path
                  d={
                    'M' +
                    point(a, 0.965) +
                    ' C' +
                    point(a, 0.41) +
                    ' ' +
                    point(b, 0.41) +
                    ' ' +
                    point(b, 0.965)
                  }
                  fill="none"
                  stroke={colors[p.decision]}
                  opacity={h ? (c ? 0.92 : 0.52) : 0.055}
                  strokeWidth={h && (hover || focus.length) ? 3.5 : c ? 2.65 : 1.5}
                />
              </a>
            )
          })}
        {arcs.map(({ list, g, start, end, x, y, ex, ey, side, ly }, i) => {
          const top = i === 0,
            tx = top ? 390 : side === 1 ? 638 : 142
          const name = label(g)
          return (
            <g key={g} opacity={isOn(g) ? 1 : 0.37}>
              <a
                href={cellUrl(g, g)}
                aria-label={name}
                onMouseEnter={() => {
                  setFocus([g])
                  H('')
                }}
                onFocus={() => setFocus([g])}
                onBlur={() => setFocus([])}
              >
                <path
                  d={'M' + point(start, 1.03) + ' A 220.42,195.7 0 0,1 ' + point(end, 1.03)}
                  fill="none"
                  stroke={focus.includes(g) ? primary : ink}
                  strokeWidth={focus.includes(g) ? 5 : 2.4}
                />
                {!top && (
                  <path
                    d={'M' + x + ',' + y + ' L' + ex + ',' + ly + ' H' + (tx - side * 7)}
                    stroke="#ada594"
                    strokeWidth="1"
                    fill="none"
                  />
                )}
                <text
                  x={tx}
                  y={top ? 23 : ly + 5}
                  textAnchor={top ? 'middle' : side === 1 ? 'start' : 'end'}
                  fontSize={narrow ? 22 : top ? 18 : 15.8}
                  fontWeight={list.length > 1 ? 650 : 500}
                  fill={focus.includes(g) ? primary : ink}
                >
                  {narrow && !top ? String(i + 1).padStart(2, '0') : name}
                  {(!narrow || top) && (
                    <tspan fontSize="12" fill="#706e62" dx="5">
                      {list.length}
                    </tspan>
                  )}
                </text>
              </a>
              {list.map((d) => {
                const [x, y] = point(positions[d.id], 0.965)
                const links = visible.filter((p) => p.a === d.id || p.b === d.id)
                const color = links.some((p) => p.decision === 'priority')
                  ? primary
                  : links.length
                    ? teal
                    : '#aba797'
                return (
                  <a
                    key={d.id}
                    href={readUrl(d.id)}
                    aria-label={d.id + ' ' + d.title}
                    onMouseEnter={() => {
                      setFocus([g])
                      H(d.id)
                    }}
                    onFocus={() => {
                      setFocus([g])
                      H(d.id)
                    }}
                    onBlur={() => {
                      setFocus([])
                      H('')
                    }}
                    onMouseLeave={() => H('')}
                  >
                    <title>
                      {d.id} · {d.title}
                    </title>
                    <circle
                      cx={x}
                      cy={y}
                      r={hover === d.id ? 8 : 6.2}
                      fill={d.eligible ? color : '#fff'}
                      stroke={d.eligible ? '#f9f6ee' : ink}
                      strokeWidth="1.5"
                    />
                  </a>
                )
              })}
            </g>
          )
        })}
      </svg>
      {narrow && (
        <details className="mobileKey">
          <summary>{t('Ključ potpisa', 'Signature key')} · 18</summary>
          <div>
            {order.map((n, i) => (
              <a key={n} href={cellUrl(n, n)}>
                {i + 1} · {label(n)}
              </a>
            ))}
          </div>
        </details>
      )}
    </div>
  )
}
export function Overview() {
  const [focus, setFocus] = useState<string[]>([])
  return (
    <>
      <header className="lead">
        <div>
          <h1>
            {t('Stilometrijsko poređenje članaka u listu', 'Stylometric comparison of articles in')}{' '}
            <em>La Fédération Balkanique</em>
          </h1>
          <p>
            {t(
              'Poređenje članaka koje je potpisao Pavle Bastajić sa člancima pod drugim potpisima u istom listu izdvaja kandidate za arhivsko istraživanje njegovih mogućih pseudonima.',
              'Compare articles signed by Pavle Bastajić with articles under other signatures in the same periodical to identify candidates for archival research into his possible pseudonyms.',
            )}
          </p>
          <div className="presets">
            <a className="button" href={url('matrix')}>
              {t('Matrica potpisa', 'Signature matrix')}
            </a>
            <a className="button" href={url('lab', { view: 'articles' })}>
              {t('Poređenje članaka', 'Article comparison')}
            </a>
          </div>
        </div>
        <div className="numbers">
          {[
            [44, t('Članka', 'Articles'), 'library'],
            [18, t('Potpisa', 'Labels'), 'matrix'],
            [946, t('Parova', 'Pairs'), 'lab'],
          ].map(([v, s, k]) => (
            <a key={s} href={url(String(k), k === 'lab' ? { view: 'all' } : {})}>
              {v}
              <span>{s}</span>
            </a>
          ))}
        </div>
      </header>
      <div className="spread">
        <section className="plate">
          <div className="platehead">
            <h2>{t('Veze među člancima', 'Article connections')}</h2>
            <Switch
              value={param('tier', 'both')}
              options={{
                both: t('Sve veze', 'All links'),
                priority: t('Samo prioritetne', 'Priority only'),
              }}
              onChange={(tier) => patch({ tier })}
            />
          </div>
          <div className="bar">
            <Legend />
            <a className="textlink" href={url('network', { tier: param('tier', 'both') })}>
              <Maximize2 />
              {t('Istraži mrežu', 'Explore network')}
            </a>
          </div>
          <Wheel focus={focus} setFocus={setFocus} />
          <div className="caption">
            {t(
              'Svaka tačka je članak, a lukovi na obodu grupišu štampane potpise. Prazne tačke označavaju kratke tekstove. Izaberite liniju za poređenje. Položaj ne meri sličnost.',
              'Each dot is an article. Outer arcs group printed labels. Hollow dots indicate short texts. Select a line to compare. Position does not measure similarity.',
            )}
          </div>
        </section>
        <section className="cases">
          <div className="platehead">
            <h2>{t('Četiri studije slučaja', 'Four case studies')}</h2>
          </div>
          {caseList().map((c, i) => {
            const m = cell(c.a, c.b)
            return (
              <a
                href={cellUrl(c.a, c.b)}
                key={i}
                onMouseEnter={() => setFocus([c.a, c.b])}
                onMouseLeave={() => setFocus([])}
                onFocus={() => setFocus([c.a, c.b])}
                onBlur={() => setFocus([])}
              >
                <div>
                  <h3>
                    {c.a} <span>–</span> {c.b}
                  </h3>
                  <p>{c.title}</p>
                  <div className="mini">
                    {Array.from({ length: m.usable }, (_, j) => (
                      <i
                        key={j}
                        style={{
                          background:
                            j < m.priority ? primary : j < m.priority + m.secondary ? teal : '#d9d4c7',
                        }}
                      />
                    ))}
                    <b>
                      {m.priority + m.secondary} / {m.usable}
                    </b>
                  </div>
                </div>
                <ArrowUpRight />
              </a>
            )
          })}
          <div className="caption">
            {t(
              'Crte prikazuju nominovane parove među upotrebljivim poređenjima. Sive crte označavaju poređenja bez nominacije.',
              'Marks show nominations among usable comparisons. Gray marks indicate abstentions.',
            )}
          </div>
        </section>
      </div>
      <Section
        title={t('Od korpusa do nominacija', 'From corpus to nominations')}
        actions={
          <a href={url('lab', { view: 'all' })} className="textlink">
            {t('Svi parovi', 'All pairs')}
            <ArrowRight />
          </a>
        }
      >
        <p>
          {t(
            'Od 44 članka, 41 ima najmanje 500 tokena. Posle izdvajanja tri zavisna para ostaje 817 upotrebljivih poređenja. Štampani potpisi dodati su tek nakon zamrzavanja rezultata.',
            'Of 44 articles, 41 have at least 500 tokens. Excluding three dependent pairs leaves 817 usable comparisons. Printed signatures were added only after the results were frozen.',
          )}
        </p>
        <div className="breakdown">
          {Object.entries(colors).map(([d, c], i) => {
            const n = pairs.filter((p) => p.decision === d).length
            return (
              <a key={d} href={url('lab', { view: 'all', decision: d })} style={{ borderColor: c }}>
                <strong>{n}</strong>
                {
                  [
                    t('Prioritetne nominacije', 'Priority nominations'),
                    t('Sekundarne nominacije', 'Secondary nominations'),
                    t('Bez nominacije', 'Abstentions'),
                    t('Zavisnost tekstova', 'Textual dependence'),
                    t('Prekratak tekst', 'Insufficient length'),
                  ][i]
                }
              </a>
            )
          })}
        </div>
      </Section>
      <Section
        title={t('Tri članka pod istim potpisom', 'Three articles under one signature')}
        actions={
          <a href={cellUrl('M. Vladimirov', 'M. Vladimirov')} className="textlink">
            M. Vladimirov <ArrowRight />
          </a>
        }
      >
        <p>
          {t(
            'Jedini trougao prioritetnih veza čine T014, T021 i T038. Sva tri para su i među sadržinski najbližih 10%. Zajednička tema može objasniti deo sličnosti.',
            'T014, T021 and T038 form the only priority triangle. All three pairs also fall in the closest 10% for content. Subject matter may explain some of the resemblance.',
          )}
        </p>
        <PairTable list={pairs.filter((p) => triangle.includes(p.a) && triangle.includes(p.b))} local />
      </Section>
    </>
  )
}
