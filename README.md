# Stylometric comparison of articles in *La Fédération Balkanique*

This project supports historian Stefan Gužvica’s research into the pseudonyms of Pavle Bastajić, an editor of *La Fédération Balkanique*. It compares articles signed by Bastajić with articles published under other signatures in the same periodical to identify candidates for archival follow-up. [Stefan Gužvica](https://stefanguzvica.su/) · [Pavle Bastajić](https://hbl.lzmk.hr/clanak/bastajic-pavle-paja) · [Editorial role](https://krlezijana.lzmk.hr/clanak/bastajic-pavle)

## Corpus and study design

The corpus is a selection of 44 Serbo-Croatian articles from the 1920s, selected from scans supplied by Gužvica. The transcriptions preserve the original script. A separate Latin-script analysis copy supports cross-script comparison.

Article comparisons used anonymous document IDs. The study froze the article-level results before attaching the printed signatures. Independently known attributions were withheld for a separate historical check. This release reports the stylometric study.

## Methods and results

The principal comparison combines function words and grammatical constructions, character patterns, punctuation, and text structure. The application gives access to all 946 article pairs, including 817 usable in the principal comparison, and shows how the results vary across alternative corpus and analysis specifications.

Distances measure relative stylistic proximity within this corpus. Shared subject matter, editorial practice, original script, text length, translation, and reuse can affect the comparison. A nomination identifies a candidate for follow-up. An unflagged pair provides no evidence of different authorship. Resampling assesses stability under changes to the sample. Writer identities require independent historical evidence.

## Using the application

Start with the signature matrix and select a cell to see the underlying article pairs. The article comparison shows the four feature families, sensitivity checks, and bibliographic references. The methodology page describes the measurements and their interpretation.

The public edition includes selected analytical results and bibliographic metadata. Article pages provide bibliographic records in place of retained transcriptions. The staged source includes the audited `public-data/` bundle.

## Run locally

Use Node.js 22.12 or later. From the public checkout, run:

```bash
npm ci
npm run build
npm run preview
```

Open <http://127.0.0.1:4173/>. Use `npm run dev` for editing. The public build is written to `dist-public/`.

For GitHub Pages, add an empty `.nojekyll` to the build directory. Use the **contents** of `dist-public/` as the root of a dedicated publishing branch, such as `gh-pages`. In **Settings → Pages**, choose **Deploy from a branch**, select that branch and **/(root)**, and save. Open the resulting repository URL with a trailing slash and test the relative deep link `#/lab?a=T004&b=T019`.

Publication, permission to redistribute the prepared data and source, and the choice of a project license remain release decisions. Bundled third-party license notices are generated in `dist-public/THIRD_PARTY.md`.

## References

- Archives of Yugoslavia. [Periodical catalog record for *La Fédération Balkanique*](https://www.arhivyu.rs/biblioteka-arhiva/stampa/la-federation-balcanique).
- Vladimir Claude Fišera (1987). [“Communisme et intégration supranationale : La Revue « La fédération balkanique » (1924–1932)”](https://doi.org/10.3406/rhmc.1987.1422).
- John Burrows (2002). [“‘Delta’: a Measure of Stylistic Difference and a Guide to Likely Authorship”](https://doi.org/10.1093/llc/17.3.267).
- Stefan Evert et al. (2017). [“Understanding and explaining Delta measures for authorship attribution”](https://doi.org/10.1093/llc/fqx023).
- Moshe Koppel and Yaron Winter (2014). [“Determining if two documents are written by the same author”](https://doi.org/10.1002/asi.22954). Background for the project's Impostors-inspired diagnostic.

## Credits

Project development, corpus preparation, and application · [alpidzonka](https://github.com/alpidzonka).  
Historical research question and source scans · Stefan Gužvica.
