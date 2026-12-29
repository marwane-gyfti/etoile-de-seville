// Affichage des énigmes sur mesure de l'histoire. Énoncés dans contenu/epreuves, règles dans logique/epreuves.
import { ANNEAU, BAC, BALANCE, CARTE, FRISE, REBUS, TEMOINS } from '../contenu/epreuves'
import { TEXTES as T } from '../contenu/textes'
import * as R from '../logique/epreuves'
import { svg } from '../symboles'
import { el, type Jeu } from './commun'

const inerte = { marche() {}, detruire() {} }
const enonce = (racine: HTMLElement, t: string) => el(racine, 'p', 'enonce', t)
const cible = (e: Event, cle: string): number => Number((e.target as Element).closest<HTMLElement>(`[data-${cle}]`)?.dataset[cle] ?? -1)

export const temoins: Jeu<{ essai?: number }> = {
  sorte: 'enigme', creer: () => ({}),
  monter({ racine, etat, sauver, finir }) {
    enonce(racine, TEMOINS.question)
    el(racine, 'div', 'temoignages', TEMOINS.temoins.map((t) => `<div class="fiche"><b>${t.nom}</b><p>« ${t.phrase} »</p></div>`).join(''))
    const avis = el(racine, 'p', 'avis'), choix = el(racine, 'div', 'reponses')
    const dessiner = () => {
      const q = etat.essai ?? -1
      choix.innerHTML = TEMOINS.quartiers.map((n, i) => `<button data-q="${i}" class="${i === q ? (q === TEMOINS.solution ? 'juste' : 'faux') : ''}">${n}</button>`).join('')
      avis.textContent = q >= 0 && q !== TEMOINS.solution ? TEMOINS.faux(TEMOINS.suppose[q], R.temoinsVrais(q)) : ''
    }
    choix.onclick = (e) => {
      const q = cible(e, 'q')
      if (q < 0) return
      etat.essai = q
      dessiner(); sauver()
      if (R.temoinsVrais(q) === 1) finir({ reussi: true })
    }
    dessiner()
    return { ...inerte, aide(k) { if (k === 3) { etat.essai = TEMOINS.solution; dessiner() } return TEMOINS.aides[k - 1] } }
  },
}

const FLECHES: Record<string, string> = { est: '→', ouest: '←', nord: '↑', sud: '↓' }
export const muette: Jeu<{ arrets: number[] }> = {
  sorte: 'enigme', creer: () => ({ arrets: [] }),
  monter({ racine, etat, sauver, finir }) {
    const bons = R.arretsCarte(), fontaine = bons[0]
    enonce(racine, CARTE.consigne)
    el(racine, 'div', 'itineraire', CARTE.pas.map(([d, n]) => `<span>${FLECHES[d]} ${n} ${d}</span>`).join(''))
    const grille = el(racine, 'div', 'lettres'), avis = el(racine, 'p', 'avis')
    const fentes = el(racine, 'div', 'fentes')
    const dessiner = () => {
      grille.innerHTML = [...CARTE.grille.join('')].map((l, i) => `<button data-i="${i}" class="${i === fontaine ? 'fontaine ' : ''}${etat.arrets.includes(i) ? 'prise' : ''}">${l}</button>`).join('')
      fentes.innerHTML = [...CARTE.mot].map((_, i) => `<span class="fente${i === etat.arrets.length ? ' prete' : ''}">${etat.arrets[i] === undefined ? '' : R.lettreCarte(etat.arrets[i])}</span>`).join('') + `<button class="retirer">${T.enigmes.effacer}</button>`
    }
    const poser = (i: number) => {
      if (etat.arrets.length >= 7) etat.arrets = []
      // Retoucher le dernier arrêt l'annule.
      if (etat.arrets.at(-1) === i) etat.arrets.pop()
      else etat.arrets.push(i)
      avis.textContent = ''
      if (etat.arrets.length === 7) {
        if (etat.arrets.every((x, k) => x === bons[k])) finir({ reussi: true })
        else {
          const n = etat.arrets.findIndex((x, k) => x !== bons[k])
          avis.textContent = CARTE.faux(n)
          etat.arrets = etat.arrets.slice(0, n)
        }
      }
      dessiner(); sauver()
    }
    grille.onclick = (e) => { const i = cible(e, 'i'); if (i >= 0) poser(i) }
    fentes.onclick = (e) => { if ((e.target as Element).closest('.retirer')) { etat.arrets.pop(); avis.textContent = ''; dessiner(); sauver() } }
    dessiner()
    return {
      ...inerte,
      aide(k) { etat.arrets = bons.slice(0, [1, 3, 7][k - 1]); avis.textContent = ''; dessiner(); return CARTE.aides[k - 1] },
    }
  },
}

