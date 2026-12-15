// Navigation par hash : #/<section>/<id>/<onglet>. Chaque écran a une adresse (retour arrière, liens croisés).
// Organisation 0.4 : Aujourd'hui, Agenda, Prospects, Bibliothèque (templates et pages), Paramètres.
import { useEffect, useState } from 'react'

export type RdvTab = 'synthese' | 'brief' | 'transcription' | 'maquette' | 'compte-rendu'
export type BiblioTab = 'templates' | 'pages' | 'agence'

export type Route =
  | { page: 'aujourdhui' }
  | { page: 'agenda'; filtre?: 'tous' | 'avenir' | 'passes'; vue?: 'liste' | 'semaine' }
  | { page: 'rdv'; id: string; tab?: RdvTab; focus?: string }
  | { page: 'prospects'; id?: string }
  | { page: 'bibliotheque'; tab?: BiblioTab }
  | { page: 'template'; id: string; pageId?: string }
  | { page: 'parametres'; section?: string }

const AGENDA_VUES = ['avenir', 'passes', 'semaine']
const BIBLIO_TABS = ['pages', 'agence']

export function parse(hash: string): Route {
  const [section, a, b, c] = hash.replace(/^#\/?/, '').split('/').map(decodeURIComponent)
  switch (section) {
    case 'agenda':
    case 'rendez-vous':
      if (a && !AGENDA_VUES.includes(a) && a !== 'calendrier') return { page: 'rdv', id: a, tab: (b as never) || undefined, focus: c || undefined }
      return { page: 'agenda', filtre: a === 'avenir' || a === 'passes' ? a : 'tous', vue: a === 'semaine' || a === 'calendrier' ? 'semaine' : 'liste' }
    case 'prospects':
      return { page: 'prospects', id: a || undefined }
    case 'bibliotheque':
    case 'templates':
      if (a === 'modeles') return b ? { page: 'template', id: b, pageId: c || undefined } : { page: 'bibliotheque' }
      if (a && BIBLIO_TABS.includes(a)) return { page: 'bibliotheque', tab: a as BiblioTab }
      return a ? { page: 'template', id: a, pageId: b || undefined } : { page: 'bibliotheque' }
    case 'parametres':
    case 'reglages':
      return { page: 'parametres', section: a || undefined }
    case 'aide':
      return { page: 'parametres', section: 'guide' }
    default:
      return { page: 'aujourdhui' }
  }
}

export function href(r: Route): string {
  const e = encodeURIComponent
  switch (r.page) {
    case 'aujourdhui':
      return '#/'
    case 'agenda':
      return r.vue === 'semaine' ? '#/agenda/semaine' : r.filtre && r.filtre !== 'tous' ? `#/agenda/${r.filtre}` : '#/agenda'
    case 'rdv':
      return `#/agenda/${e(r.id)}${r.tab ? `/${r.tab}` : ''}${r.focus ? `/${e(r.focus)}` : ''}`
    case 'prospects':
      return `#/prospects${r.id ? `/${e(r.id)}` : ''}`
    case 'bibliotheque':
      return r.tab && r.tab !== 'templates' ? `#/bibliotheque/${r.tab}` : '#/bibliotheque'
    case 'template':
      return `#/bibliotheque/modeles/${e(r.id)}${r.pageId ? `/${e(r.pageId)}` : ''}`
    case 'parametres':
      return `#/parametres${r.section ? `/${r.section}` : ''}`
  }
}

export function go(r: Route): void {
  window.location.hash = href(r)
}

export function useRoute(): Route {
  const [route, setRoute] = useState(() => parse(window.location.hash))
  useEffect(() => {
    const on = () => {
      setRoute(parse(window.location.hash))
      document.querySelector('.scroll')?.scrollTo({ top: 0 })
    }
    window.addEventListener('hashchange', on)
    return () => window.removeEventListener('hashchange', on)
  }, [])
  return route
}
