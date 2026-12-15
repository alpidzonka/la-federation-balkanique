import { StudySources } from './References'
import { useState } from 'react'
import { ArrowRight, BookOpen } from 'lucide-react'
import {
  t,
  param,
  doc,
  data,
  docs,
  pairs,
  byPair,
  key,
  url,
  patch,
  readUrl,
  label,
  citation,
  cellUrl,
  pairUrl,
  caseList,
  groups,
  members,
  cell,
  inside,
  sorted,
  pos,
  usable,
  colors,
  decisions,
  fmt,
  pct,
  ratio,
  script,
  families,
  strata,
  type Pair,
  type Group,
  type Row,
} from './core'
import {
  Heading,
  Section,
  PairTable,
  Select,
  Mode,
  Stats,
  Tag,
  Axis,
  Empty,
  OptionDoc,
  Reset,
  Legend,
} from './ui'
import { PairChoice, Robust, Stability, Evidence } from './Robust'

function Distribution({ list }: { list: Pair[] }) {
  const [id, H] = useState('')
  const points = sorted(list.filter(usable)),
    layers: number[] = []
  if (!points.length) return <Empty>{t('Nema upotrebljivih parova.', 'No usable pairs.')}</Empty>
  const pick = byPair[id] || points[0]
  return (
    <>
      <div className="swarm">
        {points.map((p) => {
          const v = p.distance!,
            id = key(p.a, p.b)
          let j = layers.findIndex((x) => v - x > 0.045)
          if (j < 0) j = layers.length
          layers[j] = v
          return (
            <a
              key={id}
              href={pairUrl(p.a, p.b)}
              style={{ bottom: 16 * j + 4, left: v * 100 + '%', background: colors[p.decision] }}
              title={id + ' · ' + fmt(v)}
              aria-label={id + ' · ' + fmt(v)}
              onFocus={() => H(id)}
              onMouseEnter={() => H(id)}
            />
          )
        })}
        <div style={{ height: layers.length * 16 + 22 }} />
      </div>
      <Axis />
      <div className="bar">
        <a className="textlink" href={pairUrl(pick.a, pick.b)}>
          {key(pick.a, pick.b)} · {fmt(pick.distance)} <ArrowRight />
        </a>
        <Tag p={pick} />
      </div>
    </>
  )
}
function Signatures() {
  const g: Group = param('g') === 'literal' ? 'literal' : 'latin',
    names = groups(g)
  const x = names.includes(param('left')) ? param('left') : members('P. Bastajić')[0][g],
    y = names.includes(param('right')) ? param('right') : 'M. Dubravić'
  const a = members(x, g),
    b = members(y, g),
    c = cell(x, y, g),
    list = inside(x, y, g),
    ok = list.filter(usable),
    p = sorted(ok)[0],
    positive = list.filter(pos)
  const breadth = (s: string) => {
    const side = s === c.group_a ? 'a' : 'b',
      den = c['eligible_endpoints_' + side]
    return den
      ? c['positive_endpoints_' + side] + ' / ' + den + ' (' + pct(c['positive_coverage_' + side]) + ')'
      : '—'
  }
  const study = g === 'latin' && caseList().find((s) => key(s.a, s.b) === key(x, y))
  const flip = (ng: Group) => patch({ g: ng, left: a[0][ng], right: b[0][ng], spec: null })
  const update = (l: string, r: string) => patch({ left: l, right: r, spec: null })
  return (
    <>
      <div className="bar">
        <Mode g={g} change={flip} />
        <a className="textlink" href={url('matrix', { g, ref: x, order: 'ref' })}>
          {t('U matrici', 'In matrix')} ↗
        </a>
      </div>
      <div className="dual">
        <Select
          title={t('Potpis A', 'Signature A')}
          value={x}
          options={names}
          onChange={(v) => update(v, y)}
        />
        <Select
          title={t('Potpis B', 'Signature B')}
          value={y}
          options={names}
          onChange={(v) => update(x, v)}
        />
      </div>
      {study && (
        <p className="note">
          <strong>{study.title}.</strong> {study.note}
        </p>
      )}
      <Stats
        items={[
          [t('Članci A / B', 'Articles A / B'), a.length + ' / ' + b.length],
          [t('Upotrebljivo / svi', 'Usable / possible'), c.usable + ' / ' + c.pairs_all],
          [t('Medijana', 'Median'), fmt(c.median_distance)],
          [t('Raspon', 'Range'), fmt(c.min_distance) + ' – ' + fmt(c.max_distance)],
          [t('Prioritetne', 'Priority'), c.priority],
          [t('Sekundarne', 'Secondary'), c.secondary],
          [t('Udeo nominacija', 'Nomination rate'), ratio(positive.length, ok.length)],
        ]}
      />
      <p className="caption">
        {t('Bez nominacije', 'Abstentions')} · {c.abstain}　{t('Zavisnost', 'Dependence')} ·{' '}
        {c.dependence}　{t('Nedovoljna dužina', 'Too short')} · {c.insufficient}
      </p>
      <Section
        title={t('Raspodela po člancima', 'Distribution across articles')}
        actions={
          p && (
            <a className="button" href={pairUrl(p.a, p.b)}>
              {t('Najbliži par', 'Closest pair')} · {key(p.a, p.b)} <ArrowRight />
            </a>
          )
        }
      >
        <div className="two">
          <div>
            <p>
              <b>{label(x)}</b> · {breadth(x)}{' '}
              {x !== y && (
                <>
                  　<b>{label(y)}</b> · {breadth(y)}
                </>
              )}
            </p>
            <p>
              {t(
                'Udeo članaka s nominacijom među člancima koji učestvuju u upotrebljivim poređenjima.',
                'Coverage among distinct articles in usable comparisons for each label.',
              )}
            </p>
            {x !== y && (
              <p>
                {t(
                  'Najveći broj parova bez zajedničkog članka',
                  'Maximum pairs without a shared article',
                )}{' '}
                · <b>{c.disjoint_positive_edges ?? '—'}</b> ({t('samo prioritetne', 'priority only')} ·{' '}
                {c.disjoint_priority_edges ?? '—'}).
              </p>
            )}
            <p className="caption">
              {t(
                'Redovi su članci A, kolone članci B. Broj je udaljenost. × označava prekratak tekst, † zavisnost. Ponovljena poređenja dele isti tekst.',
                'Rows are A, columns B. Numbers show distance. × denotes short text and † dependence. Repeated comparisons share the same text.',
              )}
            </p>
          </div>
          <div>
            <Legend />
            <Distribution key={key(x, y)} list={list} />
            <p className="caption">
              {t(
                'Svaka tačka predstavlja jedan upotrebljiv par. Visina razdvaja obližnje vrednosti.',
                'Each dot is one usable pair. Height separates nearby values.',
              )}
            </p>
          </div>
        </div>
        <div className="tableScroll" tabIndex={0}>
          <table className="miniTable">
            <thead>
              <tr>
                <th>A / B</th>
                {b.map((d) => (
                  <th key={d.id}>
                    <a href={readUrl(d.id)} title={d.title}>
                      {d.id}
                    </a>
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {a.map((d) => (
                <tr key={d.id}>
                  <th>
                    <a href={readUrl(d.id)} title={d.title}>
                      {d.id}
                    </a>
                  </th>
                  {b.map((e) => {
                    const q = byPair[key(d.id, e.id)]
                    return (
                      <td key={e.id}>
                        {q ? (
                          <a
                            className={q.decision}
                            href={pairUrl(q.a, q.b)}
                            title={d.title + ' × ' + e.title + ' · ' + decisions()[q.decision]}
                          >
                            {q.decision === 'insufficient'
                              ? '×'
                              : q.decision === 'dependence'
                                ? '†'
                                : fmt(q.distance)}
                          </a>
                        ) : (
                          '—'
                        )}
                      </td>
                    )
                  })}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Section>
      {list.length > 0 && (
        <>
          <Section title={t('Pismo i tema', 'Script and topic')}>
            <p>
              {c.content_decile_count} / {ok.length}{' '}
              {t(
                'upotrebljivih parova je u sadržinski najbližoj desetini, među njima',
                'usable pairs are in the closest content decile, including',
              )}{' '}
              {c.priority_content_decile}{' '}
              {t(
                'prioritetnih. Zajednička tema može približiti članke.',
                'priority pairs. Shared subject matter can bring articles closer.',
              )}
            </p>
            <div className="tableScroll">
              <table>
                <thead>
                  <tr>
                    <th>{t('Pismo', 'Script')}</th>
                    <th>n</th>
                    <th>{t('Medijana', 'Median')}</th>
                    <th>{t('Raspon', 'Range')}</th>
                    <th>{t('Prioritetne', 'Priority')}</th>
                    <th>{t('Sekundarne', 'Secondary')}</th>
                  </tr>
                </thead>
                <tbody>
                  {Object.entries(c.strata as Record<string, Row>).map(([k, r]) => (
                    <tr key={k}>
                      <td>{strata()[k]}</td>
                      <td>{r.usable}</td>
                      <td>{fmt(r.median)}</td>
                      <td>
                        {fmt(r.min)} – {fmt(r.max)}
                      </td>
                      <td>{r.priority}</td>
                      <td>{r.secondary}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </Section>
          <Section title={t('Svi parovi članaka', 'All article pairs')}>
            <PairTable list={list} />
          </Section>
          {ok.length > 0 && <Robust c={c} />}
        </>
      )}
      {list.length === 0 && (
        <a className="textlink" href={readUrl(a[0].id)}>
          {a[0].title} ↗
        </a>
      )}
    </>
  )
}

function FamilyPlot({ p }: { p: Pair }) {
  return (
    <Section title={t('Četiri porodice odlika', 'Four feature families')}>
      <p>
        {t(
          'Stubići prikazuju svih 820 parova dovoljne dužine u 40 jednakih intervala. Tačka je simetrični udeo u rangu izabranog para. Sirove mere imaju različite skale.',
          'Bars show all 820 length-eligible pairs in 40 equal bins. The dot marks the selected pair’s symmetric fractional rank. Raw measures use different scales.',
        )}
      </p>
      {Object.entries(families()).map(([f, name]) => {
        const id = f + '_fraction',
          v = p[id],
          bins = Array(40).fill(0)
        pairs.forEach((q) => {
          if (q[id] != null) bins[Math.min(39, Math.floor(q[id] * 40))]++
        })
        return (
          <div className="familyRow" key={id}>
            <div>
              <h3>
                {f} · {name}
              </h3>
              <small>
                {f === 'F' ? '1 − cos' : f === 'C' ? 'Hellinger' : 'RMS'} · {fmt(p.raw?.[f], 5)}
              </small>
            </div>
            <div>
              <div className="hist" title={name + ' ' + fmt(v, 6)}>
                {bins.map((n, i) => (
                  <i
                    key={i}
                    style={{ height: (100 * n) / Math.max(...bins) + '%' }}
                    title={String(n)}
                  />
                ))}
                <b style={{ left: v * 100 + '%' }} />
              </div>
              <Axis />
            </div>
            <div>
              <strong>{fmt(v)}</strong>
              <small>
                {p.support.includes(f)
                  ? t('Podrška', 'Support')
                  : p.opposition.includes(f)
                    ? t('Protivreči', 'Opposition')
                    : t('Između', 'Intermediate')}
              </small>
            </div>
          </div>
        )
      })}
      <p className="caption">
        {t(
          'Podrška ≤ 0,25 · protivrečnost ≥ 0,75. Nijedna mera nije verovatnoća autorstva.',
          'Support ≤ 0.25 · opposition ≥ 0.75. No score is an authorship probability.',
        )}
      </p>
    </Section>
  )
}
export function Caveat({ p }: { p: Pair }) {
  const texts: Row = {
    T012: t('paralelni bugarski tekst', 'parallel Bulgarian text'),
    T019: t('nemački završetak', 'German ending'),
    T042: t('oštećen nemački tekst', 'damaged German text'),
  }
  return (
    <div className="caption">
      {p.reporting && (
        <p>{t('Izveštavanje o drugom tekstu u paru.', 'Reporting on the other text in the pair.')}</p>
      )}
      {p.match && (
        <p>
          {t('Zajednički niz reči', 'Exact shared words')} · {p.match.words} ({p.a} §{p.match.segment_a}{' '}
          +{p.match.offset_a} / {p.b} §{p.match.segment_b} +{p.match.offset_b})
        </p>
      )}
      {[p.a, p.b]
        .filter((id) => texts[id])
        .map((id) => (
          <p key={id}>
            {id} · {texts[id]}.{' '}
            {t('Smer prevoda nije utvrđen.', 'Direction of translation is unknown.')}
          </p>
        ))}
      {p.length_ratio >= 2 && (
        <p>
          {t('Dužine se razlikuju najmanje dvostruko.', 'Lengths differ by a factor of two or more.')}
        </p>
      )}
    </div>
  )
}
function Articles() {
  const a = param('a', 'T004'),
    b = param('b', 'T019'),
    p = byPair[key(a, b)]
  if (!p) return <Empty />
  return (
    <>
      <PairChoice a={a} b={b} />
      {a !== p.a && (
        <p className="caption">
          {t(
            'Radi čitanja usmerenih rangova, par prikazujemo po redosledu oznaka u istraživanju.',
            'Results follow the original ID order to preserve rank direction.',
          )}
        </p>
      )}
      <div className="two docHeads">
        {[p.a, p.b].map((id) => {
          const d = doc[id]
          return (
            <a key={id} href={readUrl(id)}>
              <div className="kicker">{label(d.literal)}</div>
              <h2>{d.title} ↗</h2>
              <small>
                {citation(d)} · {d.words} {t('reči', 'words')}
              </small>
            </a>
          )
        })}
      </div>
      <div className="bar">
        <a className="textlink" href={cellUrl(doc[p.a].latin, doc[p.b].latin)}>
          {t('Poređenje potpisa', 'Compare signatures')} ↗
        </a>
        <a className="button" href={readUrl(p.a, p.b)}>
          <BookOpen />
          {t('Uporedno čitanje', 'Read side by side')}
        </a>
      </div>
      <Section title={t('Zamrznuta odluka', 'Frozen decision')} actions={<Tag p={p} />}>
        <Stats
          items={[
            [t('Udaljenost', 'Distance'), fmt(p.distance, 5)],
            [p.a + ' → ' + p.b, p.rank_ab ?? '—'],
            [p.b + ' → ' + p.a, p.rank_ba ?? '—'],
            [t('Podrška', 'Support'), p.support || '—'],
            [t('Protivreči', 'Opposition'), p.opposition || '—'],
            [t('Rang sadržaja', 'Content rank'), fmt(p.content_tfidf_fraction)],
          ]}
        />
        <p>
          {p.same_script
            ? t('Isto izvorno pismo.', 'Same original script.')
            : t('Različita izvorna pisma.', 'Different original scripts.')}{' '}
          {p.content_top_decile
            ? t('U najbližoj desetini parova po sadržaju.', 'In the closest tenth by content.')
            : p.distance !== null
              ? t('Van najbliže desetine po sadržaju.', 'Outside the closest tenth by content.')
              : ''}{' '}
          {p.decision === 'withhold' &&
            t(
              'Izostanak nominacije ne dokazuje različito autorstvo.',
              'Abstention cannot establish different writers.',
            )}
          {p.decision === 'dependence' &&
            t(
              'Isključeno iz zbirnih mera zbog zavisnosti.',
              'Excluded from aggregates due to dependence.',
            )}
        </p>
        <Caveat p={p} />
      </Section>
      {p.distance == null ? (
        <Empty>
          {t(
            'Najmanje jedan članak ima manje od 500 tokena. Nema primarnog merenja.',
            'At least one text has fewer than 500 tokens. No primary measurement.',
          )}
        </Empty>
      ) : (
        <>
          <FamilyPlot p={p} />
          <Evidence p={p} />
          <Stability p={p} />
          <Robust p={p} />
        </>
      )}
    </>
  )
}
function Register() {
  const choice = param('decision'),
    id = param('id')
  const list = pairs.filter(
    (p) => (!choice || p.decision === choice) && (!id || [p.a, p.b].includes(id)),
  )
  return (
    <>
      <div className="dual">
        <Select
          title={t('Odluka', 'Decision')}
          value={choice}
          options={{ '': t('Sve', 'All'), ...decisions() }}
          onChange={(decision) => patch({ decision })}
        />
        <OptionDoc
          value={id}
          title={t('Članak', 'Article')}
          empty={t('Svi', 'All')}
          set={(id) => patch({ id })}
        />
      </div>
      <p className="caption">
        {t(
          'Manja udaljenost znači veću bliskost. Strelice označavaju smer ranga. Sadržaj je simetrični rang udaljenosti TF-IDF.',
          'Smaller distances indicate closer pairs. Arrows give rank direction. Content is the symmetric TF-IDF distance rank.',
        )}
      </p>
      <PairTable list={list} limit={50} />
    </>
  )
}
export function Lab() {
  const view = param('view', param('a') ? 'articles' : 'signatures')
  return (
    <>
      <Heading
        title={t('Poređenje članaka', 'Article comparison')}
        actions={
          <>
            <StudySources />
            <Reset />
          </>
        }
      />
      <div className="tabs">
        {Object.entries({
          signatures: t('Dva potpisa', 'Two signatures'),
          articles: t('Dva članka', 'Two articles'),
          all: t('Registar · 946', 'Register · 946'),
        }).map(([k, s]) => (
          <a key={k} aria-current={view === k ? 'page' : undefined} href={url('lab', { view: k })}>
            {s}
          </a>
        ))}
      </div>
      {view === 'all' ? <Register /> : view === 'articles' ? <Articles /> : <Signatures />}
    </>
  )
}