export const frise: Jeu<{ ordre: number[]; choisi: number; fini: boolean }> = {
  sorte: 'enigme', creer: R.friseDepart,
  monter({ racine, etat, sauver, finir }) {
    enonce(racine, FRISE.consigne)
    const regles = el(racine, 'ul', 'regles'), pile = el(racine, 'div', 'pile')
    const verifier = el(racine, 'button', 'valider', FRISE.verifier)
    let fausses: number[] = []
    const dessiner = () => {
      regles.innerHTML = FRISE.regles.map((r, i) => `<li${fausses.includes(i) ? ' class="faux"' : ''}>${r}</li>`).join('')
      pile.innerHTML = etat.ordre.map((c, i) => `<button data-i="${i}"${i === etat.choisi ? ' class="choisi"' : ''}><i>${i + 1}</i><b>${FRISE.carreaux[c].nom}</b>${etat.fini ? `<small>${FRISE.carreaux[c].date}</small>` : ''}</button>`).join('')
      verifier.hidden = etat.fini
    }
    const gagner = () => { etat.fini = true; etat.choisi = -1; fausses = []; dessiner(); finir({ reussi: true }) }
    pile.onclick = (e) => {
      const i = cible(e, 'i')
      if (i < 0 || etat.fini) return
      if (etat.choisi < 0) etat.choisi = i
      else { const o = etat.ordre, j = etat.choisi; [o[i], o[j]] = [o[j], o[i]]; etat.choisi = -1; fausses = [] }
      dessiner(); sauver()
    }
    verifier.onclick = () => { fausses = R.reglesFausses(etat.ordre); if (fausses.length) dessiner(); else gagner() }
    dessiner()
    return { ...inerte, aide(k) { if (k === 3) { etat.ordre = [0, 1, 2, 3, 4]; etat.fini = true; etat.choisi = -1; fausses = []; dessiner() } return FRISE.aides[k - 1] } }
  },
}

export const rebus: Jeu<{ mots: number[]; lu: boolean; decalage: number }> = {
  sorte: 'enigme', creer: () => ({ mots: [], lu: false, decalage: 0 }),
  monter({ racine, etat, sauver, finir }) {
    const laine = '<svg viewBox="0 0 60 80" aria-label="8"><g fill="none" stroke-linecap="round"><path d="M30 40C10 30 8 6 30 6S50 30 30 40S8 74 30 74S52 50 30 40Z" stroke="#C94F0A" stroke-width="11"/><path d="M30 40C10 30 8 6 30 6S50 30 30 40S8 74 30 74S52 50 30 40Z" stroke="#F2A65A" stroke-width="2.5"/></g></svg>'
    el(racine, 'div', 'blason', `<span>NO</span>${laine}<span>DO</span>`)
    const texte = enonce(racine, ''), zone = el(racine, 'div', 'zone'), avis = el(racine, 'p', 'avis')
    let fini = false
    const dessiner = () => {
      if (!etat.lu) {
        texte.textContent = REBUS.consigne
        zone.innerHTML = `<div class="reponses">${REBUS.morceaux.map((m, i) => `<button data-m="${i}" class="${etat.mots.includes(i) ? 'juste' : ''}">${m}</button>`).join('')}</div>`
        return
      }
      texte.innerHTML = `${REBUS.lu}<br>${REBUS.verso}`
      zone.innerHTML = `<p class="message chiffre">${REBUS.message}</p><div class="roue"><button data-r="-1" aria-label="moins">−</button><b>${REBUS.recul(etat.decalage)}</b><button data-r="1" aria-label="plus">+</button></div><p class="message">${R.reculer(REBUS.message, etat.decalage)}</p>`
    }
    zone.onclick = (e) => {
      const b = (e.target as Element).closest('button')
      if (!b || fini) return
      avis.textContent = ''
      if (b.dataset.m) {
        const m = Number(b.dataset.m)
        if (REBUS.ordre[etat.mots.length] === m) etat.mots.push(m)
        else { etat.mots = []; avis.textContent = REBUS.faux }
        if (etat.mots.length === 3) etat.lu = true
      } else {
        etat.decalage = (etat.decalage + Number(b.dataset.r) + 26) % 26
        if (etat.decalage === REBUS.cle) { fini = true; setTimeout(() => finir({ reussi: true }), 700) }
      }
      dessiner(); sauver()
    }
    dessiner()
    return { ...inerte, aide(k) { etat.lu = true; avis.textContent = ''; if (k === 3) { fini = true; etat.decalage = REBUS.cle } dessiner(); return REBUS.aides[k - 1] } }
  },
}

