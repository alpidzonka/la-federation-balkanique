import {
  data,
  doc,
  docs,
  pairs,
  param,
  patch,
  t,
  fmt,
  pct,
  families,
  key,
  pos,
  usable,
  readUrl,
  featureUrl,
  pairUrl,
  useData,
  type Pair,
  type Row,
  type Cell,
  type Witnesses,
} from './core'
import { Axis, Section, Range, Export, Switch, Empty, OptionDoc, Select } from './ui'
export const controls = (): Record<string, string> => ({
  distance: t('Osnovna mera', 'Primary distance'),
  fold_holdout: t('Bez preloma (fold)', 'Fold holdout'),
  strict: t('Strogi izbor', 'Strict view'),
  min750: '≥ 750',
  min1000: '≥ 1 000',
  without_F: '− F',
  without_C: '− C',
  without_P: '− P',
  without_S: '− S',
  FC: t('Samo F i C', 'F and C only'),
  erase_marks_FC: t('F i C bez znakova interpunkcije', 'F and C with marks erased'),
  ensemble_core: t('Osnovna interpunkcija', 'Core punctuation'),
  ensemble_noquotes: t('Bez odlika navodnika', 'No quote features'),
  strip_quotes: t('Brisanje navodnika', 'Quotes erased'),
  initials_audit_distance: t('Maskirani inicijali¹', 'Masked initials¹'),
  digraph: t('Spojeni digrafi', 'Joined digraphs'),
  with_orth: t('Uz pravopis', 'With orthography'),
  omit_dependents: t('Bez T004 i T009', 'Without T004 and T009'),
  Latin_latin: t('Latinica · latinicom', 'Latin · Latin'),
  Latin_native: t('Latinica · izvorno', 'Latin · native'),
  Cyrillic_latin: t('Ćirilica · latinicom', 'Cyrillic · Latin'),
  Cyrillic_native: t('Ćirilica · izvorno', 'Cyrillic · native'),
  worst_omit: t('Najveća udaljenost pri izostavljanju', 'Largest leave-one-out distance'),
  ...Object.fromEntries(
    Object.keys(families()).map((f) => [f + '_fraction', f + ' · ' + families()[f]]),
  ),
  content_tfidf_fraction: t('Sadržaj', 'Content'),
  clean_tfidf_fraction: t('Pročišćen sadržaj', 'Clean content'),
  political_tfidf_fraction: t('Politički rečnik', 'Political vocabulary'),
  MFW200_cosz_fraction: 'MFW 200 · Cosine Δ',
  sequence_fraction: t('Nizovi interpunkcije', 'Punctuation sequences'),
  orthography_fraction: t('Pravopis', 'Orthography'),
  fw_fraction: t('Funkcijske reči', 'Function words'),
  grammar_fraction: t('Gramatika', 'Grammar'),
})
export function PairChoice({ a, b }: { a: string; b: string }) {
  return (
    <div className="dual">
      <OptionDoc
        title={t('Članak A', 'Article A')}
        value={a}
        set={(a) => patch({ a, b, omit: null })}
        except={b}
      />
      <OptionDoc
        title={t('Članak B', 'Article B')}
        value={b}
        set={(b) => patch({ a, b, omit: null })}
        except={a}
      />
    </div>
  )
}
export function Robust({ p, c }: { p?: Pair; c?: Cell }) {
  const mode = param('spec', 'refits')
  const rows =
    mode === 'omit' && p
      ? Object.entries(p.omit || {}).map(([id, x]) => ({
          id,
          name: id + ' · ' + doc[id].latin,
          v: x as number,
          n: null,
          min: null,
          max: null,
        }))
      : Object.entries(controls())
          .filter(([k]) => (!c || c.controls[k]) && (mode === 'profiles') === k.endsWith('_fraction'))
          .map(([id, name]) => {
            const r = c?.controls[id]
            return {
              id,
              name,
              v: c ? r.median : p?.[id],
              n: r?.available,
              min: r?.minimum,
              max: r?.maximum,
            }
          })
  const base = p ? p.distance : c?.median_distance
  return (
    <Section
      title={t('Koliko je rezultat postojan?', 'How stable is the result?')}
      actions={
        <Export
          name="sensitivity"
          rows={rows.map((r) => ({
            ...r,
            comparison: p ? key(p.a, p.b) : c && key(c.group_a, c.group_b),
          }))}
        />
      }
    >
      <Switch
        value={mode}
        onChange={(spec) => patch({ spec })}
        options={{
          refits: t('Varijante analize', 'Specifications'),
          profiles: t('Pojedinačni profili', 'Individual profiles'),
          ...(p ? { omit: t('Izostavljen članak', 'Omitted article') } : {}),
        }}
      />
      <p>
        {mode === 'profiles'
          ? t(
              'Svaki red meri drugu vrstu bliskosti. Udeo u rangu je manji za bliže parove.',
              'Each row measures a different kind of proximity. Smaller fractional ranks indicate closer pairs.',
            )
          : mode === 'omit' && p
            ? t(
                'Svaki red izostavlja jedan drugi članak i ponavlja obračun za preostalih 40.',
                'Each row omits one other article and refits on the remaining 40.',
              )
            : t(
                'Crta označava primarnu meru. Strogi izbor (39), pragovi od 750 (34) i 1.000 tokena (22), kao i izbor po pismu menjaju skup za rangiranje. Vrednosti nisu neposredno uporedive.',
                'The line marks the primary score. Strict (39), minimum 750 (34), minimum 1,000 tokens (22) and script restrictions change the ranking pool. Values are not directly comparable.',
              )}
      </p>
      {c && (
        <p className="caption">
          {t(
            'Medijana i raspon za dostupne upotrebljive parove. Imenilac se menja sa izborom.',
            'Median and range among available usable pairs. Denominators vary by specification.',
          )}
        </p>
      )}
      <div className="plotRow">
        <b>{t('Mera', 'Measure')}</b>
        <Axis />
        <b>{c ? t('Medijana · n', 'Median · n') : t('Udaljenost', 'Distance')}</b>
      </div>
      {rows.map((r) => (
        <details key={r.id} className="spec">
          <summary className="plotRow">
            <span>+ {r.name}</span>
            <div className="track">
              {r.min != null && (
                <i style={{ left: r.min * 100 + '%', width: (r.max - r.min) * 100 + '%' }} />
              )}
              {base != null && mode !== 'profiles' && <b style={{ left: base * 100 + '%' }} />}
              <Range v={r.v} highlight={r.id === 'distance'} />
            </div>
            <strong>
              {fmt(r.v)}
              {c ? ' · ' + r.n : ''}
            </strong>
          </summary>
          <p>
            {r.id} · {fmt(r.v, 6)} {c && r.n > 0 && ' (' + fmt(r.min) + ' – ' + fmt(r.max) + ')'}{' '}
            {mode === 'omit' && p && <a href={readUrl(r.id)}>{doc[r.id].title} ↗</a>}
            {p && r.id === 'initials_audit_distance' && p.initRanks?.join(' ↔ ')}
          </p>
        </details>
      ))}
      <p className="caption">
        {t(
          '— Nema merenja. − P ostavlja strukturne tragove interpunkcije. Osnovni skup P zadržava šest čestih znakova i uslove za zarez. F i C bez znakova uklanja interpunkciju pre računanja. ¹ Naknadna provera. Nijedna kontrola ne menja odluku.',
          '— Unavailable. Removing P leaves structural traces of punctuation. Core P keeps six common marks and comma conditions. Erased F and C remove marks before extraction. ¹ Post-inspection audit. No control revises the decision.',
        )}
      </p>
    </Section>
  )
}
export function Stability({ p }: { p: Pair }) {
  return (
    <Section title={t('Ponovljena uzorkovanja', 'Repeated sampling')}>
      <p>
        {t(
          'Koliko često oba članka ostaju među prvih pet suseda jedan drugom? Svaka provera ima do 500 ponavljanja. To je mera postojanosti izbora.',
          'How often do the two articles stay in each other’s five nearest neighbors? Each check has up to 500 draws. This measures selection stability.',
        )}
      </p>
      <div className="tableScroll">
        <table>
          <thead>
            <tr>
              <th>{t('Postupak', 'Experiment')}</th>
              <th>{t('Uzajamnih prvih pet', 'Reciprocal top five')}</th>
              <th>{t('Udeo', 'Share')}</th>
              <th>{t('Medijana', 'Median')}</th>
            </tr>
          </thead>
          <tbody>
            {Object.entries({
              feature: t('60% odlika', '60% of features'),
              balanced: t('Po 500 tokena', '500 tokens each'),
              bootstrap: t('Blokovi sa vraćanjem', 'Block bootstrap'),
            }).map(([k, s]) => {
              const v = p[k + '_top5'],
                n = p[k + '_n']
              return (
                <tr key={k}>
                  <td>{s}</td>
                  <td>{v == null ? '—' : Math.round(v * n) + ' / ' + n}</td>
                  <td>
                    <div className="meter">
                      <i style={{ width: 100 * v + '%' }} />
                    </div>{' '}
                    {pct(v)}
                  </td>
                  <td>{fmt(p[k + '_median'])}</td>
                </tr>
              )
            })}
          </tbody>
        </table>
      </div>
      <p className="caption">
        {t(
          'Udeo pobeda nad deset neoznačenih suparnika, po smeru',
          'Win shares against ten unlabeled rivals, by direction',
        )}{' '}
        · {p.a} → {p.b} {pct(p.impostor)} / {p.b} → {p.a} {pct(p.impostor_reverse)}.{' '}
        {t('Zajednička grupa kroz pet preseka stabla', 'Co-membership across five tree cuts')} ·{' '}
        {pct(p.coassoc)} (n = {p.coassoc_n}).
      </p>
      {p.matched?.n_matched > 0 && (
        <p className="caption">
          {t('Parovi slične dužine', 'Length-matched reference pairs')} · n = {p.matched.n_matched},{' '}
          {t('medijana', 'median')} {fmt(p.matched.median_distance)},{' '}
          {t('bar toliko bliski', 'at least as close')} {pct(p.matched.share_as_close)}.
        </p>
      )}
    </Section>
  )
}
export function Evidence({ p }: { p: Pair }) {
  const w = useData<Witnesses>('witnesses', data.edition === 'private')
  const contexts = w?.contexts.filter((r) => key(r.a, r.b) === key(p.a, p.b))
  const strong = key(p.a, p.b) === 'T004–T019',
    tri = key(p.a, p.b) === 'T021–T038'
  const extras = strong
    ? [
        {
          kind: 'phrase',
          feature: 'bi:se je/words',
          num_a: 7,
          den_a: 1577,
          num_b: 4,
          den_b: 1476,
          num_others: 32,
          den_others: 42496,
        },
      ]
    : tri
      ? [
          {
            kind: 'phrase',
            feature: 'bi:zato jer/words',
            num_a: 6,
            den_a: 1855,
            num_b: 3,
            den_b: 1600,
            num_others: 6,
            den_others: 42094,
          },
        ]
      : []
  const labels: Row = {
    shared: t('Zajedničko odstupanje', 'Shared departure'),
    contrast: t('Razlika', 'Contrast'),
    comma_da: t('Zarez ispred „da“', 'Comma before “da”'),
    comma_i: t('Zarez ispred „i“', 'Comma before “i”'),
    comma: t('Zarezi po reči', 'Commas per word'),
    clitic: t('Klitika na drugom mestu', 'Second-position clitic'),
    phrase: t('Niz reči', 'Sequence'),
  }
  return (
    <Section
      title={t('Jezički tragovi', 'Linguistic evidence')}
      actions={
        <a className="textlink" href={readUrl(p.a, p.b)}>
          {t('Uporedno čitanje', 'Read side by side')} ↗
        </a>
      }
    >
      {p.a === 'T002' && p.b === 'T007' && (
        <p className="note">
          {t(
            'U T002 iza 12 od 13 primera „s“ sledi tačka. U T007 svih 10 ima tačku. Inicijali mogu da oponašaju predlog. Posle maskiranja inicijala rangovi su 1 i 2.',
            'In T002, 12 of 13 occurrences of “s” are dotted, as are all 10 in T007. Initials can mimic the preposition. Masking initials retains ranks 1 and 2.',
          )}{' '}
          {w && (
            <a className="textlink" href={readUrl(p.a, p.b, { term: 'S. H. S.' })}>
              T007 · S. H. S. ↗
            </a>
          )}
        </p>
      )}
      {strong && (
        <p className="note">
          {t(
            'Redosled „se je“ javlja se u 13 od 41 članka, ovde sedam i četiri puta. Ipak, od po 26 prilika za zarez ispred „da“, u prvom tekstu zarez stoji 21 put, u drugom samo 7. Ukupna bliskost u porodici P prikriva ovu razliku. Razlikuju se i sintaksička okruženja.',
            'The sequence “se je” occurs in 13 of 41 eligible articles, with seven and four instances here. Yet of 26 opportunities each, the first article has 21 commas before “da”, the second only 7. Overall proximity in P masks this difference. The clause environments also differ.',
          )}
        </p>
      )}
      {p.counts ? (
        <>
          <div className="tableScroll">
            <table>
              <thead>
                <tr>
                  <th>{t('Odlika', 'Feature')}</th>
                  <th>{p.a}</th>
                  <th>{p.b}</th>
                  <th>{t('Ostali', 'Others')}</th>
                  <th />
                </tr>
              </thead>
              <tbody>
                {[...extras, ...p.counts].map((r: Row) => (
                  <tr key={r.feature}>
                    <td>
                      <a className="textlink" href={featureUrl(r.feature, p.a)}>
                        {labels[r.kind]} ↗
                      </a>
                      <small>{r.feature}</small>
                    </td>
                    {['a', 'b', 'others'].map((k) => (
                      <td key={k}>
                        {r['num_' + k]} / {r['den_' + k]}
                      </td>
                    ))}
                    <td>
                      {w && /^(fw|bi|before|mark):/.test(r.feature) && (
                        <a
                          className="textlink"
                          href={readUrl(p.a, p.b, { term: r.feature.split(':')[1].split('/')[0] })}
                        >
                          {t('U tekstu', 'In text')} ↗
                        </a>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <p className="caption">
            {t(
              'Broj pojava prema rečima, prilikama ili potpunim rečenicama. Ostali članci čine zbirnu osnovu. Pretraga prikazuje oblike u tekstu, bez automatskog tumačenja sintakse.',
              'Counts per words, opportunities or complete sentences. Other articles supply the pooled reference. Text search shows surface forms without syntactic interpretation.',
            )}
          </p>
        </>
      ) : (
        <p>
          {t('Za ovaj par nema izdvojenih primera u evidenciji.', 'No curated examples for this pair.')}
        </p>
      )}
      {contexts?.length ? (
        <div className="contexts">
          <h3>
            {t('Provereni odlomci', 'Verified contexts')} · {contexts.length}
          </h3>
          {contexts.map((r, i) => (
            <a key={i} href={readUrl(p.a, p.b, { context: w!.contexts.indexOf(r) })}>
              <small>
                {r.document_id} §{r.segment} · [{r.start}, {r.end}) · {r.feature} ↗
              </small>
              <q>{r.text}</q>
            </a>
          ))}
        </div>
      ) : null}
      {p.contributions?.length > 0 && (
        <details>
          <summary>{t('Najveći izvori razlika', 'Largest sources of disagreement')}</summary>
          <p>
            {t(
              'Ovo su doprinosi udaljenosti unutar porodice (F) ili njenom kvadratu (C, P, S). Prikazani su najveći doprinosi.',
              'These contribute to within-family distance (F) or its square (C, P, S). Only the largest terms are shown.',
            )}
          </p>
          <div className="tableScroll">
            <table>
              <tbody>
                {p.contributions.map((r: Row) => (
                  <tr key={r.family + r.feature}>
                    <td>{r.family}</td>
                    <td>{r.feature}</td>
                    <td>
                      {fmt(r.contribution, 6)} / {fmt(r.sum_all, 6)}
                    </td>
                    <td>{pct(r.share)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </details>
      )}
    </Section>
  )
}
