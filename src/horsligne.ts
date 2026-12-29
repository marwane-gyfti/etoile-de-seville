// Tout ce qui touche au réseau est ici. En jeu, aucune fonction de ce fichier n'est appelée.
const PREFIXE = 'etoile-de-seville:'
interface Liste { version: string; fichiers: { url: string; hash: string }[] }
export interface Etat { pret: boolean; version: string; total: number; valides: number; manquants: string[] }

async function empreinte(b: ArrayBuffer) {
  return [...new Uint8Array(await crypto.subtle.digest('SHA-256', b))].map((x) => x.toString(16).padStart(2, '0')).join('')
}

// Relit réellement chaque fichier dans le cache et compare son contenu à celui attendu.
export async function verifier(): Promise<Etat> {
  const version = versionAffichee()
  // Sans la liste des fichiers, elle est le premier élément manquant.
  const vide: Etat = { pret: false, version, total: 0, valides: 0, manquants: ['precache.json'] }
  try {
    const actif = (await navigator.serviceWorker.getRegistration())?.active
    const cache = await caches.open(PREFIXE + version)
    const rep = await cache.match(new URL('precache.json', document.baseURI).href)
    if (!rep) return vide
    const liste: Liste = await rep.json()
    const manquants: string[] = []
    for (const f of liste.fichiers) {
      const r = await cache.match(new URL(f.url, document.baseURI).href)
      if (!r || (await empreinte(await r.arrayBuffer())) !== f.hash) manquants.push(f.url)
    }
    return { pret: !manquants.length && !!actif, version, total: liste.fichiers.length, valides: liste.fichiers.length - manquants.length, manquants }
  } catch {
    return vide
  }
}

// Version de la page affichée, écrite dans index.html au moment de la construction.
export const versionAffichee = () => document.querySelector<HTMLMetaElement>('meta[name=version]')?.content ?? 'dev'

export const installee = () => matchMedia('(display-mode: standalone)').matches || (navigator as any).standalone === true

let enAttente: ServiceWorker | null = null
export const majPrete = () => enAttente !== null
export const installerMaj = () => enAttente?.postMessage('installer')

export async function demarrer(surChangement: () => void) {
  if (!('serviceWorker' in navigator) || !import.meta.env.PROD) return
  navigator.storage?.persist?.().catch(() => {})
  const dejaServi = !!navigator.serviceWorker.controller
  navigator.serviceWorker.addEventListener('controllerchange', () => (dejaServi ? location.reload() : surChangement()))
  try {
    const reg = await navigator.serviceWorker.register('./sw.js', { updateViaCache: 'none' })
    const noter = (sw: ServiceWorker | null) => {
      if (sw?.state === 'installed' && navigator.serviceWorker.controller) enAttente = sw
      surChangement()
    }
    noter(reg.waiting)
    const suivre = (sw: ServiceWorker | null) => sw?.addEventListener('statechange', () => noter(sw))
    suivre(reg.installing)
    reg.addEventListener('updatefound', () => suivre(reg.installing))
  } catch { /* sans réseau, l'ancienne version reste en place */ }
}

// Si l'appareil a effacé des fichiers, on les reprend dès qu'il y a du réseau.
export async function reparer(etat: Etat) {
  try {
    const cache = await caches.open(PREFIXE + etat.version)
    for (const url of etat.manquants) {
      const r = await fetch(url, { cache: 'reload' })
      if (!r.ok) return
      // Le site a peut-être déjà changé de version : ne jamais mélanger les deux.
      if (url === 'precache.json' && (await r.clone().json()).version !== etat.version) return
      await cache.put(new URL(url, document.baseURI).href, r)
    }
  } catch { /* pas de réseau : on réessaiera à la prochaine ouverture */ }
}