export const bac: Jeu<R.Bac> = {
  sorte: 'enigme', creer: R.creerBac,
  monter({ racine, etat, sauver, finir }) {
    enonce(racine, BAC.consigne).classList.add('petit')
    const scene = el(racine, 'div', 'fleuve'), avis = el(racine, 'p', 'avis'), outils = el(racine, 'div', 'outils')
    const remettre = () => Object.assign(etat, R.creerBac())
    const porteur = (i: number) => `<button data-i="${i}" class="${etat.choisis.includes(i) ? 'choisi' : ''}${etat.rives[i] === etat.lanterne ? '' : ' loin'}"><svg viewBox="0 0 40 40"><circle cx="20" cy="10" r="7"/><path d="M6 40C6 24 12 19 20 19S34 24 34 40Z"/></svg><b>${BAC.minutes[i]} min</b></button>`
    const dessiner = () => {
      scene.innerHTML = [1, 0].map((r) => `<div class="rive"><h3>${BAC.rives[r]}${etat.lanterne === r ? `<em>${BAC.lanterne}</em>` : ''}</h3><div>${etat.rives.map((x, i) => (x === r ? porteur(i) : '')).join('')}</div></div>`).join('<div class="eaux"></div>')
      outils.innerHTML = `<button data-a2="go" class="${etat.choisis.length ? 'actif' : ''}">${BAC.traverser}</button><button data-a2="non">${BAC.reprendre}</button>`
      scene.dataset.total = `${BAC.total} : ${BAC.duree(etat.total)}`
    }
    scene.onclick = (e) => { const i = cible(e, 'i'); if (i >= 0) { avis.textContent = ''; R.choisirPorteur(etat, i); dessiner(); sauver() } }
    outils.onclick = (e) => {
      const a = (e.target as Element).closest<HTMLElement>('[data-a2]')?.dataset.a2
      if (!a) return
      avis.textContent = ''
      if (a === 'non') remettre()
      else R.traverser(etat)
      const total = etat.total, fini = R.tousPasses(etat)
      if (fini && total > BAC.but) { avis.textContent = BAC.faux(total); remettre() }
      dessiner(); sauver()
      if (fini && total <= BAC.but) finir({ reussi: true })
    }
    dessiner()
    return { ...inerte, aide(k) { if (k === 3) { Object.assign(etat, { rives: [1, 1, 1, 1], lanterne: 1, total: BAC.but, choisis: [] }); dessiner() } return BAC.aides[k - 1] } }
  },
}

