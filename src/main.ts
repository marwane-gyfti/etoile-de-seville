import { CARNET } from './contenu/carnet'
import { LIEUX, trouverLieu } from './contenu/coffres'
import { chapitre, CHEMINS, DECORS_CHAPITRES, PAGE_FINALE, PAS, pasSuivant, trouverPas, visibles } from './contenu/histoire'
import { ETAPES, type Decor } from './contenu/route'
import { TEXTES as T } from './contenu/textes'
import * as horsligne from './horsligne'
import { JEUX } from './jeux'
import { carte, PIECES } from './jeux/coffre-dessins'
import type { Bilan, Instance } from './jeux/commun'
import { creerCoffre } from './logique/coffre'
import { avancer, COEURS, creerCourse, geste, multiplicateur, nouvelleGraine, type Course, type Evenement } from './logique/course'
import { NIVEAU_MAX, type Choix, type Porte } from './logique/portes'
import { ARCADES, ENIGMES, PAR_ETAPE, prochaineEpreuve } from './logique/route'
import { charger, enregistrer, type EnCours, type NomParcours } from './logique/sauvegarde'
import { lirePage } from './logique/souvenirs'
import { Rendu } from './rendu'
import { svg } from './symboles'
import { vignette } from './vignettes'

const app = document.querySelector<HTMLDivElement>('#app')!
app.innerHTML = `
  <canvas id="scene"></canvas>
  <div id="jeu" hidden>
    <div id="question"></div>
    <button class="puce passer" data-a="passer">${T.passer}</button>
  </div>
  <div id="activite" hidden>
    <div id="corps"></div>
    <p id="indice" hidden></p>
    <div id="pied"></div>
  </div>
  <div id="barre" hidden>
    <span id="coeurs" aria-label="Cœurs"></span>
    <span id="score"></span><span id="multi"></span><span id="nom"></span>
    <button class="puce galop" data-a="galop">${T.galop}</button>
    <button class="puce reprendre" data-a="reprendre">${T.reprendre}</button>
    <button class="puce pause" data-a="pause" aria-label="${T.pause}"><i></i><i></i></button>
  </div>
  <div id="message"></div>
  <div id="voile"></div>
  <div id="ecran"></div>
  <div id="decompte" hidden></div>
  <div id="tourner"><p>${T.tourner}</p></div>`
const $ = <E extends HTMLElement>(s: string) => app.querySelector<E>(s)!
const jeu = $('#jeu'), activite = $('#activite'), corps = $('#corps'), indice = $('#indice'), pied = $('#pied'), barre = $('#barre')
const ecran = $('#ecran'), question = $('#question'), message = $('#message'), decompte = $('#decompte'), voile = $('#voile')

const rendu = new Rendu($<HTMLCanvasElement>('#scene'))
const sauvegarde = charger(localStorage)
const sauver = () => enregistrer(localStorage, sauvegarde)
const hasard = { graine: nouvelleGraine() }

type Couche = 'accueil' | 'jeu' | 'activite'
let couche: Couche = 'accueil'
let ecranNom = ''
let course: Course = creerCourse('chevauchee', 1930, sauvegarde.niveaux)
let courant: { parcours: NomParcours; ec: EnCours; fini: boolean } | null = null
let instance: Instance | null = null
let enMarche = false
let etat: horsligne.Etat | null = null
let avantGalop: { couche: Couche; nom: string; html: string; course: Course } | null = null

// ---------- Boucle de la chevauchée ----------
let precedent = 0
function image(ts: number) {
  if (!enMarche) return
  const dt = Math.min(0.05, precedent ? (ts - precedent) / 1000 : 1 / 60)
  precedent = ts
  for (const e of avancer(course, dt, sauvegarde.niveaux, sauvegarde.souvenirs)) reagir(e)
  rendu.dessiner(course, dt)
  majBarre()
  if (enMarche) requestAnimationFrame(image)
}
function lancer() {
  if (enMarche) return
  enMarche = true
  precedent = 0
  requestAnimationFrame(image)
}
function arreter() {
  enMarche = false
  instance?.marche(false)
  annulerDecompte()
}

