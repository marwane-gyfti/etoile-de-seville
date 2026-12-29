import { NOMS_SYMBOLES, SYMBOLES } from '../contenu/portes'
import { TEXTES as T } from '../contenu/textes'
import * as E from '../logique/enigmes'
import { svg } from '../symboles'
import { el, type Jeu } from './commun'

const X = T.enigmes
const inerte = { marche() {}, detruire() {} }

export const cadenas: Jeu<E.Cadenas & { barres?: string[] }> = {
  sorte: 'enigme',
  creer: E.creerCadenas,
  monter({ racine, etat: c, sauver, finir }) {
    const n = c.code.length
    c.barres ??= []
    const liste = el(racine, 'div', 'lignes'), avis = el(racine, 'p', 'avis')
    const fentes = el(racine, 'div', 'fentes'), clavier = el(racine, 'div', 'clavier')
    let fausses: number[] = []
    const dessiner = () => {
      liste.innerHTML = c.lignes.map((l, i) => `<div class="ligne${fausses.includes(i) ? ' fausse' : ''}"><span class="chiffres">${[...l.essai].map((x) => `<button data-b="${x}"${c.barres!.includes(x) ? ' class="barre"' : ''}>${x}</button>`).join('')}</span>
        <span class="note">${l.bien + l.mal ? [l.bien && X.bien(l.bien), l.mal && X.mal(l.mal)].filter(Boolean).join('<br>') : X.aucun}</span></div>`).join('')
      fentes.innerHTML = [...Array(n).keys()].map((i) => `<span class="fente${i === c.saisie.length ? ' prete' : ''}">${c.saisie[i] ?? ''}</span>`).join('')
    }
    clavier.innerHTML = [...'1234567890'].map((x) => `<button data-c="${x}">${x}</button>`).join('') + `<button class="efface" data-c="-">${X.effacer}</button>`
    const verifier = () => {
      if (c.saisie === c.code) return finir({ reussi: true })
      fausses = E.lignesFausses(c, c.saisie)
      avis.textContent = X.pasColle(fausses.length)
    }
    racine.onclick = (e) => {
      const b = (e.target as Element).closest('button')
      if (!b) return
      if (b.dataset.b) c.barres = c.barres!.includes(b.dataset.b) ? c.barres!.filter((x) => x !== b.dataset.b) : [...c.barres!, b.dataset.b]
      if (b.dataset.c) {
        fausses = []; avis.textContent = ''
        if (b.dataset.c === '-') c.saisie = c.saisie.slice(0, -1)
        else if (c.saisie.length >= n) c.saisie = b.dataset.c
        else if (!c.saisie.includes(b.dataset.c)) c.saisie += b.dataset.c
        if (c.saisie.length === n) verifier()
      }
      dessiner(); sauver()
    }
    dessiner()
    return {
      ...inerte,
      aide(k) {
        const vide = c.lignes.findIndex((l) => l.bien + l.mal === 0)
        if (k === 1) {
          if (vide >= 0) { c.barres = [...new Set([...c.barres!, ...c.lignes[vide].essai])]; dessiner(); return X.cadenas1(vide + 1, [...c.lignes[vide].essai].join(', ')) }
          const i = c.lignes.reduce((a, l, j) => (l.bien + l.mal > c.lignes[a].bien + c.lignes[a].mal ? j : a), 0)
          return X.cadenas1bis(i + 1, c.lignes[i].bien + c.lignes[i].mal)
        }
        if (k === 2) return X.cadenas2(c.code[n - 1], n)
        c.saisie = c.code; fausses = []; avis.textContent = ''; dessiner()
        return X.cadenas3([...c.code].join(' '), c.lignes.length)
      },
    }
  },
}

