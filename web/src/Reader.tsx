import { PeriodicalCatalog } from './References'
import { useRef, useEffect, useState, type ReactNode } from 'react'
import { ArrowRight, ChevronUp, ChevronDown } from 'lucide-react'
import {
  t,
  doc,
  docs,
  pairs,
  matches,
  groups,
  fold,
  label,
  citation,
  readUrl,
  url,
  patch,
  param,
  script,
  data,
  pairUrl,
  usable,
  useData,
  key,
  type Witnesses,
  type Article,
  type Row,
} from './core'
import { Heading, OptionDoc, Switch, Section, Select, Reset, Export, Empty, PairTable } from './ui'

export function Library() {
  const s = param('find'),
    g = param('group'),
    sc = param('script'),
    min = +param('min', '0'),
    order = param('order', 'id')
  const list = docs
    .filter(
      (d) => matches(d, s) && (!g || d.latin === g) && (!sc || sc === d.script) && d.tokens >= min,
    )
    .sort((a, b) =>
      order === 'tokens'
        ? b.tokens - a.tokens
        : String(a[order]).localeCompare(String(b[order]), 'sr-Latn', { numeric: true }),
    )
  return (
    <>
      <Heading
        title={t('Korpus', 'Corpus')}
        actions={
          <>
            <Reset />
            <Export
              name="articles"
              rows={list.map((d) => ({
                id: d.id,
                title: d.title,
                signature: d.exact,
                issue: d.issue,
                pages: d.pages,
                script: d.script,
                tokens: d.tokens,
              }))}
            />
          </>
        }
      >
        {t(
          'Naslovi i potpisi u izvornom obliku. Dužine se odnose na sačuvane odsečke analitičkog teksta.',
          'Original titles and labels. Lengths refer to retained segments of the analysis text.',
        )}
        <small>
          {' '}
          · <PeriodicalCatalog />
        </small>
      </Heading>
      <div className="controls">
        <label className="field grow">
          <span>{t('Pretraga', 'Search')}</span>
          <input
            type="search"
            value={s}
            placeholder={t('Naslov, potpis, oznaka…', 'Title, label, ID…')}
            onChange={(e) => patch({ find: e.target.value }, true)}
          />
        </label>
        <Select
          title={t('Potpis', 'Signature')}
          value={g}
          options={['', ...groups()]}
          onChange={(group) => patch({ group })}
        />
        <Select
          title={t('Pismo', 'Script')}
          value={sc}
          options={{ '': t('Oba', 'Both'), Latin: script('Latin'), Cyrillic: script('Cyrillic') }}
          onChange={(script) => patch({ script })}
        />
        <Select
          title={t('Najmanje tokena', 'Minimum tokens')}
          value={String(min)}
          options={['0', '500', '750', '1000', '1500']}
          onChange={(min) => patch({ min })}
        />
        <Select
          title={t('Poredak', 'Order')}
          value={order}
          options={{
            id: 'ID',
            latin: t('Potpis', 'Signature'),
            title: t('Naslov', 'Title'),
            tokens: t('Dužina', 'Length'),
            issue: t('Broj lista', 'Issue'),
          }}
          onChange={(order) => patch({ order })}
        />
      </div>
      <Section
        title={list.length + ' / 44'}
        actions={
          <a className="textlink" href={readUrl('T004', 'T019')}>
            {t('Uporedno čitanje', 'Parallel reader')} ↗
          </a>
        }
      >
        {!list.length && <Empty />}
        <div className="shelf">
          {list.map((d) => (
            <article key={d.id}>
              <a href={readUrl(d.id)}>
                <small>{citation(d)}</small>
                <h2>{d.title}</h2>
                <strong>{label(d.literal)}</strong>
              </a>
              <a className="textlink" href={url('lab', { view: 'all', id: d.id })}>
                43 {t('poređenja', 'comparisons')} <ArrowRight />
              </a>
            </article>
          ))}
        </div>
      </Section>
    </>
  )
}