// ---------- Barre et question ----------
let vuBarre = ''
let vuVoie = -1
function compteur(score: number, multi = 0) {
  $('#score').innerHTML = `${svg('orange')}${score}`
  const m = $('#multi'), t = multi ? `×${multi}` : ''
  if (m.textContent !== t) { m.textContent = t; animer(m, 'grandit') }
  m.classList.toggle('actif', multi > 1)
}
function majBarre() {
  const m = multiplicateur(course.serie), cle = `${course.coeurs}|${course.score}|${m}`
  if (cle !== vuBarre) {
    vuBarre = cle
    $('#coeurs').textContent = '♥'.repeat(course.coeurs) + '♡'.repeat(COEURS - course.coeurs)
    compteur(course.score, m)
  }
  if (course.voie !== vuVoie) {
    vuVoie = course.voie
    question.querySelectorAll('.choix').forEach((n, i) => n.classList.toggle('vise', i === vuVoie))
  }
}
function animer(n: HTMLElement, classe: string) {
  n.classList.remove(classe)
  void n.offsetWidth
  n.classList.add(classe)
}
const htmlChoix = (c: Choix) => (c.symbole ? svg(c.symbole) : `<b>${c.texte}</b>`)
function afficherQuestion(p: Porte | null) {
  clearTimeout(finQuestion)
  question.className = p ? 'visible' : ''
  if (!p) return
  const sujet = p.sujet ? `<p class="sujet"${p.encre ? ` style="color:${p.encre}"` : ''}${p.type === 'espagnol' ? ' lang="es"' : ''}>${p.sujet}</p>` : ''
  question.innerHTML = `<div class="plaque"><p class="consigne">${p.consigne}</p>${sujet}
    <div class="choixs">${p.choix.map((c) => `<div class="choix">${htmlChoix(c)}</div>`).join('')}</div></div>
    ${p.embleme ? `<div class="embleme">${svg(p.embleme)}<span>${T.aRetenir}</span></div>` : ''}`
  vuVoie = -1
}
let finQuestion = 0
let finMessage = 0
function dire(texte: string, classe = '') {
  clearTimeout(finMessage)
  message.textContent = texte
  message.className = classe
  animer(message, 'visible')
  finMessage = window.setTimeout(() => message.classList.remove('visible'), 1000)
}
function reagir(e: Evenement) {
  switch (e.type) {
    case 'question': return afficherQuestion(course.porte)
    case 'fruit': return e.sorte === 'azulejo' ? rendu.gain(`+${e.gain}`, course.x) : undefined
    case 'choc':
      if (course.mode === 'chevauchee') animer($('#coeurs'), 'grandit')
      return
    case 'relaisRepris':
      animer(voile, 'passe')
      afficherQuestion(course.porte)
      dire(T.relaisRepris)
      return void sauver()
    case 'porte': {
      const cases = question.querySelectorAll('.choix')
      cases[e.porte.bonne]?.classList.add('juste')
      if (!e.juste) cases[e.voie]?.classList.add('faux')
      else {
        rendu.fete(e.voie)
        dire(T.bravo[course.bonnes % T.bravo.length], 'bravo')
      }
      finQuestion = window.setTimeout(() => afficherQuestion(null), e.juste ? 700 : 1000)
      return void sauver()
    }
    case 'fin':
      return finir({ reussi: true, lignes: [[T.score, course.score], [T.meilleureSerie, course.meilleure], [T.portesReussies, `${course.bonnes} / ${course.passees}`]] })
  }
}

// ---------- Écrans ----------
// La couche est ce qui se joue, l'écran est ce qui se pose par-dessus.
function montrer(c: Couche, nom = '', html = '') {
  couche = c
  ecranNom = nom
  jeu.hidden = c !== 'jeu'
  activite.hidden = c !== 'activite'
  barre.hidden = c === 'accueil' || !!nom
  ecran.className = nom ? `ouvert ${nom}` : ''
  ecran.innerHTML = html
}
const bouton = (action: string, texte: string, classe = '', detail = '') =>
  `<button class="bouton ${classe}" data-a="${action}">${texte}${detail ? `<small>${detail}</small>` : ''}</button>`
const boutonGalop = () => bouton('galop', T.galop, 'galop')
const nomJeu = (id: string) => T.jeux[id].nom
// Le pas de l'histoire en cours, si c'est bien l'histoire qui se joue.
const pasJoue = () => (courant?.parcours === 'histoire' && !courant.fini ? trouverPas(sauvegarde.histoire.etape) : undefined)
const nomCourant = () => { const p = pasJoue(); if (courant?.parcours === 'escape') return trouverLieu(courant.ec.etat.lieu).nom; return p?.type === 'enigme' ? p.titre : nomJeu(courant!.ec.id) }
const typeJeu = (id: string) => (id === 'chevauchee' ? 'chevauchee' : JEUX[id].sorte)

function decor(d: Decor = ETAPES[0].decor) {
  course = creerCourse('chevauchee', 1930, sauvegarde.niveaux)
  course.decor = d
  rendu.vider()
  rendu.dessiner(course)
}
const etapeRoute = () => ETAPES[Math.floor(sauvegarde.route.n / PAR_ETAPE) % ETAPES.length]