export const balance: Jeu<R.Balance> = {
  sorte: 'enigme', creer: R.creerBalance,
  monter({ racine, etat, sauver, finir }) {
    enonce(racine, BALANCE.consigne).classList.add('petit')
    const plateaux = el(racine, 'div', 'plateaux'), histo = el(racine, 'div', 'pesees'), avis = el(racine, 'p', 'avis')
    const sacs = el(racine, 'div', 'sacs'), bouton = el(racine, 'button', 'valider', BALANCE.peser)
    let trouve = -1
    const noms = (l: number[]) => l.map((i) => i + 1).join(' ')
    const dessiner = () => {
      const fini = etat.pesees.length >= BALANCE.pesees
      plateaux.innerHTML = (['g', 'd'] as const).map((p) => `<div><small>${p === 'g' ? BALANCE.gauche : BALANCE.droite}</small><b>${noms(etat.places.flatMap((x, i) => (x === p ? [i] : [])))}</b></div>`).join('')
      histo.innerHTML = etat.pesees.map((p) => `<p>${noms(p.g)} contre ${noms(p.d)} : <b>${BALANCE.resultat[p.r]}</b></p>`).join('')
      sacs.innerHTML = etat.places.map((p, i) => `<button data-i="${i}" class="${p ?? ''}${i === trouve ? ' trouve' : ''}"><svg viewBox="0 0 40 40"><path d="M13 9L10 4H30L27 9C36 16 37 38 32 38H8C3 38 4 16 13 9Z"/></svg><b>${i + 1}</b></button>`).join('')
      bouton.hidden = plateaux.hidden = fini
      if (fini && trouve < 0) avis.textContent = BALANCE.designe
    }
    sacs.onclick = (e) => {
      const i = cible(e, 'i')
      if (i < 0 || trouve >= 0) return
      avis.textContent = ''
      if (etat.pesees.length < BALANCE.pesees) etat.places[i] = etat.places[i] === null ? 'g' : etat.places[i] === 'g' ? 'd' : null
      else if (R.designer(etat, i)) { trouve = i; dessiner(); return finir({ reussi: true }) }
      else {
        const n = etat.suspects.length
        if (n > 1) Object.assign(etat, R.creerBalance())
        dessiner(); sauver()
        avis.textContent = BALANCE.faux(n)
        return
      }
      dessiner(); sauver()
    }
    bouton.onclick = () => {
      avis.textContent = ''
      if (!R.peser(etat)) { avis.textContent = BALANCE.inegal; return }
      dessiner(); sauver()
    }
    dessiner()
    return {
      ...inerte,
      aide(k) {
        if (k === 3) {
          Object.assign(etat, R.creerBalance())
          for (const [g, d] of [[[0, 1, 2], [3, 4, 5]], [[6], [7]]]) {
            // On rejoue la bonne méthode sur les vrais suspects du moment.
            const s = etat.pesees.length ? [etat.suspects[0], etat.suspects[1]] : null
            for (const i of s ? [s[0]] : g) etat.places[i] = 'g'
            for (const i of s ? [s[1]] : d) etat.places[i] = 'd'
            R.peser(etat)
          }
          trouve = etat.suspects[0]
          avis.textContent = ''
          dessiner()
        }
        return BALANCE.aides[k - 1]
      },
    }
  },
}

export const anneau: Jeu<{ roues: number[] }> = {
  sorte: 'enigme', creer: () => ({ roues: [0, 0, 0, 0] }),
  monter({ racine, etat, sauver, finir }) {
    el(racine, 'p', 'gravure', `« ${ANNEAU.texte} »`)
    enonce(racine, ANNEAU.consigne)
    el(racine, 'div', 'reperes', ANNEAU.carreaux.map(([s, v]) => `<div>${svg(s)}<b>${v}</b></div>`).join(''))
    const roues = el(racine, 'div', 'roues'), avis = el(racine, 'p', 'avis'), bouton = el(racine, 'button', 'valider', ANNEAU.tourner)
    const dessiner = () => {
      roues.innerHTML = etat.roues.map((v, i) => `<div><button data-p="${i}" aria-label="plus">▲</button><b>${v}</b><button data-m="${i}" aria-label="moins">▼</button></div>`).join('')
    }
    roues.onclick = (e) => {
      const p = cible(e, 'p'), m = cible(e, 'm')
      if (p < 0 && m < 0) return
      if (p >= 0) etat.roues[p] = (etat.roues[p] + 1) % 10
      else etat.roues[m] = (etat.roues[m] + 9) % 10
      avis.textContent = ''
      dessiner(); sauver()
    }
    bouton.onclick = () => { if (etat.roues.join('') === ANNEAU.solution) finir({ reussi: true }); else avis.textContent = ANNEAU.faux }
    dessiner()
    return { ...inerte, aide(k) { if (k === 3) { etat.roues = [...ANNEAU.solution].map(Number); avis.textContent = ''; dessiner() } return ANNEAU.aides[k - 1] } }
  },
}