export const canaux: Jeu<E.Canaux> = {
  sorte: 'enigme',
  creer: E.creerCanaux,
  monter({ racine, etat: k, sauver, finir }) {
    const J = E.jardins(k)
    const grille = el(racine, 'div', 'canaux')
    grille.style.setProperty('--n', String(k.n))
    const trait = (m: number) => [[1, 'M20 20V0'], [2, 'M20 20H40'], [4, 'M20 20V40'], [8, 'M20 20H0']].filter(([d]) => m & (d as number)).map(([, p]) => p).join('')
    const angles = k.cases.map(() => 0)
    const cases = k.cases.map((m, i) => {
      const b = el(grille, 'button', i === k.source ? 'source' : '', `<svg viewBox="0 0 40 40"><g><path class="lit" d="${trait(m)}"/><path class="eau" d="${trait(m)}"/></g>${J.includes(i) ? '<circle class="massif" cx="20" cy="20" r="11"/><circle class="fleur" cx="20" cy="20" r="5"/>' : '<circle class="noeud" cx="20" cy="20" r="5"/>'}</svg>`)
      b.dataset.i = String(i)
      return b
    })
    let fini = false
    const maj = () => {
      const eau = E.mouillees(k)
      cases.forEach((b, i) => { b.classList.toggle('mouille', eau[i]); b.classList.toggle('fixe', k.fixes[i]); (b.querySelector('g') as SVGElement).style.transform = `rotate(${angles[i] * 90}deg)` })
      if (!fini && J.every((i) => eau[i])) { fini = true; setTimeout(() => finir({ reussi: true }), 350) }
    }
    const placer = (i: number) => { while (k.cases[i] !== k.solution[i]) { k.cases[i] = E.tourner(k.cases[i]); angles[i]++ } k.fixes[i] = true }
    grille.onclick = (e) => {
      const i = Number((e.target as Element).closest('button')?.dataset.i ?? -1)
      if (i < 0 || k.fixes[i] || fini) return
      k.cases[i] = E.tourner(k.cases[i]); angles[i]++
      maj(); sauver()
    }
    maj()
    return {
      ...inerte,
      aide(q) {
        if (q === 1) { placer(k.source); maj(); return X.canaux1 }
        if (q === 2) {
          const eau = E.mouillees(k, k.solution.map((m, i) => (k.fixes[i] ? m : 0)))
          const bord = k.solution.flatMap((_, i) => (!k.fixes[i] && (k.cases[i] !== k.solution[i]) ? [i] : []))
          // D'abord les cases qui prolongent l'eau déjà bien placée.
          bord.sort((a, b) => proche(b) - proche(a)).slice(0, 4).forEach(placer)
          function proche(i: number) { return [i - k.n, i + k.n, i % k.n ? i - 1 : -1, i % k.n < k.n - 1 ? i + 1 : -1].some((v) => eau[v]) ? 1 : 0 }
          maj(); return X.canaux2
        }
        k.cases.forEach((_, i) => placer(i)); maj()
        return X.canaux3
      },
    }
  },
}

export const azulejos: Jeu<E.Azulejos> = {
  sorte: 'enigme',
  creer: E.creerAzulejos,
  monter({ racine, etat: a, sauver, finir }) {
    const grille = el(racine, 'div', 'sudoku'), palette = el(racine, 'div', 'palette')
    let montre = -1
    const dessiner = () => {
      const faux = E.conflits(a)
      grille.innerHTML = a.cases.map((v, i) => `<button data-i="${i}" class="${[a.donnees[i] ? 'donnee' : '', i === a.choisie ? 'choisie' : '', a.choisie >= 0 && E.voisins[a.choisie].includes(i) ? 'liee' : '', faux[i] ? 'fausse' : '', i === montre ? 'montre' : '', i % 6 === 2 ? 'bd' : '', Math.floor(i / 6) % 2 && i < 30 ? 'bb' : ''].join(' ')}">${v >= 0 ? svg(SYMBOLES[v]) : ''}</button>`).join('')
      palette.innerHTML = SYMBOLES.map((s, v) => `<button data-v="${v}"${a.cases.filter((x) => x === v).length >= 6 ? ' class="complet"' : ''}>${svg(s)}</button>`).join('') + `<button data-v="-1">${X.effacer}</button>`
      if (a.cases.every((v, i) => v === a.solution[i])) finir({ reussi: true })
    }
    grille.onclick = (e) => { const i = Number((e.target as Element).closest('button')?.dataset.i ?? -1); if (i >= 0) { a.choisie = i; montre = -1; dessiner() } }
    palette.onclick = (e) => {
      const b = (e.target as Element).closest('button')
      if (!b || a.choisie < 0 || a.donnees[a.choisie]) return
      const v = Number(b.dataset.v)
      a.cases[a.choisie] = a.cases[a.choisie] === v ? -1 : v
      montre = -1
      dessiner(); sauver()
    }
    if (a.choisie < 0) a.choisie = a.cases.indexOf(-1)
    dessiner()
    return {
      ...inerte,
      aide(k) {
        if (k === 3) { a.cases = [...a.solution]; dessiner(); return X.azulejos3 }
        // On repart des seules cases justes, pour ne jamais raisonner sur une erreur.
        const erreur = a.cases.findIndex((v, i) => v >= 0 && v !== a.solution[i])
        if (erreur >= 0) { a.choisie = montre = erreur; if (k === 2) a.cases[erreur] = -1; dessiner(); return k === 2 ? X.azulejosErreurOtee : X.azulejosErreur }
        const d = E.deduire(a.cases)!
        a.choisie = montre = d.i
        const nom = NOMS_SYMBOLES[SYMBOLES[d.v]].toLowerCase()
        if (k === 2) a.cases[d.i] = d.v
        dessiner()
        return k === 1 ? X.azulejos1[d.raison] : X.azulejos2[d.raison](nom)
      },
    }
  },
}