function accueil() {
  arreter()
  demonter()
  decor(etapeRoute().decor)
  const d = sauvegarde.dernier, h = sauvegarde.histoire, pas = trouverPas(h.etape), ec = sauvegarde[d].enCours
  const reprise = d === 'histoire' ? pas && `${T.chapitre(chapitre(pas.id))}${'titre' in pas ? ` · ${pas.titre}` : ''}` : ec && `${T[d]} · ${d === 'escape' ? trouverLieu(ec.etat.lieu).nom : nomJeu(ec.id)}`
  const pret = etat && (etat.pret ? `<b class="ok">✓</b> ${T.pretCourt}` : T.pasPret)
  const detailHistoire = pas ? T.chapitre(chapitre(pas.id)) : h.etape ? T.histoireFinie : T.histoireDetail
  montrer('accueil', 'accueil', `
    <header class="enseigne"><h1>${T.titre}</h1><p>${T.sousTitre}</p></header>
    <nav>
      ${reprise ? bouton('continuerPartie', T.continuer, 'principal', reprise) : ''}
      ${reprise && d === 'histoire' ? '' : bouton('histoire', T.histoire, reprise ? '' : 'principal', detailHistoire)}
      ${reprise && d === 'escape' ? '' : bouton('escape', T.escape, '', T.escapeDetail)}
      ${reprise && d === 'route' ? '' : bouton('route', T.route, '', T.routeDetail)}
      <div class="paire">${bouton('feria', T.feria, '', T.feriaDetail)}${bouton('galop', T.galop, 'galop', T.galopDetail)}</div>
      ${horsligne.majPrete() ? bouton('maj', T.majPrete) : ''}
      <div class="paire basse">${bouton('carnet', T.carnet, 'discret')}${bouton('reglages', pret || T.reglages, 'discret')}</div>
    </nav>`)
}
function feria() {
  arreter()
  demonter()
  decor(ETAPES[1].decor)
  const groupe = (titre: string, ids: string[]) => `<h2>${titre}</h2><div class="stands">${ids.map((id) => bouton(`feria:${id}`, nomJeu(id), '', T.jeux[id].genre)).join('')}</div>`
  montrer('accueil', 'feria', `${groupe(T.arcades, ARCADES)}${groupe(T.ouvertes, ENIGMES)}
    <nav><div class="paire">${boutonGalop()}${bouton('accueil', T.accueil)}</div></nav>`)
}

// ---------- Jeux ----------
const niveauDe = (id: string) => (sauvegarde.niveaux[id] ??= { niveau: 1, suite: 0 })
function nouvelle(id: string): EnCours {
  const niveau = niveauDe(id).niveau
  const etatJeu = id === 'chevauchee' ? creerCourse('chevauchee', nouvelleGraine(), sauvegarde.niveaux) : JEUX[id].creer(hasard, niveau)
  return { id, niveau, etat: etatJeu, aides: 0 }
}
function demonter() {
  instance?.detruire()
  instance = null
  message.className = ''
  corps.innerHTML = ''
  corps.onclick = null
}
function ouvrir(parcours: NomParcours, ec: EnCours, reprise = false) {
  arreter()
  demonter()
  courant = { parcours, ec, fini: false }
  sauvegarde.dernier = parcours
  sauvegarde[parcours].enCours = ec
  sauver()
  message.className = ''
  if (ec.id === 'chevauchee') {
    course = ec.etat
    if (parcours === 'route') course.decor ??= etapeRoute().decor
    preparerCourse()
  } else {
    app.dataset.type = typeJeu(ec.id)
    $('#nom').textContent = nomCourant()
    indice.hidden = true
    pied.innerHTML = `${typeJeu(ec.id) === 'enigme' ? `<button class="puce" data-a="aide">${T.aide}</button>` : ''}<button class="puce" data-a="passer">${T.passer}</button>`
    montrer('activite')
    const racine = document.createElement('div')
    racine.className = `racine ${ec.id}`
    corps.replaceChildren(racine)
    instance = JEUX[ec.id].monter({
      racine, etat: ec.etat, niveau: ec.niveau, dire, compteur,
      sauver: () => { if (courant?.ec === ec && !courant.fini) sauver() },
      finir: (b) => { if (courant?.ec === ec) finir(b) },
    })
  }
  // Une énigme de l'histoire s'ouvre toujours sur sa mise en scène.
  if (!sauvegarde.vues.includes(ec.id) || (!reprise && (parcours === 'escape' || pasJoue()?.type === 'enigme'))) return regle()
  repartir(reprise)
}
function preparerCourse() {
  app.dataset.type = course.mode
  montrer('jeu')
  rendu.vider()
  vuBarre = ''
  afficherQuestion(course.porte)
  majBarre()
  rendu.dessiner(course)
}
// Relance ce qui est à l'écran. Les jeux d'adresse repartent après un décompte quand on les a quittés.
function repartir(avecDecompte = true) {
  if (couche === 'jeu') avecDecompte ? compter(lancer) : lancer()
  else if (couche === 'activite' && !courant?.fini) {
    if (avecDecompte && app.dataset.type === 'arcade') compter(() => instance?.marche(true))
    else instance?.marche(true)
  }
}
function regle() {
  const id = courant!.ec.id, pas = pasJoue()
  const lieu = courant!.parcours === 'escape' ? trouverLieu(courant!.ec.etat.lieu) : null
  const lignes = id === 'chevauchee' ? T.aideLignes : [T.jeux[id].regle]
  montrer(couche, 'regle', `<div class="carte"><h2>${nomCourant()}</h2>${pas?.type === 'enigme' ? `<p>${pas.intro}</p>` : ''}${lieu ? `<p>${lieu.intro}</p>` : ''}<ul>${lignes.map((l) => `<li>${l}</li>`).join('')}</ul></div>
    <nav>${bouton('regleLue', T.jouer, 'principal')}${boutonGalop()}</nav>`)
}

