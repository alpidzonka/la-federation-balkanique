import { MethodReferences, PeriodicalCatalog } from './References'
import { median } from 'd3'
import {
  t,
  doc,
  docs,
  pairs,
  data,
  byPair,
  url,
  readUrl,
  pairUrl,
  key,
  param,
  patch,
  fmt,
  pct,
  search,
  strata,
  families,
  type Row,
} from './core'
import { Heading, Reset, Section, Stats, Switch, Select, PairTable, Export, Empty } from './ui'
import { PairChoice, Robust, Stability } from './Robust'
import { Caveat } from './Lab'

const percent = (v: number) => pct(v)
function Grid({ rows, cols, name }: { rows: Row[]; cols: Record<string, string>; name: string }) {
  return (
    <>
      <div className="bar">
        <small>n = {rows.length}</small>
        <Export name={name} rows={rows} />
      </div>
      <div className="tableScroll" tabIndex={0}>
        <table>
          <thead>
            <tr>
              {Object.values(cols).map((s, i) => (
                <th key={i}>{s}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {rows.map((r, i) => (
              <tr key={i}>
                {Object.keys(cols).map((k) => (
                  <td key={k}>
                    {typeof r[k] === 'number' && !Number.isInteger(r[k]) ? fmt(r[k], 4) : (r[k] ?? '—')}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </>
  )
}
function Continuity() {
  const rows = ['F', 'C', 'P', 'S', 'ensemble', 'content'].map((metric) => {
    const q = data.continuity.filter((r) => r.metric === metric)
    return {
      metric,
      n: q.length,
      median: median(q, (r) => r.own_rank),
      first: q.filter((r) => r.own_rank <= 1).length,
      top5: q.filter((r) => r.own_rank <= 5).length,
    }
  })
  return (
    <>
      <Section
        title={t(
          'Možemo li prepoznati drugi deo članka?',
          'Can we retrieve the other end of an article?',
        )}
        actions={<Export name="continuity" rows={data.continuity} />}
      >
        <p>
          {t(
            'Prvih i poslednjih 500 tokena u 22 članka daju 44 upita u oba smera. Preostalih 19 članaka određuje rečnik i skale. Prikazan je broj upita koji nalaze drugi deo među prvih pet.',
            'First and last 500 tokens of 22 articles give 44 queries in both directions. The other 19 articles determine vocabulary and scaling. Bars count queries finding the other end among the top five.',
          )}
        </p>
        {rows.map((r) => (
          <div key={r.metric} className="plotRow">
            <b>
              {families()[r.metric] ||
                (r.metric === 'content' ? t('Sadržaj', 'Content') : t('Zbirna mera', 'Combined'))}
            </b>
            <div className="meter">
              <i
                style={{
                  width: (100 * r.top5) / r.n + '%',
                  background: r.metric === 'content' ? 'var(--ruby)' : '',
                }}
              />
            </div>
            <strong>
              {r.top5} / {r.n}
            </strong>
          </div>
        ))}
        <p className="note">
          {t(
            'Sadržaj sam pronalazi drugi deo na prvom mestu u 25 od 44 slučaja, zbirna stilska mera u 11. Kontinuitet teme može objasniti uspeh. Ovo nije validacija autorstva.',
            'Content alone ranks the other end first in 25 of 44 cases, the combined style measure in 11. Topic continuity can explain success. This does not validate authorship.',
          )}
        </p>
        <Grid
          rows={rows}
          name="continuity-summary"
          cols={{
            metric: t('Mera', 'Metric'),
            n: t('Upiti', 'Queries'),
            median: t('Medijana ranga', 'Median rank'),
            first: t('Prvo mesto', 'First'),
            top5: t('Prvih pet', 'Top five'),
          }}
        />
      </Section>
      <Section
        title={t('Promenljivost grupa', 'Clustering sensitivity')}
        actions={
          <Select
            title={t('Presek stabla', 'Tree cut')}
            options={['4', '8', '12', '16', '20']}
            value={param('cut', '8')}
            onChange={(cut) => patch({ cut })}
          />
        }
      >
        <p>
          {t(
            'Pri preseku na osam grupa, 89,3% parova u istoj grupi pri prosečnom povezivanju dele pismo. Žakarov indeks računa zajedničke parove podeljene unijom parova iz dva stabla. Mali indeks znači da izbor postupka menja grupe.',
            'At the eight-group cut, 89.3% of co-members under average linkage share script. Jaccard divides shared co-member pairs by their union across trees. Low values indicate sensitivity to linkage.',
          )}
        </p>
        <Grid
          name="clusters"
          rows={data.clusters.filter((r) => r.cut === +param('cut', '8'))}
          cols={{
            tree: t('Stablo', 'Tree'),
            cut: t('Presek', 'Cut'),
            same_group: t('Parovi u grupama', 'Co-member pairs'),
            within_script: t('Udeo istog pisma', 'Same-script share'),
            jaccard_with_average: t('Žakar prema prosečnom', 'Jaccard vs average'),
          }}
        />
        <p>
          {t(
            'Prve dve glavne komponente opisuju samo 18,7% varijacije. MDS ima 20 negativnih sopstvenih vrednosti, što ograničava geometrijsko tumačenje projekcije.',
            'The first two principal components capture only 18.7% of variation. MDS has 20 negative eigenvalues, limiting geometric interpretation.',
          )}
        </p>
        <a className="textlink" href={url('network', { view: 'PC' })}>
          {t('Pogledajte projekcije', 'Inspect projections')} ↗
        </a>
      </Section>
    </>
  )
}
function Confounds() {
  const filter = param('filter')
  return (
    <>
      <Section title={t('Pismo, tema i dužina', 'Script, topic and length')}>
        <p>
          {t(
            'Najbliži susedi dele pismo u 80,5% izbora prema 52,4% raspoloživih suseda (prosek za 41 članak). Od 13 prioritetnih parova, 12 deli pismo, a pet pripada najbližoj desetini po sadržaju.',
            'Nearest neighbors share script in 80.5% of choices versus 52.4% of available rivals, averaged across 41 anchors. Of 13 priority pairs, 12 share script and five fall in the closest content decile.',
          )}
        </p>
        <p>
          {t(
            'Za C je korelacija udaljenosti sa logaritmom geometrijske sredine dužina −0,800. Dva duga teksta mogu biti bliža već zbog većeg uzorka zajedničkog jezika. Koeficijenti su opisni, parovi dele članke.',
            'For C, distance correlates −0.800 with log geometric mean length. Two long texts can look closer simply through fuller sampling of the shared language. Correlations are descriptive because pairs share articles.',
          )}
        </p>
        <label className="field">
          <span>{t('Filter analiza', 'Filter runs')}</span>
          <input
            type="search"
            value={filter}
            placeholder="principal, P_core, without_C…"
            onChange={(e) => patch({ filter: e.target.value }, true)}
          />
        </label>
        <Grid
          name="confounds"
          rows={data.confounds.filter((r) =>
            filter
              ? search(r.run, filter)
              : [
                  'principal',
                  'F',
                  'C',
                  'P',
                  'S',
                  'P_core',
                  'without_C',
                  'without_P',
                  'erase_marks_FC',
                  'strict',
                  'min750',
                  'min1000',
                ].includes(r.run),
          )}
          cols={{
            run: t('Analiza', 'Run'),
            overlap: t('Presek parova', 'Pair overlap'),
            NN_same: t('Sused · isto pismo', 'Neighbor · same script'),
            expected_same: t('Dostupno', 'Available'),
            rho_content: 'ρ ' + t('sadržaj', 'content'),
            rho_log_mean: 'ρ ' + t('dužina', 'length'),
            rho_log_gap: 'ρ ' + t('razlika dužina', 'length gap'),
            rho_principal: 'ρ ' + t('osnovna', 'primary'),
          }}
        />
        <p className="caption">
          {t(
            'ρ je Spirmanova korelacija. Pretraga obuhvata sve zabeležene analize. Podrazumevani prikaz je uži izbor. U izvornom ćiriličnom podskupu najveća promena pri transliteraciji je 0,0521.',
            'ρ is Spearman correlation. Search covers every recorded run. A subset appears by default. The maximum transliteration shift within the original Cyrillic subset is 0.0521.',
          )}
        </p>
      </Section>
      <Section title={t('Da li isti potpis menja sliku?', 'Does sharing a label change the picture?')}>
        <p>
          {t(
            'Poređenja 817 upotrebljivih parova prema pismu i zajedničkom zapisu potpisa. Samo četiri para istog potpisa prelaze granicu pisma. Redovi se preklapaju.',
            'The 817 usable pairs by script and common-script labels. Only four same-label pairs cross scripts. Rows overlap.',
          )}
        </p>
        <Grid
          name="signature-diagnostics"
          rows={data.signatureStats.map((r) => ({
            ...r,
            script_relation: strata()[r.script_relation],
            signature_relation:
              r.signature_relation === 'same' ? t('Isti', 'Same') : t('Različiti', 'Different'),
          }))}
          cols={{
            script_relation: t('Pismo', 'Script'),
            signature_relation: t('Potpisi', 'Labels'),
            eligible: 'n',
            median_distance: t('Medijana', 'Median'),
            priority: t('Prioritetne', 'Priority'),
            secondary: t('Sekundarne', 'Secondary'),
            positive_rate: t('Udeo', 'Rate'),
          }}
        />
      </Section>
      <Section title={t('Uticaj pojedinačnog članka', 'Single-article influence')}>
        <p>
          {t(
            'Najviše promena izaziva izostavljanje T008. Kod osam od preostalih 40 članaka nov skup najbližih suseda nema nijednog člana prvobitnog preostalog skupa.',
            'Omitting T008 produces the most changes. For eight of the other 40 articles the new nearest set shares no member with the surviving original nearest set.',
          )}
        </p>
        <details>
          <summary>
            {t('Pregled izostavljanja i drugih izmena', 'Review omissions and other changes')}
          </summary>
          <Grid
            name="influence"
            rows={data.influence}
            cols={{
              run: t('Analiza', 'Run'),
              n: 'n',
              NN_changed: t('Promene suseda', 'Neighbor changes'),
              median_shift: t('Medijana promene', 'Median shift'),
              max_shift: t('Najveća promena', 'Maximum shift'),
              a: 'A',
              b: 'B',
            }}
          />
        </details>
      </Section>
      <Section
        title={t('Zavisni tekstovi i paralelna izdanja', 'Dependent texts and parallel witnesses')}
      >
        <p>
          {t(
            'Tri para su izdvojena zbog izveštavanja ili zajedničkog odlomka. Za T012, T019 i T042 postoje paralelni tekstovi na drugom jeziku. Nepoznat smer prevoda ograničava tumačenje.',
            'Three pairs were withheld for reporting or shared text. T012, T019 and T042 have parallel material in other languages. Translation direction remains uncertain.',
          )}
        </p>
        {pairs
          .filter((p) => p.decision === 'dependence')
          .map((p) => (
            <div key={p.a}>
              <a className="textlink" href={pairUrl(p.a, p.b)}>
                {key(p.a, p.b)} ↗
              </a>
              <Caveat p={p} />
            </div>
          ))}
        <div className="presets">
          {['T012', 'T019', 'T042'].map((id, i) => (
            <a key={id} href={readUrl(id)} className="small">
              {id} ·{' '}
              {
                [
                  t('bugarski', 'Bulgarian'),
                  t('nemački završetak', 'German ending'),
                  t('oštećen nemački tekst', 'damaged German'),
                ][i]
              }{' '}
              ↗
            </a>
          ))}
        </div>
      </Section>
      <Section
        title={t(
          'Prioritetni parovi u najbližoj desetini po sadržaju',
          'Priority pairs in the closest decile by content',
        )}
      >
        <PairTable list={pairs.filter((p) => p.decision === 'priority' && p.content_top_decile)} />
      </Section>
    </>
  )
}
export function Diagnostics() {
  const tab = param('tab', 'confounds'),
    a = param('a', 'T004'),
    b = param('b', 'T019'),
    p = byPair[key(a, b)]
  return (
    <>
      <Heading title={t('Dijagnostika', 'Diagnostics')} actions={<Reset />} />
      <Switch
        options={{
          confounds: t('Mogući uticaji', 'Confounds'),
          validation: t('Delovi članaka i grupe', 'Article splits and clusters'),
          pair: t('Provera para', 'Pair sensitivity'),
        }}
        value={tab}
        onChange={(tab) => patch({ tab })}
      />
      {tab === 'pair' && p ? (
        <>
          <PairChoice a={a} b={b} />
          <a className="textlink" href={pairUrl(a, b)}>
            {t('Ceo nalaz', 'Full finding')} ↗
          </a>
          {p.distance == null ? (
            <Empty>{t('Prekratak tekst.', 'Insufficient length.')}</Empty>
          ) : (
            <>
              <Robust p={p} />
              <Stability p={p} />
            </>
          )}
        </>
      ) : tab === 'validation' ? (
        <Continuity />
      ) : (
        <Confounds />
      )}
    </>
  )
}

function glossary() {
  return [
    [
      t('Slepi nacrt i otkrivanje potpisa', 'Blind design and signature unblinding'),
      t(
        'Pre poređenja zamrznuti su postupak i pravila izbora. Tek posle zaključavanja nalaza dodati su štampani potpisi.',
        'The procedure and selection rules were locked before comparison. Printed labels were added after the results were sealed.',
      ),
      t(
        'Doslovni zapis daje 19 grupa. Zajedničko pismo spaja samo М. Дубравић i M. Dubravić u jednu od 18 grupa. T039 nema potpis i ostaje zasebna oznaka. Na dijagonali se svaki neuređen par računa jednom, bez samopoređenja. Medijana se računa samo za upotrebljive parove.',
        'Exact labels give 19 groups. Common script joins only М. Дубравић and M. Dubravić into one of 18 groups. Unsigned T039 keeps its own label. Diagonals count each unordered pair once, excluding self. Medians use usable pairs only.',
      ),
    ],
    [
      t('Korpus i transliteracija', 'Corpus and transliteration'),
      t(
        'Od 46.350 tokena razdvojenih belinama, reči se izdvajaju kao nizovi slova. Preko prekida nema spajanja.',
        'There are 46,350 whitespace tokens. Lexical words are runs of letters. Nothing is joined across gaps.',
      ),
      t(
        'Glavna analiza koristi latinicu za 27 izvorno ćiriličnih i 17 latiničnih tekstova. U glavni skup ulazi 26 i 15. Poređenja na izvornom pismu i svođenje lj, nj, dž na jedan znak su kontrole. Samo unutrašnje granice odsečaka potvrđuju potpune pasuse. Početna slova, skraćenice, brojevi i datumi ograničavaju prepoznavanje kraja rečenice.',
        'The main analysis uses Latin for 27 originally Cyrillic and 17 Latin texts. The principal set includes 26 and 15 respectively. Native-script and merged lj, nj, dž fits are controls. Only internal breaks can bound complete paragraphs. Initials, abbreviations, numbers and dates constrain recognition of sentence stops.',
      ),
    ],
    [
      t('Pragovi dužine', 'Length thresholds'),
      t(
        'Kratak članak pruža manje prilika da se uoči navika. Prag od 500 tokena određuje 41 članak u glavnom skupu.',
        'Short articles offer fewer opportunities to observe a habit. A 500-token threshold defines the principal 41.',
      ),
      t(
        'Ispod 500 su tri, od 500 do 999 je 19, od 1.000 do 1.499 je 12, a od 1.500 je 10 članaka. Operativne kategorije ne garantuju pouzdanost. Strogi izbor dodatno gubi T023 i T026.',
        'Three articles fall below 500, 19 in 500–999, 12 in 1,000–1,499 and ten at 1,500 or above. These operational strata guarantee no reliability. The strict view also loses T023 and T026.',
      ),
    ],
    [
      t('F · funkcijske reči i gramatika', 'F · function words and grammar'),
      t(
        'Česte gramatičke reči i njihovi sledovi daju porediv profil. Pravila prepoznaju oblike, uz moguću višeznačnost.',
        'Frequent grammatical words and their sequences yield comparable profiles. Rules identify surface patterns with possible ambiguity.',
      ),
      t(
        '65 pojedinačnih reči, 15 dvočlanih nizova i 17 gramatičkih stopa. Reč „je“ može biti pomoćni glagol ili zamenica. Nije svako „da“ dopuna glagola. Nema automatske sintaksičke analize.',
        '65 unigrams, 15 bigrams and 17 grammatical rates. “je” may be an auxiliary or a pronoun. “da” need not introduce a verb complement. No automatic parsing.',
      ),
    ],
    [
      t('Barouzova delta i kosinusna delta', 'Burrows’s Delta and Cosine Delta'),
      t(
        'Merenja na različitim skalama izražavaju se odstupanjem od proseka. U F se porede smerovi tako dobijenih profila.',
        'Measurements on different scales are expressed relative to their means. F compares the directions of the resulting profiles.',
      ),
      'z = (x − μ) / s · Δ = mean |zᵢ − zⱼ| · Δcos = 1 − (zᵢ · zⱼ) / (‖zᵢ‖ ‖zⱼ‖). ' +
        t(
          'Koristi se uzoračka standardna devijacija. Dodatni leksički profili sadrže 50, 100, 150, 200, 300 ili 500 najčešćih reči.',
          'Scaling uses sample standard deviation. Supplementary lexical profiles take 50, 100, 150, 200, 300 or 500 most frequent words.',
        ),
    ],
    [
      t('C · maskiranje i Helingerova udaljenost', 'C · masking and Hellinger distance'),
      t(
        'Skraćeni zapisi reči potiskuju deo sadržaja. I dalje su osetljivi na temu i dužinu.',
        'Distorted word forms suppress some content. They remain sensitive to topic and length.',
      ),
      t(
        'Funkcijske reči postaju @, ostale sa velikim početnim slovom ^, brojevi #. Druge reči čuvaju do dva završna slova uz jednu do pet zvezdica. Poredi se 1.558 nizova dužine 3–6. Raspodele p i q imaju zbir 1.',
        'Inventory words become @, other initial capitals ^ and numbers #. Other words keep up to two final letters after one to five asterisks. The 1,558 strings have lengths 3–6. Distributions p and q each sum to one.',
      ) + ' H = ‖√p − √q‖ / √2.',
    ],
    [
      t('P i S · interpunkcija i struktura', 'P and S · punctuation and structure'),
      t(
        'Zarezi se mere i prema konkretnim prilikama. Strukturu opisuju dužine, otvaranja i drugi obrasci.',
        'Comma rates also use specific opportunities. Lengths, openings and other patterns describe structure.',
      ),
      t(
        'P ima 61 meru, S ima 18. Računa se koren proseka kvadrata razlika standardizovanih vrednosti ako je bar pola mera zajedničko. Uredništvo i slaganje teksta mogu uticati na oba profila. Stope ispod praga prilika nedostaju.',
        'P has 61 measures and S has 18. Root mean squared differences of standardized rates require at least half the coordinates in common. Editing and typesetting may affect both profiles. Rates below opportunity floors are missing.',
      ) + ' RMS = √mean((zᵢ − zⱼ)²).',
    ],
    [
      t('Susedi i zbirna udaljenost', 'Neighbor ranks and consensus distance'),
      t(
        'Svaki članak rangira ostale od najbližeg. Svakoj od četiri porodice pripada četvrtina težine. Manja mera označava veću bliskost.',
        'Each article ranks the others from closest outward. Each of four families has a quarter of the weight. Smaller values indicate closer profiles.',
      ),
      'u = (rank − 1) / (n − 1) · d = (uAB + uBA) / 2 · D = (dF + dC + dP + dS) / 4. ' +
        t(
          'n je broj dostupnih suseda. Koriste se srednji rangovi za izjednačenja. Udeo ranga zaokružen je na 12 decimala, D na deset pre novog rangiranja iz oba smera.',
          'n counts available rivals. Ties use midranks. Fractional ranks are rounded to 12 decimals and D to ten before re-ranking in both directions.',
        ),
    ],
    [
      t('Pravila nominacije', 'Nomination rules'),
      t(
        'Porodica podržava bliskost pri meri do 0,25, a protivreči od 0,75. Zavisni tekstovi se izuzimaju.',
        'A family supports proximity at or below 0.25 and opposes at or above 0.75. Dependent texts are excluded.',
      ),
      t(
        'Prioritet zahteva uzajamna prva tri mesta, najmanje tri podrške, bez protivljenja, fold i strict do 0,25 i uzajamnih prvih pet u najmanje 50% uzoraka odlika i 25% svakog blokovskog eksperimenta (po najmanje 400 važećih). Sekundarna nominacija traži uzajamnih prvih pet, bar dve podrške i najviše jedno protivljenje. Ostali upotrebljivi parovi ostaju bez nominacije.',
        'Priority requires reciprocal top three, at least three supporters, no opposition, fold and strict ≤ 0.25 and reciprocal top five on at least 50% of feature draws and 25% of each block experiment (at least 400 valid each). Secondary requires reciprocal top five, at least two supporters and at most one opponent. Other usable pairs are abstentions.',
      ),
    ],
    [
      t(
        'Ponovljeno uzorkovanje i provera po uzoru na metod Impostors',
        'Resampling and the Impostors-inspired diagnostic',
      ),
      t(
        'Postojanost pokazuje osetljivost na promenu uzorka. Istorijska potvrda zahteva nezavisne izvore. Provera po uzoru na metod Impostors bira suparnike iz istog korpusa.',
        'Stability measures sensitivity to sampling. Historical verification requires independent sources. The Impostors-inspired diagnostic draws unlabeled rivals from this corpus.',
      ),
      t(
        'Po 500 ponavljanja. Nasumično se bira 60% odlika svake porodice. U posebnoj proveri cilj mora biti bliži od svih deset izabranih suparnika. Blokovi od 100 tokena daju po pet bez vraćanja ili ceo broj blokova sa vraćanjem. Vokabular i skale ostaju isti.',
        '500 repetitions each. Draw 60% of each family’s features. A separate check requires the target to beat all ten sampled rivals. Draw five 100-token blocks without replacement or the full block count with replacement. Vocabulary and scales stay fixed.',
      ),
    ],
    [
      t('Tema, TF-IDF i zavisnost', 'Topic, TF-IDF and dependence'),
      t(
        'Sadržaj je kontrola mogućeg tematskog uticaja. Zajednički tekst može stvoriti privid stilskog slaganja.',
        'Content checks for topic confounding. Shared passages may mimic stylistic agreement.',
      ),
      t(
        'Sadržaj izostavlja funkcijski inventar. Težina reči raste sa retkošću među člancima. Posebne provere izdvajaju politički leksikon i izostavljaju velika početna slova. Provera ponavljanja koristi najmanje osam identičnih reči ili prozore od 30 reči sa Žakarovim indeksom tročlanih nizova ≥ 0,35.',
        'Content excludes the function inventory. Terms rare across articles gain weight. Separate checks isolate political vocabulary and suppress capitals. Reuse detection checks at least eight exact words or 30-word windows with trigram Jaccard ≥ 0.35.',
      ),
    ],
    [
      t('Grupisanje i nezavisna provera', 'Clustering and independent verification'),
      t(
        'Stabla sažimaju odnose. Broj grupa nije procena broja pisaca. Isti štampani potpis može obuhvatiti različite prakse.',
        'Trees summarize relationships. Group counts cannot estimate the number of writers. A single label may span distinct practices.',
      ),
      t(
        'Prosečno, potpuno i jednostruko povezivanje i zajedničko članstvo kroz pet preseka daju različita rešenja. Bliskost je osobina izmerenih tekstova. Autorstvo je istorijska tvrdnja koja zahteva nezavisne izvore. Potvrđeni identiteti nisu dostupni.',
        'Average, complete and single linkage and co-membership across five cuts give different solutions. Proximity describes measured texts. Authorship is a historical claim requiring independent sources. Verified identities remain unavailable.',
      ),
    ],
    [
      t('Projekcije PCA i MDS', 'PCA and MDS projections'),
      t(
        'Obe projekcije prikazuju 41 članak koji ispunjava osnovni prag dužine.',
        'Both projections show the 41 articles meeting the principal length threshold.',
      ),
      t(
        'PCA prikazuje glavne ose varijacije u matrici odlika. MDS prikazuje dvodimenzionalni raspored izveden iz zbira udaljenosti. Projekcije sažimaju podatke i služe za opis.',
        'PCA displays the main axes of variation in the feature matrix. MDS displays a two-dimensional arrangement derived from the consensus distances. The projections summarize the data for descriptive use.',
      ),
    ],
  ]
}
export function Methods() {
  const tab = param('tab', 'guide'),
    query = param('q'),
    list = glossary()
      .map((entry, index) => ({ entry, index }))
      .filter(({ entry }) => search(entry.join(' '), query))
  const labels: Row = {
    input: t('Spisak ulaza', 'Input manifest'),
    protocol: t('Protokol združivanja', 'Aggregation protocol'),
    registration: t('Predregistracija', 'Preregistration'),
    blind: t('Arhiva slepe studije', 'Blind archive'),
    articles: t('Parovi članaka', 'Article pairs'),
    latin: t('Potpisi na latinici', 'Common labels'),
    literal: t('Doslovni potpisi', 'Literal labels'),
  }
  return (
    <>
      <Heading title={t('Metodologija', 'Methodology')} actions={<Reset />}>
        {t(
          'Bliskost opisuje tekstove. Postojanost opisuje rezultat pri promeni uzorka. Potpis je podatak o objavi. Istorijsko autorstvo zahteva nezavisnu proveru.',
          'Proximity describes texts. Stability concerns repeated measurements. A signature records publication practice. Historical authorship requires independent verification.',
        )}
      </Heading>
      <Switch
        value={tab}
        options={{
          guide: t('Pojmovnik i postupak', 'Glossary and procedure'),
          source: t('Verzije i poreklo', 'Versions and provenance'),
        }}
        onChange={(tab) => patch({ tab })}
      />
      {tab === 'source' ? (
        <Section
          title={t('Slepa studija v1 · pregled potpisa v1', 'Blind study v1 · signature analysis v1')}
          actions={
            <Export
              name="hashes"
              rows={Object.entries(data.hashes).map(([source, sha256]) => ({ source, sha256 }))}
            />
          }
        >
          <p>
            {t(
              'Predregistracija i dnevnik odstupanja od 15. decembra 2026. beleže ispravku duplirane kolone, zaokruživanja rangova i dodatne provere inicijala i meseci. Pragovi i konačne odluke ostali su isti.',
              'Preregistration and the 15 December 2026 deviation log document a duplicate-column correction, rank rounding and supplementary initials and calendar checks. Thresholds and final decisions stayed the same.',
            )}
          </p>
          <p>
            {t(
              'Atlas prikazuje proverene tabele. Zbirne stope odlika, raspodele po intervalima, filteri i izgled mreže služe opisu. Nijedan model nije ponovo obučavan. Izdanja bez tekstova ne sadrže odlomke.',
              'The atlas presents verified tables. Pooled feature rates, bins, filters and network layouts are descriptive. No model was refitted. Text-free editions omit excerpts.',
            )}
          </p>
          <h3>{t('Dokumentacija zamrznutih rezultata', 'Documentation for the frozen results')}</h3>
          <ul>
            <li>
              {t('Pravila nominacije, rangovi i uzorkovanje', 'Nomination rules, ranks and resampling')}{' '}
              · <cite>preregistration.md</cite>, <cite>deviations.md</cite>, <cite>methodology.md</cite>
            </li>
            <li>
              {t(
                'Nalazi, jezički primeri i ograničenja',
                'Findings, linguistic examples and limitations',
              )}{' '}
              · <cite>full_research_report.md</cite>, <cite>linguistic_evidence.md</cite>,{' '}
              <cite>limitations.md</cite>
            </li>
            <li>
              {t(
                'Poređenja po potpisima i obuhvat članaka',
                'Signature comparisons and article coverage',
              )}{' '}
              · <cite>aggregation_protocol.md</cite>, <cite>signature_report.md</cite>
            </li>
          </ul>
          <p>
            {t(
              'Nezavisno poznate atribucije izdvojene su za posebnu istorijsku proveru. Ovo izdanje prikazuje stilska poređenja unutar lista.',
              'Independently known attributions were withheld for a separate historical check. This edition reports stylistic comparisons within the periodical.',
            )}
          </p>
          <p>
            <PeriodicalCatalog />
          </p>
          <h3>SHA-256</h3>
          {Object.entries(data.hashes).map(([k, v]) => (
            <p key={k}>
              {labels[k]}
              <code>{v}</code>
            </p>
          ))}
        </Section>
      ) : (
        <>
          <div className="controls">
            <label className="field">
              <span>{t('Pronađite pojam', 'Find a term')}</span>
              <input
                type="search"
                value={query}
                placeholder={t('Rang, interpunkcija, delta…', 'Rank, punctuation, Delta…')}
                onChange={(e) => patch({ q: e.target.value }, true)}
              />
            </label>
          </div>
          {!list.length && <Empty />}
          <div className="glossary">
            {list.map(({ entry: [h, s, detail], index }) => (
              <article key={h}>
                <h2>{h}</h2>
                <p>{s}</p>
                <details>
                  <summary>{t('Postupak i ograničenja', 'Procedure and limitations')}</summary>
                  <p>{detail}</p>
                  <MethodReferences index={index} />
                </details>
              </article>
            ))}
          </div>
        </>
      )}
    </>
  )
}
