import { t, url } from './core'

const wikipedia = 'https://en.wikipedia.org/wiki/'
const references: Record<number, [string, string, string][]> = {
  0: [['Stilometrija', 'Stylometry', wikipedia + 'Stylometry']],
  4: [
    ['Kosinusna sličnost', 'Cosine similarity', wikipedia + 'Cosine_similarity'],
    ['Burrows (2002)', 'Burrows (2002)', 'https://doi.org/10.1093/llc/17.3.267'],
    ['Evert i sar. (2017)', 'Evert et al. (2017)', 'https://doi.org/10.1093/llc/fqx023'],
  ],
  5: [
    ['N-grami', 'N-grams', wikipedia + 'N-gram'],
    ['Helingerova udaljenost', 'Hellinger distance', wikipedia + 'Hellinger_distance'],
  ],
  9: [
    ['Butstrep', 'Bootstrap', wikipedia + 'Bootstrapping_%28statistics%29'],
    ['Koppel i Winter (2014)', 'Koppel and Winter (2014)', 'https://doi.org/10.1002/asi.22954'],
  ],
  10: [['TF–IDF', 'TF–IDF', wikipedia + 'Tf%E2%80%93idf']],
  11: [['Hijerarhijsko grupisanje', 'Hierarchical clustering', wikipedia + 'Hierarchical_clustering']],
  12: [
    [
      'Analiza glavnih komponenti (PCA)',
      'Principal component analysis (PCA)',
      wikipedia + 'Principal_component_analysis',
    ],
    [
      'Višedimenzionalno skaliranje (MDS)',
      'Multidimensional scaling (MDS)',
      wikipedia + 'Multidimensional_scaling',
    ],
  ],
}
export function MethodReferences({ index }: { index: number }) {
  if (!references[index]) return null
  return (
    <ul>
      {references[index].map(([sr, en, href]) => (
        <li key={href}>
          <a className="textlink" href={href}>
            {t(sr, en)} ↗
          </a>
        </li>
      ))}
    </ul>
  )
}
export function StudySources() {
  return (
    <a className="textlink" href={url('methods', { tab: 'source' })}>
      {t('Dokumentacija studije', 'Study documentation')} ↗
    </a>
  )
}
export function PeriodicalCatalog() {
  return (
    <a
      className="textlink"
      href="https://www.arhivyu.rs/biblioteka-arhiva/stampa/la-federation-balcanique"
    >
      {t(
        'Arhiv Jugoslavije · kataloški zapis periodike',
        'Archives of Yugoslavia · periodical catalog record',
      )}{' '}
      ↗
    </a>
  )
}