// ---------- Fin d'une épreuve ----------
function finir(b: Bilan, passe = false) {
  if (!courant || courant.fini) return
  const pas = pasJoue()
  courant.fini = true
  const { ec, parcours } = courant, type = typeJeu(ec.id)
  const n = niveauDe(ec.id)
  // Les énigmes de l'histoire ont une difficulté fixe, elles ne règlent pas celle des autres modes.
  if (type === 'enigme' && parcours !== 'histoire' && parcours !== 'escape') n.niveau += passe || ec.aides >= 3 ? -1 : ec.aides === 0 ? 1 : 0
  else if (type === 'arcade' && !passe) n.niveau += b.reussi ? 1 : -1
  n.niveau = Math.max(1, Math.min(NIVEAU_MAX, n.niveau))
  sauvegarde[parcours].enCours = null
  if (parcours === 'route') { sauvegarde.route.n++; sauvegarde.route.derniers = [...sauvegarde.route.derniers, ec.id].slice(-6) }
  if (parcours === 'escape') { const e = sauvegarde.escape, { lieu } = ec.etat; delete e.gardes[lieu]; if (!e.finis.includes(lieu)) e.finis.push(lieu); e.aLire = lieu }
  if (parcours === 'histoire') terminerPas(pas?.type === 'enigme' ? pas.pages : [])
  sauver()
  if (passe) { arreter(); return suivre(parcours) }
  if (type === 'enigme') {
    // La grille résolue reste visible, le joueur enchaîne quand il veut.
    instance?.marche(false)
    if (ec.aides < 3) dire(T.resolu, 'bravo')
    if (b.lignes) { indice.innerHTML = b.lignes.map(([k, v]) => `${k} : <b>${v}</b>`).join('<br>'); indice.hidden = false }
    pied.innerHTML = bouton('suite', T.suite, 'principal')
    return
  }
  arreter()
  const mot = T.arrivee[(b.lignes?.length ?? 0) + Number(ec.id.length) & 3]
  montrer(couche, 'bilan', `<div class="carte"><h2>${ec.id === 'chevauchee' ? T.arriveeTitre : nomJeu(ec.id)}</h2>
    ${ec.id === 'chevauchee' ? `<p>${mot}</p>` : ''}<dl>${(b.lignes ?? []).map(([k, v]) => `<dt>${k}</dt><dd>${v}</dd>`).join('')}</dl></div>
    <nav>${bouton('suite', T.suite, 'principal')}${parcours === 'feria' ? bouton(`feria:${ec.id}`, T.encore) : ''}
    <div class="paire">${boutonGalop()}${bouton('accueil', T.accueil)}</div></nav>`)
}
function suivre(parcours: NomParcours) {
  if (parcours === 'feria') return feria()
  if (parcours === 'histoire') return histoire()
  if (parcours === 'escape') return escape()
  route()
}
function route() {
  const r = sauvegarde.route
  if (r.enCours) return ouvrir('route', r.enCours, true)
  if (r.n % PAR_ETAPE === 0 && ecranNom !== 'recit') {
    const e = etapeRoute()
    arreter()
    demonter()
    decor(e.decor)
    return montrer('accueil', 'recit', `<div class="bulle"><h2>${e.nom}</h2><p>${e.texte}</p></div>
      <nav>${bouton('route', T.suite, 'principal')}<div class="paire">${boutonGalop()}${bouton('accueil', T.accueil)}</div></nav>`)
  }
  ouvrir('route', nouvelle(prochaineEpreuve(hasard, r.n, r.derniers)))
}