type Span = { from: number; to: number }
// Match on a folded copy with a UTF-16 index to original code-point map.
export function spans(text: string, term: string): Span[] {
  if (!term.trim()) return []
  const orig = Array.from(text),
    index: number[] = []
  let raw = ''
  orig.forEach((c, i) => {
    const s = fold(c)
    raw += s
    for (let j = 0; j < s.length; j++) index.push(i)
  })
  const needle = fold(term.trim())
  if (!needle) return []
  const letter = (c: string) => !!c && /\p{L}/u.test(c)
  const out: Span[] = []
  for (let i = raw.indexOf(needle); i >= 0; i = raw.indexOf(needle, i + needle.length)) {
    const end = i + needle.length
    if ((letter(needle[0]) && letter(raw[i - 1])) || (letter(needle.at(-1)!) && letter(raw[end])))
      continue
    out.push({ from: index[i], to: index[end - 1] + 1 })
  }
  return out
}
function Segment({ text, marks, index }: { text: string; marks: Span[]; index: number }) {
  const cp = Array.from(text),
    pieces: ReactNode[] = []
  let i = 0
  const render = (a: number, b: number) => {
    const chunk = cp.slice(a, b).join('')
    chunk.split(/(\n{2,})/).forEach((s) => {
      if (/^\n{2}/.test(s)) pieces.push(<span key={pieces.length} data-par="1" />)
      pieces.push(s)
    })
  }
  marks.forEach(({ from, to }, n) => {
    render(i, from)
    pieces.push(<mark key={'mark' + n}>{cp.slice(from, to).join('')}</mark>)
    i = to
  })
  render(i, cp.length)
  return (
    <div data-segment={index}>
      <div className="seg">
        {index > 1 ? t('Izostavljeni interval', 'Omitted interval') + ' · ' : ''}§ {index}
      </div>
      <div className="prose" lang="sh">
        {pieces}
      </div>
    </div>
  )
}
function Pane({
  d,
  side,
  w,
  ctx,
  sync,
}: {
  d: Article
  side: string
  w: Witnesses
  ctx?: Row
  sync: (el: HTMLDivElement) => void
}) {
  const ref = useRef<HTMLDivElement>(null)
  const native = param('script') === 'native'
  const lines = w[native ? 'native' : 'latin'][d.id]
  const selected = ctx?.document_id === d.id ? ctx : undefined
  const term = param('s' + side, param('term'))
  const marks = lines.map((text, i) =>
    selected && selected.segment === i + 1 && !native
      ? [{ from: selected.start, to: selected.end }]
      : spans(text, term),
  )
  const n = marks.flat().length
  const [at, set] = useState(0)
  const jump = (el?: HTMLElement | null) => {
    if (ref.current && el)
      ref.current.scrollTop =
        el.getBoundingClientRect().top -
        ref.current.getBoundingClientRect().top +
        ref.current.scrollTop -
        56
  }
  function match(i: number) {
    const arr = ref.current?.querySelectorAll('mark')
    arr?.forEach((x) => x.removeAttribute('class'))
    const j = (i + n) % n
    if (arr?.[j]) {
      arr[j].className = 'current'
      jump(arr[j])
      set(j)
    }
  }
  const target = param('jump' + side)
  useEffect(() => {
    const el = ref.current
    if (!el) return
    if (n) match(0)
    else if (selected) jump(el.querySelector<HTMLElement>('[data-segment="' + selected.segment + '"]'))
    else el.scrollTop = 0
  }, [term, n, d.id, selected, native])
  function go(v: string) {
    if (!v) return
    const [seg, part] = v.split('.'),
      root = ref.current?.querySelector<HTMLElement>('[data-segment="' + seg + '"]')
    jump(+part === 1 ? root : root?.querySelectorAll<HTMLElement>('[data-par]')[+part - 2])
  }
  useEffect(() => {
    if (target) go(target)
  }, [target, d.id, native])
  const opts: Row = { '': t('Odeljak / pasus', 'Segment / paragraph') }
  lines.forEach((s, i) =>
    s
      .split(/\n{2,}/)
      .forEach((_, j) => (opts[i + 1 + '.' + (j + 1)] = '§ ' + (i + 1) + '  ¶ ' + (j + 1))),
  )
  return (
    <article className="readerPane">
      <header>
        <h2>{d.title}</h2>
        <b>{label(d.literal)}</b>
        <small>{citation(d)}</small>
      </header>
      <div className="readerTools">
        <input
          type="search"
          aria-label={t('Traži u ', 'Find in ') + d.id}
          value={term}
          placeholder={t('Reč ili izraz', 'Word or phrase')}
          onChange={(e) =>
            patch(
              {
                term: null,
                [side === 'a' ? 'sb' : 'sa']: param(side === 'a' ? 'sb' : 'sa', param('term')),
                ['s' + side]: e.target.value,
                context: null,
                ['jump' + side]: null,
              },
              true,
            )
          }
          onKeyDown={(e) => {
            if (e.key === 'Enter') match(at + 1)
          }}
        />
        <span>{n ? at + 1 + '/' + n : '0'}</span>
        <button disabled={!n} aria-label={t('Prethodni', 'Previous')} onClick={() => match(at - 1)}>
          <ChevronUp />
        </button>
        <button disabled={!n} aria-label={t('Sledeći', 'Next')} onClick={() => match(at + 1)}>
          <ChevronDown />
        </button>
        <select
          aria-label={t('Pasus ', 'Paragraph ') + d.id}
          value={target}
          onChange={(e) => {
            go(e.target.value)
            patch({ ['jump' + side]: e.target.value })
          }}
        >
          {Object.entries(opts).map(([v, s]) => (
            <option key={v} value={v}>
              {s}
            </option>
          ))}
        </select>
      </div>
      {selected && (
        <small className="contextNote">
          {selected.feature} · §{selected.segment}{' '}
          {native
            ? t('Prikazan je odsečak, bez prenosa koordinata.', 'Segment only. No offsets transferred.')
            : '[' + selected.start + ', ' + selected.end + ')'}
        </small>
      )}
      <div className="paper" tabIndex={0} ref={ref} onScroll={(e) => sync(e.currentTarget)}>
        {lines.map((s, i) => (
          <Segment key={i} index={i + 1} text={s} marks={marks[i]} />
        ))}
      </div>
    </article>
  )
}
export function Reader() {
  const a = param('a', 'T004'),
    b = param('b'),
    mode = param('script', 'latin'),
    sync = param('sync') === '1'
  const w = useData<Witnesses>('witnesses', data.edition === 'private')
  const moving = useRef<Element | null>(null)
  if (!docs.some((d) => d.id === a) || (b && (!docs.some((d) => d.id === b) || b === a)))
    return <Empty />
  const list = [doc[a], ...(b ? [doc[b]] : [])]
  const ctx = w?.contexts[Number(param('context', '-1'))]
  const clear = { sa: null, sb: null, context: null, jumpa: null, jumpb: null }
  const scroll = (el: HTMLDivElement) => {
    if (!sync || !b || moving.current === el) return
    const target = Array.from(document.querySelectorAll('.paper')).find((x) => x !== el)!
    moving.current = target
    target.scrollTop =
      (el.scrollTop / Math.max(1, el.scrollHeight - el.clientHeight)) *
      (target.scrollHeight - target.clientHeight)
    requestAnimationFrame(() => {
      requestAnimationFrame(() => (moving.current = null))
    })
  }
  return (
    <>
      <Heading
        title={t('Čitaonica', 'Reading room')}
        actions={
          <>
            <Reset
              onClick={() => {
                location.hash = readUrl(a, b)
              }}
            />
            {b && (
              <a href={pairUrl(a, b)} className="button">
                {t('Merenja', 'Measurements')} ↗
              </a>
            )}
          </>
        }
      />
      <div className="dual">
        <OptionDoc
          title={t('Članak A', 'Article A')}
          value={a}
          except={b}
          set={(a) => patch({ a, ...clear })}
        />
        <OptionDoc
          title={t('Članak B', 'Article B')}
          empty={t('Bez drugog teksta', 'No second text')}
          value={b}
          except={a}
          set={(b) => patch({ b, ...clear })}
        />
      </div>
      {data.edition === 'public' ? (
        <>
          <p className="note">
            {t(
              'Ovo izdanje ne sadrži tekstove ni odlomke.',
              'This edition excludes texts and excerpts.',
            )}
          </p>
          {list.map((d) => (
            <p key={d.id}>
              {d.title} · {label(d.literal)} · {citation(d)}
            </p>
          ))}
        </>
      ) : !w ? (
        <p>…</p>
      ) : (
        <>
          <div className="bar">
            <Switch
              options={{
                latin: t('Latinicom', 'Latin view'),
                native: t('Izvorno pismo', 'Original script'),
              }}
              value={mode}
              onChange={(script) => patch({ script })}
            />
            {b && (
              <label>
                <input
                  type="checkbox"
                  checked={sync}
                  onChange={() => patch({ sync: sync ? null : 1 })}
                />{' '}
                {t('Zajedničko pomeranje po udelu', 'Sync scroll by progress')}
              </label>
            )}
          </div>
          <p className="caption">
            {t(
              'Sačuvani odsečci mogu početi ili završiti usred rečenice. Praznine označavaju prekide. Pretraga zanemaruje pismo i dijakritike. Pogoci nisu automatski gramatički primeri.',
              'Retained segments may begin or end mid-sentence. Gaps are marked. Search ignores script and diacritics. Hits are surface matches only.',
            )}
          </p>
          <div className="presets">
            {[
              'se je',
              'zato jer',
              's',
              'sa',
              'poslije',
              'posle',
              'vrijeme',
              'vreme',
              'da',
              'S. H. S.',
            ].map((term) => (
              <button key={term} onClick={() => patch({ ...clear, term })}>
                {term}
              </button>
            ))}
          </div>
          <div className={b ? 'dual panes' : 'solo panes'}>
            {list.map((d, i) => (
              <Pane key={d.id} d={d} side={i ? 'b' : 'a'} w={w} ctx={ctx} sync={scroll} />
            ))}
          </div>
        </>
      )}
      <Section title={t('Poređenja za ', 'Comparisons for ') + a}>
        <PairTable list={pairs.filter((p) => [p.a, p.b].includes(a))} limit={5} local />
      </Section>
    </>
  )
}
