import { useState, type ReactNode } from 'react'
import { ArrowUpRight, Download, Link2, Check, RotateCcw, ChevronRight, BookOpen } from 'lucide-react'
import {
  t,
  doc,
  fmt,
  decisions,
  articleLabel,
  docs,
  csv,
  patch,
  url,
  pairUrl,
  label,
  readUrl,
  cellUrl,
  groups,
  script,
  usable,
  pos,
  colors,
  sorted,
  primary,
  teal,
  key,
  here,
  param,
  type Pair,
  type Group,
  type Row,
  type Article,
} from './core'

export function Heading({
  title,
  children,
  actions,
}: {
  title: ReactNode
  children?: ReactNode
  actions?: ReactNode
}) {
  return (
    <header className="heading">
      <div>
        <h1>{title}</h1>
        {children && <div className="deck">{children}</div>}
      </div>
      <div className="actions">
        {actions}
        <Share />
      </div>
    </header>
  )
}
export function Share() {
  const [done, set] = useState(false)
  const isFile = location.protocol === 'file:'
  return (
    <button
      className="small"
      onClick={async () => {
        const link = isFile ? location.hash || '#/overview' : location.href
        try {
          await navigator.clipboard.writeText(link)
          set(true)
          setTimeout(() => set(false), 1800)
        } catch {
          window.prompt(t('Adresa', 'Link'), link)
        }
      }}
    >
      {done ? <Check /> : <Link2 />}
      {done
        ? t('Kopirano', 'Copied')
        : isFile
          ? t('Kopiraj oznaku prikaza', 'Copy view fragment')
          : t('Kopiraj vezu', 'Copy link')}
    </button>
  )
}
export function Reset({ onClick }: { onClick?: () => void }) {
  return (
    <button
      className="small"
      onClick={
        onClick ??
        (() => {
          location.hash = url(location.hash.slice(2).split('?')[0])
        })
      }
    >
      <RotateCcw />
      {t('Početno', 'Reset')}
    </button>
  )
}
export function Export({ rows, name }: { rows: Row[]; name: string }) {
  return (
    <button className="small" disabled={!rows.length} onClick={() => csv(name, rows)}>
      <Download /> CSV
    </button>
  )
}
export function Select({
  title,
  value,
  options,
  onChange,
  small,
}: {
  title: string
  value: string
  options: Record<string, string> | string[]
  onChange: (s: string) => void
  small?: boolean
}) {
  return (
    <label className={'field ' + (small ? 'compact' : '')}>
      <span>{title}</span>
      <select aria-label={title} value={value} onChange={(e) => onChange(e.target.value)}>
        {(Array.isArray(options)
          ? options.map((v) => [v, label(v) || t('Svi', 'All')])
          : Object.entries(options)
        ).map(([v, s]) => (
          <option key={v} value={v}>
            {s}
          </option>
        ))}
      </select>
    </label>
  )
}
export function Switch({
  options,
  value,
  onChange,
  title,
}: {
  options: Record<string, string>
  value: string
  onChange: (s: string) => void
  title?: string
}) {
  return (
    <div className="switch" role="group" aria-label={title}>
      {Object.entries(options).map(([v, s]) => (
        <button key={v} aria-pressed={value === v} onClick={() => onChange(v)}>
          {s}
        </button>
      ))}
    </div>
  )
}
export function Mode({ g, change }: { g: Group; change: (s: Group) => void }) {
  return (
    <Switch
      title={t('Grupisanje', 'Grouping')}
      options={{
        latin: t('Zajedničko pismo', 'Common script'),
        literal: t('Doslovni potpisi', 'Exact labels'),
      }}
      value={g}
      onChange={(s) => change(s as Group)}
    />
  )
}
export function OptionDoc({
  title,
  value,
  set,
  except,
  empty,
}: {
  title: string
  value: string
  set: (v: string) => void
  except?: string
  empty?: string
}) {
  return (
    <Select
      title={title}
      value={value}
      options={{
        ...(empty ? { '': empty } : {}),
        ...Object.fromEntries(docs.filter((d) => d.id !== except).map((d) => [d.id, articleLabel(d)])),
      }}
      onChange={set}
    />
  )
}
export function Range({ v, highlight }: { v?: number | null; highlight?: boolean }) {
  return (
    <div className="range">
      {v != null && <i style={{ left: v * 100 + '%', background: highlight ? primary : teal }} />}
    </div>
  )
}
export function Tag({ p }: { p: Pair }) {
  return (
    <span className={'tag ' + p.decision}>
      <b style={{ background: colors[p.decision] }} />
      {decisions()[p.decision]}
    </span>
  )
}
export function Stats({ items }: { items: [string, ReactNode][] }) {
  return (
    <dl className="stats">
      {items.map(([k, v]) => (
        <div key={k}>
          <dt>{k}</dt>
          <dd>{v}</dd>
        </div>
      ))}
    </dl>
  )
}
export function Section({
  title,
  children,
  actions,
  id,
}: {
  title: ReactNode
  children: ReactNode
  actions?: ReactNode
  id?: string
}) {
  return (
    <section className="section" id={id}>
      <div className="sectiontop">
        <h2>{title}</h2>
        <div className="actions">{actions}</div>
      </div>
      {children}
    </section>
  )
}
export function Empty({ children }: { children?: ReactNode }) {
  return (
    <p className="empty">
      {children ||
        t(
          'Nema podataka za ovaj izbor. Promenite filtere.',
          'No records for this selection. Adjust the filters.',
        )}
    </p>
  )
}
export function DocLink({ d }: { d: Article }) {
  return (
    <a className="textlink" href={readUrl(d.id)}>
      <BookOpen />
      {d.id} · {label(d.literal)}
      <ArrowUpRight />
    </a>
  )
}
export function Axis() {
  return (
    <div className="axis">
      <span>0 · {t('bliže', 'closer')}</span>
      <span>{fmt(0.5, 1)}</span>
      <span>{t('dalje', 'farther')} · 1</span>
    </div>
  )
}
export function Legend() {
  return (
    <div className="legend">
      <span>
        <i />
        {t('Prioritetna', 'Priority')}
      </span>
      <span>
        <i />
        {t('Sekundarna', 'Secondary')}
      </span>
    </div>
  )
}
export function PairTable({
  list,
  limit,
  local = false,
}: {
  list: Pair[]
  limit?: number
  local?: boolean
}) {
  const [own, setOwn] = useState({ sort: 'distance', dir: 1 })
  const order = local ? own.sort : param('sort', 'distance')
  const dir = local ? own.dir : param('dir') === '-1' ? -1 : 1
  const rows = list.map((p) => ({
    a: p.a,
    b: p.b,
    signature_a: label(doc[p.a].literal),
    signature_b: label(doc[p.b].literal),
    decision: p.decision,
    distance: p.distance,
    rank_ab: p.rank_ab,
    rank_ba: p.rank_ba,
    content: p.content_tfidf_fraction,
    same_script: p.same_script,
    support: p.support,
    opposition: p.opposition,
  }))
  const value = (r: Row) => r[order] ?? null
  rows.sort((a, b) =>
    value(a) == null
      ? value(b) == null
        ? 0
        : 1
      : value(b) == null
        ? -1
        : dir *
          (typeof value(a) === 'number'
            ? value(a) - value(b)
            : String(value(a)).localeCompare(String(value(b)))),
  )
  const [all, show] = useState(false)
  const head = (name: string, text: string) => (
    <th aria-sort={order === name ? (dir === 1 ? 'ascending' : 'descending') : 'none'}>
      <button
        onClick={() => {
          const state = { sort: name, dir: order === name ? -dir : 1 }
          if (local) setOwn(state)
          else patch(state)
        }}
      >
        {text}
        {order === name ? (dir === 1 ? ' ↑' : ' ↓') : ' ↕'}
      </button>
    </th>
  )
  if (!list.length) return <Empty />
  return (
    <>
      <div className="bar">
        <span>
          {t('Broj parova', 'Pairs')} · {list.length}
        </span>
        <Export rows={rows} name="pairs" />
      </div>
      <div className="tableScroll" tabIndex={0}>
        <table>
          <thead>
            <tr>
              {head('a', t('Članak A', 'Article A'))}
              {head('b', t('Članak B', 'Article B'))}
              {head('decision', t('Odluka', 'Decision'))}
              {head('distance', t('Udaljenost', 'Distance'))}
              {head('rank_ab', 'A → B')}
              {head('rank_ba', 'B → A')}
              {head('content', t('Sadržaj', 'Content'))}
              <th />
            </tr>
          </thead>
          <tbody>
            {rows.slice(0, all ? undefined : limit).map((r) => {
              const href = pairUrl(r.a, r.b)
              return (
                <tr key={r.a + r.b} className="clickable" onClick={() => (location.hash = href)}>
                  <td>
                    <a href={href} title={doc[r.a].title}>
                      {r.a} · {r.signature_a}
                    </a>
                  </td>
                  <td title={doc[r.b].title}>
                    {r.b} · {r.signature_b}
                  </td>
                  <td>
                    <Tag p={r as Pair} />
                  </td>
                  <td>
                    <strong>{fmt(r.distance)}</strong>
                  </td>
                  <td>{r.rank_ab ?? '—'}</td>
                  <td>{r.rank_ba ?? '—'}</td>
                  <td>{fmt(r.content)}</td>
                  <td>
                    <ChevronRight />
                  </td>
                </tr>
              )
            })}
          </tbody>
        </table>
      </div>
      {limit && rows.length > limit && (
        <button className="small" onClick={() => show(!all)}>
          {all ? t('Sažmi', 'Collapse') : t('Prikaži sve', 'Show all')}
        </button>
      )}
    </>
  )
}