// ---------- L'histoire ----------
function terminerPas(pages: number[]) {
  const h = sauvegarde.histoire
  h.aLire.push(...pages)
  h.etape = pasSuivant(h.etape)
  // La dernière page vient avec la fin.
  if (h.etape === 'c3-epilogue') h.aLire.push(PAGE_FINALE)
}
function histoire() {
  const h = sauvegarde.histoire
  sauvegarde.dernier = 'histoire'
  if (h.enCours) return ouvrir('histoire', h.enCours, true)
  arreter()
  demonter()
  const premiere = !h.etape
  h.etape ||= PAS[0].id
  sauver()
  const pas = trouverPas(h.etape), chap = pas ? chapitre(pas.id) : 3
  decor(pas?.decor ?? DECORS_CHAPITRES[chap - 1])
  if (h.aLire.length) return montrer('accueil', 'page', `${pageCarnet(h.aLire[0], T.nouvellePage)}<nav>${bouton('pageLue', T.suite, 'principal')}${boutonGalop()}</nav>`)
  const bas = `<div class="paire">${boutonGalop()}${bouton('accueil', T.accueil)}</div></nav>`
  if (!pas) return montrer('accueil', 'recit', `<div class="bulle"><h2>${T.finTitre}</h2><p>${T.finTexte}</p></div>
    <nav>${bouton('route', T.route, 'principal')}<div class="paire">${bouton('autreFin', T.autreFin)}${bouton('recommencer', T.recommencer)}</div>${bas}`)
  if (pas.type === 'scene') {
    const c = pas.carreau
    return montrer('accueil', 'scene', `<header><b>${T.chapitre(chap)}</b><h2>${pas.titre}</h2>${premiere ? `<p>${T.inventee}</p>` : ''}</header>
      <div class="bulles">${c ? `<div class="carreau">${svg(c.symbole)}<b>${c.valeur}</b></div>` : ''}${visibles(pas.bulles, h.choix).map((b, i) => `<p class="${b.qui ? 'dit' : ''}"${i ? ' hidden' : ''}>${b.qui ? `<b>${b.qui}</b>` : ''}${b.t}</p>`).join('')}</div>
      <nav>${bouton('bulle', T.suite, 'principal')}${bas}`)
  }
  if (pas.type === 'choix') return montrer('accueil', 'recit', `<div class="bulle"><h2>${pas.question}</h2></div>
    <nav>${pas.options.map(([v, t]) => bouton(`choisir:${v}`, t, 'option')).join('')}${bas}`)
  if (pas.type === 'enigme') return ouvrir('histoire', { id: pas.jeu, niveau: 1, etat: pas.etat(), aides: 0 })
  const ec = nouvelle(pas.jeu)
  if (pas.jeu === 'chevauchee') {
    const chemin = pas.id === 'c2-course' ? CHEMINS[h.choix.chemin] : undefined
    ec.etat.decor = chemin?.decor ?? pas.decor ?? DECORS_CHAPITRES[chap - 1]
    ec.etat.obstacles = chemin?.obstacles
  }
  ouvrir('histoire', ec)
}
// Une bulle de plus, puis la suite de l'histoire.
function bulle() {
  const suivante = ecran.querySelector<HTMLElement>('.bulles p[hidden]')
  if (suivante) { suivante.hidden = false; return }
  terminerPas([])
  sauver()
  histoire()
}