export const mosaique: Jeu<E.Mosaique> = {
  sorte: 'enigme',
  creer: E.creerMosaique,
  monter({ racine, etat: m, sauver, finir }) {
    const { n } = m, but = E.chiffres(m.image, n)
    const boite = el(racine, 'div', 'mosaique')
    boite.style.setProperty('--n', String(n))
    boite.style.setProperty('--k', String(Math.max(...but.lignes.map((l) => l.length))))
    el(boite, 'div', 'coin')
    const cols = but.colonnes.map((c) => el(boite, 'div', 'tete', c.map((x) => `<b>${x}</b>`).join('')))
    const ligs: HTMLElement[] = [], cases: HTMLElement[] = []
    for (let l = 0; l < n; l++) {
      ligs.push(el(boite, 'div', 'cote', but.lignes[l].map((x) => `<b>${x}</b>`).join('')))
      for (let c = 0; c < n; c++) { const d = el(boite, 'div', 'case'); d.dataset.i = String(l * n + c); cases.push(d) }
    }
    const outils = el(racine, 'div', 'outils')
    let outil = 1, fini = false
    const maj = () => {
      cases.forEach((d, i) => { d.className = `case v${m.cases[i]}` })
      const pose = m.cases.map((v) => v === 1), a = E.chiffres(pose, n)
      ligs.forEach((d, k) => d.classList.toggle('juste', String(a.lignes[k]) === String(but.lignes[k])))
      cols.forEach((d, k) => d.classList.toggle('juste', String(a.colonnes[k]) === String(but.colonnes[k])))
      outils.innerHTML = [[1, `<i class="plein"></i>${X.poser}`], [2, `<i class="croix">✕</i>${X.croix}`]].map(([o, t]) => `<button data-o="${o}" class="${o === outil ? 'actif' : ''}">${t}</button>`).join('')
      if (!fini && E.mosaiqueResolue(m)) {
        fini = true
        m.cases = m.image.map((b) => (b ? 1 : 0))
        cases.forEach((d, i) => { d.className = `case v${m.cases[i]}` })
        boite.classList.add('finie')
        setTimeout(() => finir({ reussi: true, lignes: [[X.mosaiqueNom, m.nom || X.motif]] }), 500)
      }
    }
    outils.onclick = (e) => { const b = (e.target as Element).closest('button'); if (b) { outil = Number(b.dataset.o); maj() } }
    // Un doigt qui glisse peint toute une série de cases.
    let valeur = -1
    const peindre = (e: PointerEvent, debut: boolean) => {
      const i = Number((document.elementFromPoint(e.clientX, e.clientY) as HTMLElement | null)?.dataset.i ?? -1)
      if (i < 0 || fini) return
      if (debut) valeur = m.cases[i] === outil ? 0 : outil
      if (valeur < 0 || m.cases[i] === valeur || (!debut && m.cases[i] !== 0 && valeur !== 0)) return
      m.cases[i] = valeur
      maj(); sauver()
    }
    boite.addEventListener('pointerdown', (e) => { (e.target as Element).releasePointerCapture?.(e.pointerId); peindre(e, true) })
    boite.addEventListener('pointermove', (e) => { if (valeur >= 0) peindre(e, false) })
    const lever = () => { valeur = -1 }
    window.addEventListener('pointerup', lever); window.addEventListener('pointercancel', lever)
    maj()
    const poserLigne = (k: number) => { for (let c = 0; c < n; c++) m.cases[k * n + c] = m.image[k * n + c] ? 1 : 2 }
    return {
      marche() {},
      detruire() { window.removeEventListener('pointerup', lever); window.removeEventListener('pointercancel', lever) },
      aide(k) {
        const manque = [...Array(n).keys()].filter((l) => E.ligneDe(m.image, n, l).some((b, c) => b !== (m.cases[l * n + c] === 1)))
        const poids = (l: number) => but.lignes[l].reduce((x, y) => x + y + 1, -1)
        manque.sort((a, b) => poids(b) - poids(a))
        if (k === 1) { ligs.forEach((d, l) => d.classList.toggle('montre', l === manque[0])); return poids(manque[0]) >= n ? X.mosaique1plein(manque[0] + 1) : X.mosaique1(manque[0] + 1) }
        if (k === 2) { manque.slice(0, 2).forEach(poserLigne); maj(); return X.mosaique2 }
        for (let l = 0; l < n; l++) poserLigne(l)
        maj()
        return X.mosaique3
      },
    }
  },
}

