import { useEffect, useState } from 'react'

export type Group = 'latin' | 'literal'
export type Decision = 'priority' | 'secondary' | 'withhold' | 'dependence' | 'insufficient'
export type Row = Record<string, any>
export interface Article extends Row {
  id: string
  article?: string
  title: string
  latin: string
  literal: string
  exact: string
  tokens: number
  eligible: boolean
  words: number
  script: string
}
export interface Pair extends Row {
  a: string
  b: string
  decision: Decision
  distance: number | null
  support: string
  opposition: string
}
export interface Cell extends Row {
  group_a: string
  group_b: string
  usable: number
  priority: number
  secondary: number
  median_distance: number | null
  min_distance: number | null
  max_distance: number | null
}
export interface Study {
  edition: 'private' | 'public'
  hashes: Record<string, string>
  docs: Article[]
  pairs: Pair[]
  latin: Cell[]
  literal: Cell[]
  signatureStats: Row[]
  continuity: Row[]
  clusters: Row[]
  confounds: Row[]
  influence: Row[]
}
export interface Feature {
  cat: string
  key: string
  floor: number
  op: string
  v: Record<string, [number, number, number | null]>
  meta: Row | null
}
export interface Witnesses {
  latin: Record<string, string[]>
  native: Record<string, string[]>
  contexts: Row[]
}
export let data: Study,
  docs: Article[],
  pairs: Pair[],
  doc: Record<string, Article>,
  byPair: Record<string, Pair>
export let route = 'overview',
  q = new URLSearchParams(),
  en = false
export type Params = Record<string, string | number | undefined | null>
const cache: Record<string, Promise<any>> = {}
export function load<T>(name: string): Promise<T> {
  const embedded = document.getElementById('embedded-' + name)
  if (embedded) return (cache[name] ??= Promise.resolve().then(() => JSON.parse(embedded.textContent!)))
  return (cache[name] ??= fetch('./' + name + '.json').then((r) => {
    if (!r.ok) throw Error(name)
    return r.json()
  }))
}
export function useData<T>(name: string, enabled = true) {
  const [v, set] = useState<T>()
  useEffect(() => {
    if (enabled)
      load<T>(name)
        .then(set)
        .catch(() => {
          location.hash = '/error'
        })
  }, [name, enabled])
  return v
}
export const key = (a: string, b: string) => [a, b].sort().join('–')
export function init(d: Study) {
  data = d
  docs = d.docs
  pairs = d.pairs
  doc = Object.fromEntries(docs.map((d) => [d.id, d]))
  byPair = Object.fromEntries(pairs.map((p) => [key(p.a, p.b), p]))
}
export function readHash() {
  const [r, query] = location.hash.slice(2).split('?')
  q = new URLSearchParams(query)
  route = r || 'overview'
  en = q.get('lang') === 'en'
  document.documentElement.lang = en ? 'en' : 'sr-Latn'
}
export const t = (sr: string, eng: string) => (en ? eng : sr)
export const param = (k: string, fallback = '') => q.get(k) || fallback
export function url(path: string, params: Params = {}) {
  const qs = new URLSearchParams()
  if (en) qs.set('lang', 'en')
  for (const [k, v] of Object.entries(params)) {
    if (v != null && v !== '') qs.set(k, String(v))
    else qs.delete(k)
  }
  return '#/' + path + (qs.size ? '?' + qs : '')
}
export const here = (params: Params) => url(route, { ...Object.fromEntries(q), ...params })
export function patch(params: Params, replace = false) {
  const next = here(params)
  if (next === location.hash) return
  if (replace) history.replaceState(history.state, '', next)
  else history.pushState(null, '', next)
  window.dispatchEvent(new Event('hashchange'))
}
export const pairUrl = (a: string, b: string) => url('lab', { a, b })
export const cellUrl = (a: string, b: string, g: Group = 'latin') =>
  url('lab', { g, left: a, right: b })
export const readUrl = (a: string, b?: string, extra: Params = {}) => url('reader', { a, b, ...extra })
export const featureUrl = (f: string, id?: string) => url('features', { f, id })
export const groups = (g: Group = 'latin') =>
  [...new Set(docs.map((d) => d[g]))].sort((a, b) => a.localeCompare(b, 'sr-Latn'))