// ---------- Les huit coffrets ----------
function escape() {
  const e = sauvegarde.escape
  // Un coffret laissé en route retourne à sa place, on le retrouve tel quel.
  if (e.enCours) { e.gardes[e.enCours.etat.lieu] = e.enCours.etat; e.enCours = null; sauver() }
  arreter()
  demonter()
  decor()
  if (e.aLire) return pageVraie(e.aLire)
  const suivant = LIEUX.find((l) => !e.finis.includes(l.id)), rang = (id: string) => LIEUX.findIndex((l) => l.id === id)
  montrer('accueil', 'escape', `<header><h2>${suivant ? T.escape : T.coffre.finTitre}</h2><p>${suivant ? T.coffre.accroche : T.coffre.finTexte}</p></header>
    ${carte(LIEUX.map((l) => l.id), e.finis, suivant?.id)}
    <div class="stands">${LIEUX.map((l, i) => (e.finis.includes(l.id) ? bouton(`vrai:${l.id}`, `✓ ${T.coffre.ouvrir(i + 1, l.nom)}`) : l === suivant ? bouton(`lieu:${l.id}`, T.coffre.ouvrir(i + 1, l.nom), 'principal') : `<span class="bouton close">${T.coffre.ouvrir(rang(l.id) + 1, l.nom)}</span>`)).join('')}</div>
    <nav><div class="paire">${boutonGalop()}${bouton('accueil', T.accueil)}</div></nav>`)
}
function ouvrirLieu(id: string) {
  const e = sauvegarde.escape
  e.gardes[id] ??= creerCoffre(trouverLieu(id), id !== LIEUX[0].id)
  ouvrir('escape', { id: 'coffre', niveau: 1, etat: e.gardes[id], aides: 0 })
}
const CLASSES = { Attesté: 'atteste', Légende: 'legende', Discuté: 'discute' }
function pageVraie(id: string) {
  const l = trouverLieu(id), n = LIEUX.indexOf(l)
  montrer('accueil', 'page', `<div class="carte feuille vrai defile"><header><svg viewBox="0 0 100 100">${PIECES[n]}</svg><div><small>${T.coffre.vrai}</small><h2>${l.nom}</h2></div></header>
    ${l.vrai.map((v) => `<section><h3>${v.titre}</h3><p>${v.texte}</p><p class="etiquette ${CLASSES[v.etiquette]}"><b>${v.etiquette}</b>${v.detail ? ` ${v.detail}` : ''}</p></section>`).join('')}</div>
    <nav>${bouton('vraiLu', T.suite, 'principal')}<div class="paire">${boutonGalop()}${bouton(`lieu:${id}`, T.coffre.refaire)}</div></nav>`)
}

// ---------- Le Carnet ----------
const pageCarnet = (n: number, titre = T.page(n)) => {
  const p = CARNET[n - 1]
  return `<div class="carte feuille">${vignette(n)}<small>${titre}</small><h2>${p.titre}</h2><p>${p.texte}</p>
    <p class="etiquette ${CLASSES[p.etiquette]}"><b>${p.etiquette}</b>${p.detail ? ` ${p.detail}` : ''}</p>
    ${p.lieu ? `<p class="lieu"><b>${T.aVoir} :</b> ${p.lieu}</p>` : ''}</div>`
}
const lues = () => Object.keys(sauvegarde.souvenirs).map(Number).sort((a, b) => a - b)
function carnet() {
  const l = lues()
  montrer(couche, 'carnet', `<h2>${T.carnetTitre}</h2>${l.length ? '' : `<p>${T.carnetVide}</p>`}
    <div class="stands">${CARNET.map((p, i) => (l.includes(i + 1) ? bouton(`page:${i + 1}`, p.titre) : `<span class="bouton close">${T.page(i + 1)}</span>`)).join('')}</div>
    <nav><div class="paire">${boutonGalop()}${bouton('retourCarnet', T.retour)}</div></nav>`)
}
function ouvrirPage(n: number) {
  const l = lues(), i = l.indexOf(n)
  montrer(couche, 'page', `${pageCarnet(n)}<nav><div class="paire">${i > 0 ? bouton(`page:${l[i - 1]}`, '←') : '<span></span>'}${i < l.length - 1 ? bouton(`page:${l[i + 1]}`, '→') : '<span></span>'}</div>
    <div class="paire">${boutonGalop()}${bouton('carnet', T.carnet)}</div></nav>`)
}

// ---------- Aide et pause ----------
function aide() {
  instance?.marche(false)
  const { id } = courant!.ec
  montrer(couche, 'aide', `<div class="carte"><h2>${nomCourant()}</h2><p>${T.jeux[id].regle}</p></div><nav>
    <div class="paire">${bouton('aide:1', `${T.indice} 1`)}${bouton('aide:2', `${T.indice} 2`)}</div>
    <div class="paire">${bouton('aide:3', T.solution)}${bouton('passer', T.passer)}</div>
    ${bouton('continuer', T.continuer, 'principal')}</nav>`)
}
function donnerAide(n: 1 | 2 | 3) {
  const ec = courant!.ec
  ec.aides = Math.max(ec.aides, n)
  montrer(couche)
  // Les jeux qui se jouent dans le temps (cloches) se relancent eux-mêmes dans aide().
  const pas = pasJoue(), generique = instance!.aide!(n)
  const texte = (pas?.type === 'enigme' && pas.aides?.[n - 1]) || generique
  if (courant!.fini) return
  indice.textContent = texte
  indice.hidden = false
  sauver()
  if (n === 3 && !instance!.passer) finir({ reussi: true })
}
function pause() {
  arreter()
  sauver()
  montrer(couche, 'pause', `<h2>${T.pause}</h2><nav>
    ${bouton('continuer', T.continuer, 'principal')}${boutonGalop()}
    <div class="paire">${bouton('regle', T.regle)}${bouton('passer', T.passer)}</div>${courant?.parcours === 'escape' ? bouton('escape', T.coffre.carte) : ''}
    <div class="paire">${bouton('carnet', T.carnet)}${bouton('accueil', T.accueil)}</div></nav>`)
}

