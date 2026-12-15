import React, { useState, useEffect, useRef } from 'react'
import { flushSync } from 'react-dom'
import { createRoot } from 'react-dom/client'
import { BookOpen, Search, X, CornerDownLeft, ArrowUpRight, Menu, ShieldCheck } from 'lucide-react'
import '@fontsource-variable/source-serif-4'
import '@fontsource-variable/source-serif-4/wght-italic.css'
import '@fontsource-variable/source-sans-3'
import './style.css'
import {
  init,
  readHash,
  param,
  route,
  here,
  url,
  load,
  data,
  en,
  t,
  docs,
  groups,
  doc,
  cellUrl,
  pairUrl,
  readUrl,
  search,
  label,
  matches,
  articleLabel,
  type Study,
} from './core'
import { Overview } from './Overview'
import { Matrix } from './Matrix'
import { Network } from './Network'
import { Lab } from './Lab'
import { Library, Reader } from './Reader'
import { Features } from './Features'
import { Diagnostics, Methods } from './Methods'

function GlobalSearch({ close }: { close: () => void }) {
  const [s, set] = useState('')
  const ref = useRef<HTMLDialogElement>(null)
  useEffect(() => {
    ref.current?.showModal()
  }, [])
  const results = docs.filter((d) => matches(d, s))
  const labels = groups().filter((g) => search(label(g), s))
  return (
    <dialog
      ref={ref}
      onClose={close}
      onClick={(e) => {
        if (e.target === ref.current) close()
      }}
      aria-label={t('Pretraga', 'Search')}
    >
      <div className="searchBody">
        <div className="searchLine">
          <Search />
          <input
            autoFocus
            type="search"
            placeholder={t('Potpis, naslov ili oznaka članka…', 'Signature, title or article ID…')}
            value={s}
            onChange={(e) => set(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter') ref.current?.querySelector('a')?.click()
            }}
          />
          <button aria-label={t('Zatvori', 'Close')} onClick={close}>
            <X />
          </button>
        </div>
        <div
          className="searchList"
          onClick={(e) => {
            if ((e.target as Element).closest('a')) close()
          }}
        >
          {labels.length > 0 && (
            <>
              <h4>{t('Potpisi · poređenje', 'Signatures · compare')}</h4>
              {labels.map((g) => (
                <a key={g} href={cellUrl(g, g)}>
                  {label(g)} <ArrowUpRight />
                </a>
              ))}
            </>
          )}
          <h4>
            {t('Korpus', 'Corpus')} · {results.length}
          </h4>
          {results.map((d) => (
            <a href={readUrl(d.id)} key={d.id}>
              {d.id} {d.article} · {label(d.literal)} — {d.title}
              <ArrowUpRight />
            </a>
          ))}
        </div>
      </div>
    </dialog>
  )
}
const views: Record<string, React.ComponentType> = {
  overview: Overview,
  matrix: Matrix,
  network: Network,
  lab: Lab,
  library: Library,
  reader: Reader,
  features: Features,
  diagnostics: Diagnostics,
  methods: Methods,
}
function App() {
  const [, tick] = useState(0),
    [open, set] = useState(false),
    [menu, expand] = useState(false)
  const nav: Record<string, string> = {
    overview: t('Pregled', 'Overview'),
    matrix: t('Matrica potpisa', 'Signature matrix'),
    network: t('Mreža veza', 'Network'),
    lab: t('Poređenje članaka', 'Article comparison'),
    library: t('Korpus', 'Corpus'),
    features: t('Jezičke odlike', 'Linguistic features'),
    diagnostics: t('Dijagnostika', 'Diagnostics'),
    methods: t('Metodologija', 'Methodology'),
  }
  const active = route === 'reader' ? 'library' : route
  document.title =
    active === 'overview'
      ? t(
          'Stilometrijsko poređenje članaka u listu La Fédération Balkanique',
          'Stylometric comparison of articles in La Fédération Balkanique',
        )
      : (nav[active] || 'Atlas') + ' · La Fédération Balkanique'
  useEffect(() => {
    const pageKey = () =>
      route === 'lab'
        ? [
            route,
            param('view', param('a') ? 'articles' : 'signatures'),
            param('a'),
            param('b'),
            param('left'),
            param('right'),
          ].join('|')
        : route
    let anchor = pageKey()
    const saved = new Map<string, number>()
    history.scrollRestoration = 'manual'
    const remember = () => {
      saved.set(anchor, window.scrollY)
    }
    window.addEventListener('scroll', remember)

    const change = () => {
      readHash()
      flushSync(() => {
        set(false)
        expand(false)
        tick((x) => x + 1)
      })
      if (anchor !== pageKey()) {
        anchor = pageKey()
        const y = saved.get(anchor) || 0
        requestAnimationFrame(() => window.scrollTo(0, y))
      }
    }
    const keys = (e: KeyboardEvent) => {
      if (
        (e.key === '/' || ((e.ctrlKey || e.metaKey) && e.key === 'k')) &&
        !['INPUT', 'TEXTAREA', 'SELECT'].includes((e.target as HTMLElement).tagName)
      ) {
        e.preventDefault()
        set(true)
      }
      if (e.key === 'Escape') expand(false)
    }
    window.addEventListener('hashchange', change)
    window.addEventListener('keydown', keys)
    return () => {
      window.removeEventListener('scroll', remember)
      window.removeEventListener('hashchange', change)
      window.removeEventListener('keydown', keys)
    }
  }, [])
  const Page = Object.hasOwn(views, route) ? views[route] : undefined
  return (
    <>
      <a
        className="skip"
        href="#main"
        onClick={(e) => {
          e.preventDefault()
          document.getElementById('main')?.focus()
        }}
      >
        {t('Na sadržaj', 'Skip to content')}
      </a>
      <div className="wrap mast">
        <div className="mastMeta">
          <BookOpen />
          <div>
            <span>
              {t('Srpskohrvatska štampa', 'Serbo-Croatian press')} · {t('1920-ih', '1920s')}
            </span>
          </div>
        </div>
        <a className="brand" href={url('overview')}>
          La Fédération Balkanique
        </a>
        <div className="mastTools">
          <button className="search" aria-label={t('Pretraga', 'Search')} onClick={() => set(true)}>
            <Search />
            <span>{t('Pretraga', 'Search')}</span>
            <kbd>/</kbd>
          </button>
          <div className="languages">
            <a href={here({ lang: null })} aria-current={!en}>
              SR
            </a>
            <span>/</span>
            <a href={here({ lang: 'en' })} aria-current={en}>
              EN
            </a>
          </div>
        </div>
      </div>
      <nav>
        <div className="wrap">
          <button className="menu" onClick={() => expand(!menu)} aria-expanded={menu}>
            {menu ? <X /> : <Menu />}
            {nav[active] || 'Atlas'}
          </button>
          <div className={'navlinks ' + (menu ? 'expanded' : '')}>
            {Object.entries(nav).map(([k, v]) => (
              <a
                key={k}
                aria-current={active === k ? 'page' : undefined}
                href={url(k)}
                onClick={() => expand(false)}
              >
                {v}
              </a>
            ))}
          </div>
          <button className="mobileSearch" onClick={() => set(true)}>
            <Search />
            {t('Pretraga', 'Search')}
          </button>
        </div>
      </nav>
      <main className="wrap" id="main" tabIndex={-1}>
        {Page ? (
          <Page />
        ) : (
          <div className="empty">
            {t('Stranica nije dostupna.', 'Page unavailable.')}{' '}
            <a href={url('overview')}>{nav.overview}</a>
          </div>
        )}
      </main>
      <footer className="wrap">
        <span>
          <ShieldCheck />{' '}
          {data.edition === 'private'
            ? t('Privatno istraživačko izdanje', 'Private research edition')
            : t('Javno izdanje', 'Public edition')}{' '}
          · v1
        </span>
        <p>
          {t(
            'Štampani potpis nije potvrda identiteta pisca.',
            'Printed signatures do not establish writer identities.',
          )}
        </p>
        <a href={url('methods', { tab: 'source' })}>
          {t('Izvori i provera', 'Sources and verification')} ↗
        </a>
      </footer>
      {open && <GlobalSearch close={() => set(false)} />}
    </>
  )
}
const root = createRoot(document.getElementById('root')!)
root.render(<div className="loading">La Fédération Balkanique …</div>)
load<Study>('study')
  .then((d) => {
    init(d)
    readHash()
    root.render(<App />)
  })
  .catch(() => root.render(<div className="empty">Podaci nisu dostupni. Study data unavailable.</div>))