export const members = (s: string, g: Group = 'latin') => docs.filter((d) => d[g] === s)
export const cell = (x: string, y: string, g: Group = 'latin') =>
  data[g].find((c) => key(x, y) === key(c.group_a, c.group_b))!
export const inside = (x: string, y: string, g: Group = 'latin') =>
  pairs.filter((p) => key(doc[p.a][g], doc[p.b][g]) === key(x, y))
export const pos = (p: Pair) => p.decision === 'priority' || p.decision === 'secondary'
export const usable = (p: Pair) => pos(p) || p.decision === 'withhold'
export const decisions = () => ({
  priority: t('Prioritet', 'Priority'),
  secondary: t('Sekundarna', 'Secondary'),
  withhold: t('Bez nominacije', 'Abstention'),
  dependence: t('Zavisnost', 'Dependence'),
  insufficient: t('Prekratko', 'Too short'),
})
export const families = () =>
  ({
    F: t('Funkcijske reči i gramatika', 'Function words and grammar'),
    C: t('Maskirani nizovi znakova', 'Distorted character profiles'),
    P: t('Interpunkcija', 'Punctuation'),
    S: t('Struktura teksta', 'Text structure'),
  }) as Record<string, string>
export const fmt = (v?: number | null, k = 3) =>
  v == null || !Number.isFinite(v) ? '—' : v.toFixed(k).replace('.', en ? '.' : ',')
export const pct = (v?: number | null) => (v == null ? '—' : fmt(v * 100, 1) + '%')
export const ratio = (n: number, d: number) => (d ? pct(n / d) : '—')
export const label = (s: string) =>
  s?.startsWith('Unsigned') ? t('Bez potpisa [T039]', 'Unsigned [T039]') : s
export const script = (s: string) =>
  s === 'Latin' ? t('Latinica', 'Latin') : t('Ćirilica', 'Cyrillic')
export const citation = (d: Article) =>
  [
    d.id,
    d.article,
    t('br. ', 'no. ') + d.issue,
    d.date,
    d.pages && t('str. ', 'pp. ') + d.pages,
    script(d.script),
    d.tokens + t(' tokena', ' tokens'),
  ]
    .filter(Boolean)
    .join(' · ')
export const articleLabel = (d: Article) => d.id + ' · ' + label(d.literal) + ' — ' + d.title
export const sorted = (ps: Pair[]) => [...ps].sort((a, b) => (a.distance ?? 2) - (b.distance ?? 2))
export function strata() {
  return {
    all: t('Svi parovi', 'All pairs'),
    same: t('Isto pismo', 'Same script'),
    cross: t('Različita pisma', 'Cross-script'),
    Latin: t('Oba latinica', 'Both Latin'),
    Cyrillic: t('Oba ćirilica', 'Both Cyrillic'),
  } as Record<string, string>
}
export function inStratum(p: Pair, s: string) {
  return (
    s === 'all' ||
    (s === 'same'
      ? p.same_script
      : s === 'cross'
        ? !p.same_script
        : p.same_script && doc[p.a].script === s)
  )
}
const translit: Record<string, string> = {}
Array.from('абвгдђежзијклљмнњопрстћуфхцчџші').forEach(
  (c, i) =>
    (translit[c] = 'a b v g d đ e ž z i j k l lj m n nj o p r s t ć u f h c č dž š i'.split(' ')[i]),
)
export const fold = (v: string) =>
  Array.from(v.toLowerCase())
    .map((c) => translit[c] ?? c)
    .join('')
    .normalize('NFD')
    .replace(/\p{M}/gu, '')
    .replaceAll('đ', 'dj')
export const search = (hay: string, needle: string) =>
  fold(needle)
    .split(/\s+/)
    .every((x) => fold(hay).includes(x))
export const matches = (d: Article, s: string) =>
  search([d.id, d.article, d.title, d.literal, d.latin].join(' '), s)
export const primary = '#8c2737',
  teal = '#176d6c',
  ink = '#252722'
