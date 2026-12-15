import { CommaProfiles } from './CommaProfiles'
import { featureLabel } from './featureLabels'
import {
  useData,
  type Feature,
  doc,
  docs,
  groups,
  members,
  t,
  param,
  patch,
  readUrl,
  fmt,
  label,
  cellUrl,
  data,
  search,
  key,
  url,
  type Row,
  type Group,
} from './core'
import { Select, Heading, Switch, Reset, Export, Range, Empty, Stats, Section } from './ui'

function cats(): Record<string, string> {
  return {
    punct: t('Interpunkcija', 'Punctuation'),
    words: t('Funkcijske reči', 'Function words'),
    grammar: t('Gramatičke konstrukcije', 'Grammatical patterns'),
    orth: t('Pravopis i varijante', 'Spelling and variants'),
    chars: t('Nizovi znakova', 'Character patterns'),
    sentence: t('Rečenica', 'Sentence structure'),
    paragraph: t('Pasus', 'Paragraph structure'),
    diversity: t('Raznovrsnost rečnika', 'Vocabulary diversity'),
    abbr: t('Skraćenice i inicijali', 'Abbreviations and initials'),
    phrases: t('Frazeologija', 'Phraseology'),
  }
}
const examples = [
  'before:da/op:da',
  'bi:se je/words',
  'bi:zato jer/words',
  'sa / (s + sa)',
  'poslije / (posle + poslije)',
  'vrijeme / (vreme + vrijeme)',
  's. / s',
  'g:modal_da/modals',
  'MATTR50',
]
function describe(f: Feature) {
  const k = f.key,
    translated = featureLabel(k)
  if (translated) return translated
  if (k.startsWith('before:'))
    return t('Zarez ispred', 'Comma before') + ' “' + k.split(':')[1].split('/')[0] + '”'
  if (k.startsWith('mark:') || k.startsWith('glyph:'))
    return t('Znak po reči', 'Mark per word') + ' · ' + k.slice(k.indexOf(':') + 1, -6)
  if (k === 's. / s') return t('Tačka posle „s“', 'Period after “s”')
  if (k === 'MATTR50')
    return t('Raznovrsnost u prozorima od 50 reči', 'Diversity within 50-word windows')
  if (k === 'g:modal_da/modals') return t('„da“ posle modalnog izraza', '“da” after a modal')
  if (k === 'secondCl/sent') return t('Klitika na drugom mestu', 'Second-position clitic')
  return k.replace(/^(bi|tri|fw|abbr):/, '').replace('/words', '')
}
function findTerm(f: Feature) {
  if (f.key === 's. / s') return 's.'
  if (f.op === 'variant') return f.key.split(' ')[0]
  if (/^(fw|bi|tri|before|abbr):/.test(f.key)) return f.key.split(':')[1].split('/')[0]
  if (/^(mark|glyph):.\/words/.test(f.key)) return f.key.split('/')[0].slice(-1)
  return ''
}
export function Features() {
  const dataSet = useData<Feature[]>('features')
  if (!dataSet) return <p>…</p>
  const f = dataSet.find((x) => x.key === param('f', examples[0]))
  if (!f)
    return (
      <>
        <Empty />
        <Reset />
      </>
    )
  const mode = param('unit', 'article'),
    grouped = mode === 'literal' || mode === 'latin',
    raw = param('metric') === 'raw',
    useGroup = grouped && f.op !== 'sd',
    sel = param('id', 'T004')
  const term = param('filter')
  const options = dataSet.filter((r) => r.cat === f.cat && search(r.key + ' ' + describe(r), term))
  const change = (k: string) => patch({ f: k, filter: null })
  const rows = (useGroup ? groups(mode as Group) : docs.filter((d) => d.eligible).map((d) => d.id))
    .map((id) => {
      const src = useGroup ? members(id, mode as Group).filter((d) => d.eligible) : [doc[id]]
      const tuples = src.map((d) => f.v[d.id]).filter(Boolean)
      const num = tuples.reduce((n, r) => n + r[0], 0),
        den = tuples.reduce((n, r) => n + r[1], 0)
      const est = useGroup ? (den && den >= f.floor ? num / den : null) : (tuples[0]?.[2] ?? null)
      const link = useGroup
        ? url('features', { f: f.key, id: src[0]?.id })
        : readUrl(id, undefined, { term: findTerm(f) })
      return {
        id,
        feature: f.key,
        unit: useGroup ? mode : 'article',
        name: useGroup ? label(id) : id + ' · ' + label(doc[id].literal),
        n: tuples.length,
        num,
        den,
        est,
        v: raw ? (den ? num : null) : est,
        link,
      }
    })
    .sort((a, b) => (b.v ?? -1) - (a.v ?? -1))
  const valid = rows.filter((r) => r.v != null),
    max = Math.max(...valid.map((r) => r.v!), 0.000001)
  const bins = Array(20).fill(0)
  valid.forEach((r) => bins[Math.min(19, Math.floor((20 * r.v!) / max))]++)
  const rawLabel = f.op === 'sd' ? t('Zbir kvadrata', 'Sum of squares') : t('Brojilac', 'Numerator')
  const scope = useGroup ? t('Potpisi', 'Labels') : t('Članci', 'Articles')
  return (
    <>
      <Heading
        title={t('Jezičke odlike', 'Linguistic features')}
        actions={
          <>
            <Reset />
            <Export name="features" rows={rows.map(({ link, ...r }) => r)} />
          </>
        }
      >
        {t(
          'Pregled izmerenih navika u 41 članku dovoljne dužine. Izaberite odliku za pregled učestalosti i primera.',
          'Browse observed habits in 41 eligible articles. Choose a feature to inspect its frequency and examples.',
        )}
      </Heading>
      <div className="presets">
        {examples.map((k) => (
          <button key={k} aria-pressed={f.key === k} onClick={() => change(k)}>
            {describe(dataSet.find((r) => r.key === k)!)}
          </button>
        ))}
      </div>
      <div className="controls">
        <Select
          title={t('Oblast', 'Category')}
          value={f.cat}
          options={cats()}
          onChange={(cat) => change(dataSet.find((x) => x.cat === cat)!.key)}
        />
        <label className="field">
          <span>{t('Filter odlika', 'Filter features')}</span>
          <input type="search" value={term} onChange={(e) => patch({ filter: e.target.value }, true)} />
        </label>
        <Select
          title={t('Odlika', 'Feature') + ' · ' + options.length}
          value={options.includes(f) ? f.key : ''}
          options={{
            ...(!options.includes(f) ? { '': t('Izaberite…', 'Choose…') } : {}),
            ...Object.fromEntries(options.map((r) => [r.key, describe(r) + ' · ' + r.key])),
          }}
          onChange={(k) => k && change(k)}
        />
      </div>
      {!options.length && <Empty />}
      {f.cat === 'punct' && <CommaProfiles features={dataSet} current={f} choose={change} />}
      <div className="matrixLayout">
        <div>
          <Section
            title={describe(f)}
            actions={
              <Switch
                value={raw ? 'raw' : 'rate'}
                options={{ rate: t('Mera', 'Measure'), raw: rawLabel }}
                onChange={(metric) => patch({ metric })}
              />
            }
          >
            <div className="bar">
              <Switch
                options={{
                  article: t('Članci', 'Articles'),
                  ...(f.op !== 'sd'
                    ? {
                        latin: t('Zajedničko pismo', 'Common script'),
                        literal: t('Doslovno', 'Exact labels'),
                      }
                    : {}),
                }}
                value={useGroup ? mode : 'article'}
                onChange={(unit) => patch({ unit })}
              />
              <small>
                n = {valid.length} / {rows.length}
              </small>
            </div>
            <div className="rank header">
              <b>{scope}</b>
              <span>0　—　{fmt(max, raw ? 0 : 4)}</span>
              <b>{t('Odnos', 'Inputs')}</b>
              <b>{raw ? rawLabel : t('Mera', 'Measure')}</b>
            </div>
            {rows.map((r) => (
              <div className={'rank ' + (r.id === sel ? 'selected' : '')} key={r.id}>
                <button onClick={() => patch({ id: r.id })} aria-pressed={r.id === sel}>
                  {r.name}
                </button>
                <Range v={r.v == null ? null : r.v / max} highlight={r.id === sel} />
                <span>{r.n ? r.num + ' / ' + r.den : '—'}</span>
                {r.n ? (
                  <a className="textlink" title={t('Otvori', 'Open')} href={r.link}>
                    {fmt(r.v, raw ? 0 : 4)} ↗
                  </a>
                ) : (
                  <span>—</span>
                )}
              </div>
            ))}
          </Section>
        </div>
        <aside className="rail">
          <div className="kicker">{cats()[f.cat]}</div>
          <h3>{f.key}</h3>
          <div className="hist">
            {bins.map((v, i) => (
              <i key={i} style={{ height: (100 * v) / Math.max(1, ...bins) + '%' }} title={String(v)} />
            ))}
          </div>
          <div className="axis">
            <span>0</span>
            <span>{fmt(max, raw ? 0 : 4)}</span>
          </div>
          <p className="caption">
            {t(
              'Broj merenja po 20 jednakih intervala. Prag imenitelja',
              'Measurements in 20 equal bins. Denominator floor',
            )}{' '}
            · {f.floor}. {t('Crta označava nepoznatu vrednost.', 'A dash indicates no estimate.')}
          </p>
          {rows
            .filter((r) => r.id === sel)
            .map((r) => (
              <div key={r.id} className="note">
                <strong>{r.name}</strong>
                <p>
                  {r.n
                    ? t('Broj članaka', 'Articles') + ' · ' + r.n + ' · ' + r.num + ' / ' + r.den
                    : '—'}
                </p>
                {r.n > 0 && (
                  <a className="textlink" href={r.link}>
                    {useGroup ? t('Po člancima', 'Article view') : t('Otvori članak', 'Open article')} ↗
                  </a>
                )}
              </div>
            ))}
          <p>
            {useGroup
              ? t(
                  'Opisni zbir za potpis. Brojioce i imenioce svih članaka sabiramo pre primene praga, uključujući niže pojedinačne izloženosti.',
                  'Descriptive pooling by label. Sum counts and exposures before applying the floor, including low-exposure articles.',
                )
              : f.op === 'sd'
                ? t(
                    'Prikazani su zbir kvadrata, broj jedinica i zabeležena standardna devijacija.',
                    'Inputs show sum of squares and sample size beside the recorded standard deviation.',
                  )
                : t(
                    'Mera je količnik. Uslovne stope koriste broj stvarnih prilika.',
                    'The estimate is a ratio. Conditional rates use observed opportunities.',
                  )}
          </p>
          {f.key === 'MATTR50' && (
            <p>
              {t(
                'Zbir broja različitih reči kroz prozore, podeljen sa 50 puta broj prozora.',
                'Summed distinct word counts over windows divided by 50 times the window count.',
              )}
            </p>
          )}
          {f.cat === 'abbr' && (
            <p>
              {t(
                'Kod T002 (12/13) i T007 (10/10), „s“ često pripada nizu inicijala. To ograničava gramatičko tumačenje.',
                'In T002 (12/13) and T007 (10/10), “s” often belongs to dotted initials. This limits grammatical interpretation.',
              )}
            </p>
          )}
          {f.meta && (
            <p className="caption">
              {f.meta.family} · {f.meta.distance} · n = {f.meta.n_observed} · μ = {fmt(f.meta.mean, 5)}{' '}
              · σ = {fmt(f.meta.sd, 5)}
            </p>
          )}
          <small>
            {t(
              'Strelice vode na članak ili na pojedinačne vrednosti. Pretraga oblika u čitaonici ne ponavlja pravila merenja.',
              'Arrows open an article or individual values. Surface search in the reader does not reproduce extraction rules.',
            )}
          </small>
        </aside>
      </div>
    </>
  )
}
