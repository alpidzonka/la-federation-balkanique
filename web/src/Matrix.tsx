import { useState } from 'react'
import { interpolateRgb } from 'd3'
import { ArrowUpRight } from 'lucide-react'
import {
  groups,
  members,
  t,
  fmt,
  label,
  param,
  patch,
  data,
  key,
  cell,
  cellUrl,
  inside,
  pos,
  sorted,
  usable,
  pairUrl,
  inStratum,
  strata,
  families,
  pct,
  download,
  type Group,
  type Cell,
  type Row,
} from './core'
import { Heading, Mode, Select, Export, Reset, Stats } from './ui'

const shade = interpolateRgb('#f4ede0', '#075958')
export function Matrix() {
  const g: Group = param('g') === 'literal' ? 'literal' : 'latin'
  const [hit, H] = useState<string[]>([])
  const names = groups(g),
    script = Object.hasOwn(strata(), param('script')) ? param('script') : 'all',
    order = param('order', 'alpha')
  const metrics: Record<string, string> = {
    median_distance: t('Medijana udaljenosti', 'Median distance'),
    min_distance: t('Najbliži par', 'Closest distance'),
    priority: t('Prioritetne', 'Priority'),
    secondary: t('Sekundarne', 'Secondary'),
    rate: t('Udeo nominacija', 'Nomination rate'),
    usable: t('Upotrebljivi parovi', 'Usable pairs'),
  }
  if (script === 'all')
    for (const [id, name] of Object.entries(families())) metrics['median_' + id] = id + ' · ' + name
  const m = Object.hasOwn(metrics, param('m')) ? param('m') : 'median_distance',
    count = ['priority', 'secondary', 'usable'].includes(m)
  const rows = data[g].map((c) => {
    const l = inside(c.group_a, c.group_b, g).filter((p) => inStratum(p, script)),
      ps = sorted(l.filter(usable))
    const r =
      script === 'all'
        ? { ...c }
        : {
            ...c,
            ...c.strata[script],
            min_distance: c.strata[script].min,
            max_distance: c.strata[script].max,
            median_distance: c.strata[script].median,
          }
    const value = r.usable ? (m === 'rate' ? (r.priority + r.secondary) / r.usable : r[m]) : null
    return { ...r, value, l, ps }
  })
  const map = Object.fromEntries(rows.map((c) => [key(c.group_a, c.group_b), c]))
  const max = Math.max(1, ...rows.map((c) => c.value ?? 0))
  const ref = names.includes(param('ref')) ? param('ref') : members('M. Vladimirov')[0][g]
  const near = (x: string, y: string) => map[key(x, y)].median_distance ?? 2
  if (order === 'size') names.sort((a, b) => members(b, g).length - members(a, g).length)
  if (order === 'ref')
    names.sort((a, b) => (a === ref ? -1 : b === ref ? 1 : near(ref, a) - near(ref, b)))
  if (order === 'chain') {
    const done = [ref]
    names.splice(names.indexOf(ref), 1)
    while (names.length) {
      const prev = done.at(-1)!
      names.sort((a, b) => near(prev, a) - near(prev, b) || a.localeCompare(b, 'sr-Latn'))
      done.push(names.shift()!)
    }
    names.push(...done)
  }
  const [x, y] = map[key(hit[0], hit[1])] ? hit : [members('P. Bastajić')[0][g], 'M. Dubravić']
  const sel = map[key(x, y)],
    p = sel.ps[0]
  const val = (c: Row) =>
    c.value == null
      ? c.l.some((p: Row) => p.decision === 'insufficient')
        ? '×'
        : c.l.length
          ? '†'
          : '—'
      : count
        ? c.value
        : m === 'rate'
          ? Math.round(100 * c.value) + '%'
          : fmt(c.value, 2).replace(/^0/, '')
  const fill = (v: number) => (count ? Math.sqrt(v / max) : m === 'rate' ? v : 1 - v)
  function chart() {
    const side = 52,
      offset = 210,
      w = offset + side * names.length + 30
    const root = document.createElementNS('http://www.w3.org/2000/svg', 'svg')
    const add = (tag: string, attrs: Row, str = '') => {
      const el = document.createElementNS(root.namespaceURI, tag)
      for (const [k, v] of Object.entries(attrs)) el.setAttribute(k, String(v))
      el.textContent = str
      root.appendChild(el)
    }
    root.setAttribute('viewBox', '0 0 ' + w + ' ' + (w + 55))
    root.setAttribute('font-family', 'sans-serif')
    add('rect', { width: w, height: w + 55, fill: '#faf7ef' })
    add('text', { x: 18, y: 29, 'font-size': 19 }, metrics[m] + ' · ' + strata()[script])
    names.forEach((a, i) => {
      const y = offset + i * side
      add('text', { x: offset - 8, y: y + 32, 'text-anchor': 'end' }, label(a))
      add(
        'text',
        { transform: 'translate(' + (y + 31) + ' ' + (offset - 9) + ') rotate(-65)' },
        label(a),
      )
      names.forEach((b, j) => {
        const x = offset + j * side,
          c = map[key(a, b)],
          z = fill(c.value)
        add('rect', {
          x,
          y,
          width: side - 1,
          height: side - 1,
          fill: c.value == null ? '#e5e1d7' : shade(z),
        })
        add(
          'text',
          {
            x: x + side / 2,
            y: y + 32,
            'text-anchor': 'middle',
            fill: c.value != null && z > 0.57 ? 'white' : '#141e19',
          },
          val(c),
        )
        if (c.priority + c.secondary)
          add('circle', { cx: x + 44, cy: y + 7, r: 2.5, fill: z > 0.57 ? 'white' : '#141e19' })
      })
    })
    add(
      'text',
      { x: 20, y: w },
      t(
        '— Nema para · × Kratak tekst · † Zavisnost · • Nominacija',
        '— No pair · × Too short · † Dependence · • Nomination',
      ),
    )
    add(
      'text',
      { x: 20, y: w + 30 },
      'Atlas v1 · ' +
        g +
        ' · ' +
        (count || m === 'rate'
          ? t('Tamnije označava veću vrednost', 'Darker means higher')
          : t('Manje je bliže', 'Lower is closer')),
    )
    download(
      new Blob([new XMLSerializer().serializeToString(root)], { type: 'image/svg+xml' }),
      'matrix.svg',
    )
  }
  const update = (params: Row) => {
    H([])
    patch(params)
  }
  return (
    <>
      <Heading
        title={t('Matrica potpisa', 'Signature matrix')}
        actions={
          <>
            <Reset
              onClick={() => {
                H([])
                location.hash =
                  location.hash.split('?')[0] +
                  (document.documentElement.lang === 'en' ? '?lang=en' : '')
              }}
            />
            <button className="small" onClick={chart}>
              SVG
            </button>
            <Export
              name="matrix"
              rows={rows.map((c) => ({
                a: c.group_a,
                b: c.group_b,
                script,
                possible: c.l.length,
                usable: c.usable,
                priority: c.priority,
                secondary: c.secondary,
                measure: m,
                value: c.value,
              }))}
            />
          </>
        }
      >
        {t(
          'Simetrična matrica obuhvata i poređenja članaka sa istim potpisom na dijagonali. Izaberite polje za potpun pregled.',
          'The diagonal compares articles sharing a printed label. Select any cell for the complete comparison.',
        )}
      </Heading>
      <div className="controls">
        <Mode g={g} change={(g) => update({ g, ref: null })} />
        <Select
          title={t('Mera', 'Measure')}
          value={m}
          options={metrics}
          onChange={(m) => update({ m })}
        />
        <Select
          title={t('Pismo članaka', 'Original scripts')}
          value={script}
          options={strata()}
          onChange={(script) =>
            update({ script, m: m.startsWith('median_') && m !== 'median_distance' ? null : m })
          }
        />
        <Select
          title={t('Redosled', 'Order')}
          value={order}
          options={{
            alpha: t('Abecedni', 'Alphabetical'),
            size: t('Broj članaka', 'Article count'),
            ref: t('Prema potpisu', 'Distance to label'),
            chain: t('Lanac bliskosti', 'Nearest chain'),
          }}
          onChange={(order) => update({ order })}
        />
        {['ref', 'chain'].includes(order) && (
          <Select
            title={t('Početni potpis', 'Anchor')}
            value={ref}
            options={groups(g)}
            onChange={(ref) => update({ ref })}
          />
        )}
      </div>
      {order === 'chain' && (
        <p className="caption">
          {t(
            'Sledeći je najbliži preostali potpis po medijani. Ako mera nedostaje, koristi se abecedni red. Redosled ne određuje grupe.',
            'Each next label is the nearest remaining by median. Alphabetical fallback for missing comparisons. This ordering defines no clusters.',
          )}
        </p>
      )}
      <div className="matrixLayout">
        <div>
          <div className="heatScroll" tabIndex={0}>
            <div
              className="heat"
              style={{
                gridTemplateColumns: 'var(--first,142px) repeat(' + names.length + ',minmax(36px,1fr))',
              }}
            >
              <div className="corner">
                {names.length} {t('potpisa', 'labels')}
              </div>
              {names.map((n) => (
                <div key={n} className={'colname ' + (n === y ? 'lit' : '')}>
                  <span>{label(n)}</span>
                </div>
              ))}
              {names.flatMap((a, i) => [
                <div className={'rowname ' + (a === x ? 'lit' : '')} key={'h' + a}>
                  {label(a)}
                </div>,
                ...names.map((b, j) => {
                  const c = map[key(a, b)],
                    v = c.value,
                    z = fill(v),
                    text =
                      label(a) +
                      ' × ' +
                      label(b) +
                      ' · ' +
                      metrics[m] +
                      ' ' +
                      (v == null ? '—' : count ? v : fmt(v)) +
                      ' · n = ' +
                      c.usable
                  return (
                    <a
                      className={
                        'tile ' +
                        (i === j ? 'diag ' : '') +
                        (x === a && y === b ? 'chosen ' : '') +
                        (v == null ? 'null ' : '') +
                        (c.priority + c.secondary ? 'positive' : '')
                      }
                      key={a + b}
                      aria-label={text}
                      title={text}
                      href={cellUrl(a, b, g)}
                      onMouseEnter={() => H([a, b])}
                      onFocus={() => H([a, b])}
                      onKeyDown={(e) => {
                        const d: Row = {
                          ArrowDown: names.length + 1,
                          ArrowUp: -names.length - 1,
                          ArrowLeft: -1,
                          ArrowRight: 1,
                        }
                        if (d[e.key]) {
                          e.preventDefault()
                          const p = e.currentTarget
                          ;(
                            p.parentElement?.children[
                              Array.from(p.parentElement.children).indexOf(p) + d[e.key]
                            ] as HTMLElement
                          )?.focus()
                        }
                      }}
                      style={
                        v == null ? {} : { background: shade(z), color: z > 0.57 ? 'white' : '#141e19' }
                      }
                    >
                      {val(c)}
                    </a>
                  )
                }),
              ])}
            </div>
          </div>
          <div className="scale">
            <span>0</span>
            {Array.from({ length: 11 }, (_, i) => (
              <i key={i} style={{ background: shade(fill((max * i) / 10)) }} />
            ))}
            <span>{m === 'rate' ? '100%' : max}</span>
            <b>
              {count || m === 'rate'
                ? t('Tamnije označava veću vrednost', 'Darker means higher')
                : t('Manje je bliže', 'Lower is closer')}
            </b>
          </div>
          <p className="caption">
            {t(
              '— Nema para · × Kratak tekst · † Zavisnost · Tačka u uglu označava nominaciju. Nula je izmerena vrednost. Na telefonu prevucite matricu u stranu.',
              '— No pair · × Too short · † Dependence · A corner dot marks a nomination. Zero is an observed value. Swipe to scroll on small screens.',
            )}
          </p>
        </div>
        <aside className="rail">
          <div className="kicker">{metrics[m]}</div>
          <h2>
            {label(x)}
            <br />× {label(y)}
          </h2>
          <span className="big">
            {sel.value == null
              ? '—'
              : count
                ? sel.value
                : m === 'rate'
                  ? pct(sel.value)
                  : fmt(sel.value)}
          </span>
          <Stats
            items={[
              [t('Članci', 'Articles'), members(x, g).length + ' / ' + members(y, g).length],
              [t('Upotrebljivo / svi', 'Usable / possible'), sel.usable + ' / ' + sel.l.length],
              [t('Prioritetne', 'Priority'), sel.priority],
              [t('Sekundarne', 'Secondary'), sel.secondary],
              [t('Medijana', 'Median'), fmt(sel.median_distance)],
              [t('Raspon', 'Range'), fmt(sel.min_distance) + ' – ' + fmt(sel.max_distance)],
            ]}
          />
          {p && (
            <p>
              {t('Najbliži par', 'Closest pair')}{' '}
              <a className="textlink" href={pairUrl(p.a, p.b)}>
                {key(p.a, p.b)}
              </a>
            </p>
          )}
          <p>
            {t('Različiti članci u nominacijama', 'Distinct articles in nominations')} ·{' '}
            {new Set(sel.ps.filter(pos).flatMap((p: Row) => [p.a, p.b])).size}
          </p>
          <p className="caption">
            {sel.usable === 0
              ? t('Nema upotrebljivih poređenja.', 'No usable comparisons.')
              : t(
                  'Parovi sa zajedničkim člankom nisu nezavisna ponavljanja.',
                  'Pairs sharing an article are not independent repetitions.',
                )}
          </p>
          <a className="button" href={cellUrl(x, y, g)}>
            {t('Sva poređenja', 'Full comparison')} <ArrowUpRight />
          </a>
        </aside>
      </div>
    </>
  )
}