export const colors: Record<string, string> = {
  priority: primary,
  secondary: teal,
  withhold: '#a99f87',
  insufficient: '#ddd7cb',
  dependence: '#996314',
}
export const caseList = () => [
  {
    a: 'P. Bastajić',
    b: 'M. Dubravić',
    ids: ['T022', 'T034'],
    title: t('Veza između dva pisma', 'A link across scripts'),
    note: t(
      'Jedini prioritetni par na različitim pismima. Obe nominacije se oslanjaju na isti Bastajićev članak, T022. Zato nema nezavisne podrške iz više članaka na obe strane. Tema procesa i Radić u naslovima mogu uticati na sličnost.',
      'The only cross-script priority pair. Both nominations rely on the same Bastajić article, T022, so they provide no independent support across both bodies of work. The trials and references to Radić in the titles point to a shared subject.',
    ),
  },
  {
    a: 'P. Bastajić',
    b: 'M. Vladimirov',
    ids: ['T021', 'T022'],
    title: t('Najviše ponovljenih veza', 'Widest replication'),
    note: t(
      'Tri prioritetne i šest sekundarnih veza obuhvataju sva tri Bastajićeva i šest Vladimirovljevih članaka. Dva prioritetna para nemaju zajednički članak.',
      'Three priority and six secondary links span all three Bastajić articles and six Vladimirov articles. Two priority pairs share no article.',
    ),
  },
  {
    a: 'V. Nikolić',
    b: 'L. Perković',
    ids: ['T004', 'T019'],
    title: t('Najbliži par članaka', 'Closest individual pair'),
    note: t(
      'Oba teksta izdvajaju se redosledom „se je“, ali se razlikuju po zarezu ispred „da“ (21/26 prema 7/26). Svaki potpis ima samo jedan članak.',
      'Both texts stand out for “se je”, yet differ in commas before “da” (21/26 versus 7/26). Each signature has just one article.',
    ),
  },
  {
    a: 'Nikola Nenadović',
    b: 'M. Vladimirov',
    ids: ['T017', 'T042'],
    title: t('Hipoteza bez nominacije', 'A hypothesis without a nomination'),
    note: t(
      'Nijedno od 15 poređenja izvorne hipoteze nije prošlo prag. To ne dokazuje da su pisci različiti. Nenadović je zastupljen jednim tekstom.',
      'None of 15 comparisons for the original hypothesis met the thresholds. This cannot establish different writers. Nenadović has only one article.',
    ),
  },
]
export const triangle = ['T014', 'T021', 'T038']
export function download(blob: Blob, name: string) {
  const a = document.createElement('a')
  a.href = URL.createObjectURL(blob)
  a.download = 'atlas-' + name
  a.click()
  setTimeout(() => URL.revokeObjectURL(a.href), 5000)
}
export function csv(name: string, rows: Row[]) {
  if (!rows.length) return
  const keys = Object.keys(rows[0])
  function esc(v: any) {
    let s = String(v ?? '')
    if (typeof v === 'string' && /^[\s\u0000-\u001f]*[=+\-@]/.test(s)) s = "'" + s
    return '"' + s.replaceAll('"', '""') + '"'
  }
  download(
    new Blob(
      [
        '\ufeff',
        [keys, ...rows.map((r) => keys.map((k) => r[k]))].map((r) => r.map(esc).join(',')).join('\r\n'),
      ],
      { type: 'text/csv;charset=utf-8' },
    ),
    name + '.csv',
  )
}
export function svg(id: string) {
  const root = document.getElementById(id) as unknown as SVGSVGElement
  const copy = root.cloneNode(true) as SVGSVGElement
  const orig = root.querySelectorAll('*')
  copy.querySelectorAll('*').forEach((el, i) => {
    const style = getComputedStyle(orig[i])
    for (const p of [
      'fill',
      'stroke',
      'stroke-width',
      'opacity',
      'font-size',
      'font-weight',
      'font-family',
      'text-anchor',
      'stroke-dasharray',
    ])
      el.setAttribute(p, style.getPropertyValue(p))
    for (const p of ['tabindex', 'role', 'class', 'style']) el.removeAttribute(p)
  })
  copy.setAttribute('xmlns', 'http://www.w3.org/2000/svg')
  copy.setAttribute('width', String(root.viewBox.baseVal.width))
  copy.setAttribute('height', String(root.viewBox.baseVal.height))
  download(
    new Blob([new XMLSerializer().serializeToString(copy)], { type: 'image/svg+xml' }),
    id + '.svg',
  )
}