async function reglages() {
  const page = () => {
    const e = etat
    const reseau = !e ? T.verification : `<b class="${e.pret ? 'ok' : 'ko'}">${e.pret ? '✓ ' + T.pret : T.pasPret}</b>
      <br>${e.valides} ${T.pretDetail} ${e.total}
      ${e.manquants.length ? `<br>${T.manquants} : ${e.manquants.join(', ')}` : ''}`
    montrer('accueil', 'reglages', `<div class="carte"><h2>${T.horsLigne}</h2>
      <p>${reseau}</p>
      <p>${sauver() ? T.sauvegardeOk : T.sauvegardeKo}</p>
      <p>${horsligne.installee() ? T.iconeOk : `${T.iconeKo}.<br>${T.installer}`}</p>
      <p class="version">${T.version} ${__APP_VERSION__} · ${horsligne.versionAffichee()}</p></div>
      <nav>${bouton('reglages', T.reverifier)}${boutonGalop()}${bouton('accueil', T.accueil, 'principal')}</nav>`)
  }
  etat = null
  page()
  await controler()
  if (ecranNom === 'reglages') page()
}
let controle: Promise<void> | null = null
// Un seul contrôle à la fois, sinon un résultat ancien pourrait remplacer un récent.
const controler = (): Promise<void> => (controle ??= (async () => {
  let e = await horsligne.verifier()
  // Pendant la première installation, c'est le service worker qui télécharge.
  const installe = (await navigator.serviceWorker?.getRegistration())?.active
  for (let i = 0; i < 2 && installe && e.manquants.length && navigator.onLine; i++) {
    await horsligne.reparer(e)
    e = await horsligne.verifier()
  }
  etat = e
  controle = null
})())

// ---------- Au galop ----------
function galop() {
  if (avantGalop) return
  arreter()
  avantGalop = { couche, nom: ecranNom, html: ecran.innerHTML, course }
  sauver()
  course = creerCourse('galop', nouvelleGraine(), sauvegarde.niveaux)
  message.className = ''
  preparerCourse()
  lancer()
}
function reprendre() {
  const a = avantGalop!
  avantGalop = null
  arreter()
  sauver()
  message.className = ''
  if (a.couche === 'accueil' && a.nom === 'accueil') return accueil()
  course = a.course
  if (a.couche === 'jeu') preparerCourse()
  else { rendu.vider(); rendu.dessiner(course); if (a.couche === 'activite') app.dataset.type = typeJeu(courant!.ec.id) }
  montrer(a.couche, a.nom, a.html)
  if (!a.nom) repartir()
}

// ---------- Décompte et arrière-plan ----------
let minuterie = 0
function annulerDecompte() {
  clearInterval(minuterie)
  decompte.hidden = true
}
function compter(puis: () => void) {
  annulerDecompte()
  let n = 3
  decompte.textContent = String(n)
  decompte.hidden = false
  minuterie = window.setInterval(() => {
    if (--n > 0) return void (decompte.textContent = String(n))
    annulerDecompte()
    puis()
  }, 1000)
}
const couchee = matchMedia('(orientation: landscape) and (max-height: 500px)')
function surVisibilite() {
  if (document.hidden || couchee.matches) {
    arreter()
    sauver()
  } else if (!ecranNom) repartir()
}
document.addEventListener('visibilitychange', surVisibilite)
couchee.addEventListener('change', surVisibilite)
window.addEventListener('pagehide', () => sauver())