const FORMES = [
  'M20 6C30 6 31 18 32 27L36 33H4L8 27C9 18 10 6 20 6Z', 'M12 8H28V24L34 33H6L12 24Z', 'M20 5L33 33H7Z',
  'M20 7C34 7 35 24 33 33H7C5 24 6 7 20 7Z', 'M15 6H25L27 18L37 33H3L13 18Z',
]
const TEINTES = ['#E8A21B', '#C1121F', '#1746A2', '#1B7A34', '#7A3E8E']
const cloche = (i: number) => `<svg viewBox="0 0 40 40"><path d="${FORMES[i]}" fill="${TEINTES[i]}"/><circle cx="20" cy="36" r="3.4" fill="${TEINTES[i]}"/></svg>`
export const cloches: Jeu<E.Cloches> = {
  sorte: 'enigme',
  creer: E.creerCloches,
  monter({ racine, etat: s, sauver, finir }) {
    const etat = el(racine, 'p', 'avis grand'), rappel = el(racine, 'div', 'rappel'), tour = el(racine, 'div', 'cloches')
    const boutons = FORMES.map((_, i) => { const b = el(tour, 'button', '', cloche(i)); b.dataset.i = String(i); return b })
    const points = el(racine, 'div', 'points')
    let minuteries: number[] = [], ecoute = false, lent = false, affiche = false
    const plusTard = (f: () => void, ms: number) => minuteries.push(window.setTimeout(f, ms))
    const arreter = () => { minuteries.forEach(clearTimeout); minuteries = []; ecoute = false; boutons.forEach((b) => b.classList.remove('sonne')) }
    const sonner = (i: number, ms: number) => { boutons[i].classList.add('sonne'); plusTard(() => boutons[i].classList.remove('sonne'), ms) }
    const majPoints = () => {
      points.innerHTML = [...Array(s.longueur).keys()].map((i) => `<i class="${i < s.rendues ? 'fait' : ''}"></i>`).join('')
      rappel.innerHTML = affiche ? s.suite.slice(0, s.longueur).map((i, k) => `<span class="${k < s.rendues ? 'fait' : ''}">${cloche(i)}</span>`).join('') : ''
    }
    const jouer = () => {
      arreter(); s.rendues = 0; majPoints()
      etat.textContent = X.regarde
      const pas = lent ? 1000 : 620
      s.suite.slice(0, s.longueur).forEach((i, k) => plusTard(() => sonner(i, pas * 0.62), 600 + k * pas))
      plusTard(() => { ecoute = true; etat.textContent = X.aToi }, 600 + s.longueur * pas)
    }
    tour.addEventListener('pointerdown', (e) => {
      const i = Number((e.target as Element).closest('button')?.dataset.i ?? -1)
      if (!ecoute || i < 0) return
      sonner(i, 220)
      if (i !== s.suite[s.rendues]) { ecoute = false; etat.textContent = X.encore; plusTard(jouer, 1100); return }
      s.rendues++; majPoints()
      if (s.rendues < s.longueur) return
      ecoute = false
      if (s.longueur >= s.suite.length) { plusTard(() => finir({ reussi: true }), 400); return }
      s.longueur++; lent = false; affiche = false
      sauver()
      etat.textContent = X.uneDePlus
      plusTard(jouer, 900)
    })
    majPoints()
    return {
      marche: (on) => (on ? jouer() : arreter()),
      detruire: arreter,
      aide(k) {
        if (k === 1) { lent = true; jouer(); return X.cloches1 }
        if (k === 2) { lent = true; affiche = true; jouer(); return X.cloches2 }
        arreter(); s.longueur = s.suite.length; affiche = true; majPoints(); etat.textContent = ''
        return X.cloches3
      },
    }
  },
}
