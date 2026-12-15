import { t, type Feature } from './core'
export function CommaProfiles({
  features,
  current,
  choose,
}: {
  features: Feature[]
  current: Feature
  choose: (k: string) => void
}) {
  const charts = ['da', 'i', 'ali', 'jer', 'koji'].map((word) => {
    const feature = features.find((f) => f.key === 'before:' + word + '/op:' + word)!
    const counts: number[] = Array(10).fill(0)
    for (const [, , value] of Object.values(feature.v))
      if (value != null) counts[Math.min(9, Math.floor(value * 10))]++
    return { word, key: feature.key, counts, n: counts.reduce((x, y) => x + y, 0) }
  })
  const peak = Math.max(1, ...charts.flatMap((c) => c.counts))
  return (
    <details className="commaProfiles">
      <summary>
        {t(
          'Zarez ispred pet čestih reči · uporedite raspodele',
          'Commas before five common words · compare distributions',
        )}
      </summary>
      <p>
        {t(
          'Udeo slučajeva u kojima zarez neposredno prethodi reči. Prva reč u pasusu se izuzima. Svaki stubac prikazuje broj članaka s najmanje pet prilika u datom rasponu.',
          'Share of opportunities with a comma immediately before the word. Paragraph-initial words are excluded. Bars count articles with at least five opportunities in each rate interval.',
        )}{' '}
        {t('Zajednička visina skale', 'Shared vertical scale')} · 0–{peak}
      </p>
      <div>
        {charts.map((c) => (
          <button
            key={c.word}
            aria-pressed={c.key === current.key}
            onClick={() => choose(c.key)}
            aria-label={
              c.word +
              ' · ' +
              t('Broj članaka u desetinama raspona', 'Article counts by tenth of the range') +
              ' ' +
              c.counts.join(', ')
            }
          >
            <strong>{c.word}</strong> · n = {c.n}
            <span className="hist">
              {c.counts.map((v, j) => (
                <i
                  key={j}
                  style={{ height: (v * 100) / peak + '%' }}
                  title={10 * j + '–' + (j + 1) * 10 + '% · n = ' + v}
                />
              ))}
            </span>
            <span className="axis">
              <span>0%</span>
              <span>100%</span>
            </span>
          </button>
        ))}
      </div>
    </details>
  )
}