// ---------- Commandes ----------
const actions: Record<string, (arg: string) => void> = {
  route, accueil, histoire, bulle, carnet, reglages, galop, reprendre, pause, aide: (n) => (n ? donnerAide(Number(n) as 1 | 2 | 3) : aide()), regle,
  escape, lieu: (id) => { sauvegarde.escape.aLire = ''; ouvrirLieu(id) }, vrai: (id) => pageVraie(id), vraiLu: () => { sauvegarde.escape.aLire = ''; sauver(); escape() },
  feria: (id) => (id ? ouvrir('feria', nouvelle(id)) : feria()),
  page: (n) => ouvrirPage(Number(n)),
  retourCarnet: () => (couche === 'accueil' ? accueil() : pause()),
  pageLue: () => { lirePage(sauvegarde.souvenirs, sauvegarde.histoire.aLire.shift()!); sauver(); histoire() },
  choisir: (v) => {
    const pas = trouverPas(sauvegarde.histoire.etape)
    if (pas?.type !== 'choix') return
    sauvegarde.histoire.choix[pas.cle] = v
    terminerPas([])
    sauver()
    histoire()
  },
  autreFin: () => { sauvegarde.histoire.etape = 'choix-fin'; histoire() },
  recommencer: () => { sauvegarde.histoire = { etape: '', choix: {}, aLire: [], enCours: null }; histoire() },
  continuerPartie: () => sauvegarde.dernier === 'histoire' ? histoire() : ouvrir(sauvegarde.dernier, sauvegarde[sauvegarde.dernier].enCours!, true),
  regleLue: () => {
    const { id } = courant!.ec, premiere = !sauvegarde.vues.includes(id)
    if (premiere) sauvegarde.vues.push(id)
    sauver()
    montrer(couche)
    repartir(!premiere)
  },
  continuer: () => { montrer(couche); repartir() },
  passer: () => (instance?.passer && !courant!.fini ? (montrer(couche), instance.passer(), courant!.fini || repartir()) : courant!.fini ? suivre(courant!.parcours) : finir({ reussi: false }, true)),
  suite: () => suivre(courant!.parcours),
  maj: horsligne.installerMaj,
}
app.addEventListener('click', (e) => {
  const a = (e.target as Element).closest<HTMLElement>('[data-a]')?.dataset.a
  // Dans une scène, toucher n'importe où fait avancer les bulles, sans jamais quitter la scène.
  if (!a) { if (ecranNom === 'scene' && ecran.querySelector('.bulles p[hidden]')) bulle(); return }
  const [nom, arg = ''] = a.split(':')
  actions[nom](arg)
})

// Une étape franchie dans un coffret : l'aide affichée ne vaut plus.
corps.addEventListener('etape', () => { indice.hidden = true })

let doigt: { id: number; x: number; y: number; t: number; voie: number } | null = null
jeu.addEventListener('pointerdown', (e) => {
  if (course.mode === 'galop') {
    if (!enMarche) return
    doigt = { id: e.pointerId, x: e.clientX, y: e.clientY, t: e.timeStamp, voie: course.voie }
    geste(course, e.clientX < innerWidth / 2 ? 'gauche' : 'droite')
  } else doigt = { id: e.pointerId, x: e.clientX, y: e.clientY, t: e.timeStamp, voie: course.voie }
})
jeu.addEventListener('pointermove', (e) => {
  if (!doigt || e.pointerId !== doigt.id || !enMarche) return
  const dx = e.clientX - doigt.x, dy = e.clientY - doigt.y
  if (course.mode === 'galop') {
    // Une vraie glissade rapide l'emporte sur le côté touché.
    if (e.timeStamp - doigt.t > 250) doigt = null
    else if (Math.abs(dx) > 50 && Math.abs(dx) > 2 * Math.abs(dy)) {
      course.voie = doigt.voie
      geste(course, dx < 0 ? 'gauche' : 'droite')
      doigt = null
    }
    return
  }
  if (Math.max(Math.abs(dx), Math.abs(dy)) < 26) return
  geste(course, Math.abs(dx) > Math.abs(dy) ? (dx < 0 ? 'gauche' : 'droite') : dy < 0 ? 'haut' : 'bas')
  // On repart d'ici : plusieurs gestes peuvent s'enchaîner sans lever le doigt.
  doigt = { ...doigt, x: e.clientX, y: e.clientY }
})
for (const t of ['pointerup', 'pointercancel'] as const) jeu.addEventListener(t, () => { doigt = null })
// Ni défilement, ni zoom, ni menu contextuel accidentels.
document.addEventListener('touchmove', (e) => { if (!(e.target as Element).closest('.defile')) e.preventDefault() }, { passive: false })
for (const t of ['gesturestart', 'contextmenu', 'dblclick']) document.addEventListener(t, (e) => e.preventDefault())

// ---------- Départ ----------
new ResizeObserver(() => {
  rendu.dimensionner()
  rendu.dessiner(course)
}).observe(app)
rendu.dimensionner()
accueil()
const actualiser = async () => {
  await controle
  await controler()
  if (ecranNom === 'accueil' && !avantGalop) accueil()
}
void horsligne.demarrer(actualiser)
void actualiser()
