import { t } from './core'

// Surface indicators retain their exact study key in the selector and export.
const labels: Record<string, [string, string]> = {
  'g:relative': ['Odnosne reči', 'Relative markers'],
  'g:advers': ['Suprotni veznici', 'Adversative markers'],
  'g:causal': ['Uzročni veznici', 'Causal markers'],
  'g:condition': ['Uslovne konstrukcije', 'Conditional markers'],
  'g:coord': ['Naporedni veznici', 'Coordinators'],
  'g:subord': ['Zavisni veznici', 'Subordinators'],
  'g:negation': ['Odricanje', 'Negation'],
  'g:discourse': ['Diskursni izrazi', 'Discourse markers'],
  'g:reflex': ['Povratne konstrukcije', 'Reflexive markers'],
  'g:aux': ['Pomoćni glagoli', 'Auxiliaries'],
  'g:chain': ['Uzastopne klitike', 'Adjacent clitics'],
  'g:aux_se': ['Pomoćni glagol + se', 'Auxiliary + se'],
  'g:se_aux': ['se + pomoćni glagol', 'se + auxiliary'],
  'g:aux_part': ['Pomoćni glagol + mogući particip', 'Auxiliary + possible participle'],
  'g:part_aux': ['Mogući particip + pomoćni glagol', 'Possible participle + auxiliary'],
  'g:modal_da': ['Modalni izraz + da', 'Modal + da'],
  'g:modal_inf': ['Modalni izraz + mogući infinitiv', 'Modal + possible infinitive'],
  's:long': ['Reči sa najmanje osam slova', 'Words of eight or more letters'],
  's:coord_open': ['Na početku rečenice · naporedni veznik', 'Sentence starts with coordinator'],
  's:sub_open': ['Na početku rečenice · zavisni veznik', 'Sentence starts with subordinator'],
  's:fw_open': ['Na početku rečenice · funkcijska reč', 'Sentence starts with function word'],
  's:par_conj': ['Na početku pasusa · naporedni veznik', 'Paragraph starts with coordinator'],
  's:question': ['Upitne rečenice', 'Questions'],
  's:parens': ['Rečenice sa zagradama', 'Sentences with parentheses'],
  's:commas': ['Zarezi po rečenici', 'Commas per sentence'],
  sentSum: ['Prosečna dužina rečenice', 'Mean sentence length'],
  sentSq: ['Dužina rečenice · standardna devijacija', 'Sentence length · standard deviation'],
  parSum: ['Prosečna dužina pasusa', 'Mean paragraph length'],
  parSq: ['Dužina pasusa · standardna devijacija', 'Paragraph length · standard deviation'],
  wlSum: ['Prosečna dužina reči', 'Mean word length'],
  wlSq: ['Dužina reči · standardna devijacija', 'Word length · standard deviation'],
  mean_clause: ['Procena dužine klauze', 'Clause length proxy'],
  'o:capital': ['Veliko početno slovo', 'Initial capital'],
  'o:allcap': ['Sva slova velika', 'All capitals'],
  'o:abbr': ['Skraćenice po reči', 'Abbreviations per word'],
  'p:par_quote': ['Navodnik na početku pasusa', 'Quote at paragraph start'],
  'p:par_dot': ['Tačka na kraju pasusa', 'Period at paragraph end'],
  'p:repeat': ['Višestruki znaci po reči', 'Multi-character marks per word'],
  marks: ['Interpunkcijski znaci po reči', 'Marks per word'],
  numbers: ['Brojevi po reči', 'Numbers per word'],
  internal: ['Unutrašnja interpunkcija po reči', 'Internal marks per word'],
  final: ['Završna interpunkcija po reči', 'Final marks per word'],
  'mark:dash': ['Crte po reči', 'Dashes per word'],
  'mark:lexhy': ['Spojnice u rečima po reči', 'Lexical hyphens per word'],
  'mark:hyphen': ['Ostale spojnice po reči', 'Other hyphens per word'],
  'mark:ellipsis': ['Tri tačke po reči', 'Ellipses per word'],
}
export function featureLabel(k: string) {
  const stem = k.split('/')[0]
  if (stem.startsWith('s:len'))
    return (
      t('Broj reči u rečenici', 'Words per sentence') +
      ' · ' +
      ['≤10', '11–20', '21–35', '36+'][Number(stem.at(-1))]
    )
  if (stem.startsWith('p:gap'))
    return (
      t('Broj reči između znakova', 'Words between marks') +
      ' · ' +
      ['0', '1–3', '4–7', '8–14', '15+'][Number(stem.at(-1))]
    )
  if (stem.startsWith('trans:')) return t('Sled znakova', 'Mark transition') + ' · ' + stem.slice(6)
  const label = labels[stem]
  if (label)
    return (
      t(...label) +
      (k.startsWith('g:')
        ? k.endsWith('/words')
          ? t(' po reči', ' per word')
          : t(' među modalnim izrazima', ' among modals')
        : '')
    )
}
