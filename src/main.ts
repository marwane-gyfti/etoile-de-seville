import { TEXTES as T } from './contenu/textes'
import * as horsligne from './horsligne'
import { avancer, COEURS, creerCourse, geste, multiplicateur, nouvelleGraine, type Course, type Evenement } from './logique/course'
import type { Choix, Porte } from './logique/portes'
import { charger, enregistrer } from './logique/sauvegarde'
import { Rendu } from './rendu'
import { svg } from './symboles'

const app = document.querySelector<HTMLDivElement>('#app')!
app.innerHTML = `
  <canvas id="scene"></canvas>
  <div id="jeu" hidden>
    <div id="barre">
      <span id="coeurs" aria-label="Cœurs"></span>
      <span id="score"></span><span id="multi"></span>
      <button class="puce galop" data-a="galop">${T.galop}</button>
      <button class="puce reprendre" data-a="reprendre">${T.reprendre}</button>
      <button class="puce pause" data-a="pause" aria-label="${T.pause}"><i></i><i></i></button>
    </div>
    <div id="question"></div>
    <div id="message"></div>
    <button class="puce passer" data-a="passer">${T.passer}</button>
  </div>
  <div id="voile"></div>
  <div id="ecran"></div>
  <div id="decompte" hidden></div>
  <div id="tourner"><p>${T.tourner}</p></div>`
const $ = <E extends HTMLElement>(s: string) => app.querySelector<E>(s)!
const jeu = $('#jeu'), ecran = $('#ecran'), question = $('#question'), message = $('#message'), decompte = $('#decompte'), voile = $('#voile')

const rendu = new Rendu($<HTMLCanvasElement>('#scene'))
const sauvegarde = charger(localStorage)
const sauver = () => enregistrer(localStorage, sauvegarde)

type NomEcran = 'accueil' | 'jeu' | 'pause' | 'aide' | 'arrivee' | 'reglages'
let ecranActuel: NomEcran = 'accueil'
let course: Course = sauvegarde.chevauchee ?? creerCourse('chevauchee', 1930, sauvegarde.niveaux)
let enMarche = false
let etat: horsligne.Etat | null = null
// Ce que « Reprendre » restaure en quittant Au galop.
let retour: { ecran: NomEcran; course: Course; html: string } | null = null

// ---------- Boucle ----------
let precedent = 0
function image(ts: number) {
  if (!enMarche) return
  const dt = Math.min(0.05, precedent ? (ts - precedent) / 1000 : 1 / 60)
  precedent = ts
  for (const e of avancer(course, dt, sauvegarde.niveaux)) reagir(e)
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
  annulerDecompte()
}

// ---------- Barre et question ----------
let vuBarre = ''
let vuVoie = -1
function majBarre() {
  const m = multiplicateur(course.serie)
  const cle = `${course.coeurs}|${course.score}|${m}`
  if (cle !== vuBarre) {
    vuBarre = cle
    $('#coeurs').textContent = '♥'.repeat(course.coeurs) + '♡'.repeat(COEURS - course.coeurs)
    $('#score').innerHTML = `${svg('orange')}${course.score}`
    const multi = $('#multi')
    if (multi.textContent !== `×${m}`) {
      multi.textContent = `×${m}`
      animer(multi, 'grandit')
    }
    multi.classList.toggle('actif', m > 1)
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
    case 'fin': return arriver()
  }
}

// ---------- Écrans ----------
function montrer(nom: NomEcran, html = '') {
  ecranActuel = nom
  jeu.hidden = nom !== 'jeu'
  ecran.className = nom === 'jeu' ? '' : `ouvert ${nom}`
  ecran.innerHTML = html
}
const bouton = (action: string, texte: string, classe = '', detail = '') =>
  `<button class="bouton ${classe}" data-a="${action}">${texte}${detail ? `<small>${detail}</small>` : ''}</button>`

function accueil() {
  arreter()
  course = sauvegarde.chevauchee ?? creerCourse('chevauchee', 1930, sauvegarde.niveaux)
  rendu.vider()
  rendu.dessiner(course)
  const pret = etat && (etat.pret ? `<b class="ok">✓</b> ${T.pret}` : T.pasPret)
  montrer('accueil', `
    <header class="enseigne"><h1>${T.titre}</h1><p>${T.sousTitre}</p></header>
    <nav>
      ${bouton('jouer', sauvegarde.chevauchee ? T.continuer : T.chevaucher, 'principal')}
      ${bouton('galop', T.galop, 'galop', T.galopDetail)}
      ${horsligne.majPrete() ? bouton('maj', T.majPrete) : ''}
      ${bouton('reglages', pret || T.reglages, 'discret')}
    </nav>`)
}

function jouer(c: Course, avecDecompte: boolean) {
  course = c
  if (c.mode === 'chevauchee') sauvegarde.chevauchee = c
  app.dataset.mode = c.mode
  montrer('jeu')
  message.className = ''
  rendu.vider()
  vuBarre = ''
  afficherQuestion(c.porte)
  majBarre()
  rendu.dessiner(c)
  if (avecDecompte) compter()
  else lancer()
}
function nouvelleChevauchee() {
  jouer(creerCourse('chevauchee', nouvelleGraine(), sauvegarde.niveaux), false)
  sauver()
}

function pause() {
  arreter()
  sauver()
  montrer('pause', `<h2>${T.pause}</h2><nav>
    ${bouton('continuer', T.continuer, 'principal')}
    ${bouton('galop', T.galop, 'galop')}
    ${bouton('passer', T.passer)}
    ${bouton('accueil', T.accueil)}</nav>`)
}

function arriver() {
  arreter()
  const c = course
  sauvegarde.chevauchee = null
  sauver()
  montrer('arrivee', `<div class="carte"><h2>${T.arriveeTitre}</h2>
    <p>${T.arrivee[c.passees % T.arrivee.length]}</p>
    <dl><dt>${T.score}</dt><dd>${c.score}</dd><dt>${T.meilleureSerie}</dt><dd>${c.meilleure}</dd>
    <dt>${T.portesReussies}</dt><dd>${c.bonnes} / ${c.passees}</dd></dl></div>
    <nav>${bouton('repartir', T.repartir, 'principal')}${bouton('galop', T.galop, 'galop')}${bouton('accueil', T.accueil)}</nav>`)
}

function aide() {
  montrer('aide', `<div class="carte"><h2>${T.aideTitre}</h2><ul>${T.aide.map((l) => `<li>${l}</li>`).join('')}</ul></div>
    <nav>${bouton('aideVue', T.aideBouton, 'principal')}${bouton('galop', T.galop, 'galop')}</nav>`)
}

async function reglages() {
  const page = () => {
    const e = etat
    const reseau = !e ? T.verification : `<b class="${e.pret ? 'ok' : 'ko'}">${e.pret ? '✓ ' + T.pret : T.pasPret}</b>
      <br>${e.valides} ${T.pretDetail} ${e.total}
      ${e.manquants.length ? `<br>${T.manquants} : ${e.manquants.join(', ')}` : ''}`
    montrer('reglages', `<div class="carte"><h2>${T.horsLigne}</h2>
      <p>${reseau}</p>
      <p>${sauver() ? T.sauvegardeOk : T.sauvegardeKo}</p>
      <p>${horsligne.installee() ? T.iconeOk : `${T.iconeKo}.<br>${T.installer}`}</p>
      <p class="version">${T.version} ${__APP_VERSION__} · ${horsligne.versionAffichee()}</p></div>
      <nav>${bouton('reglages', T.reverifier)}${bouton('galop', T.galop, 'galop')}${bouton('accueil', T.accueil, 'principal')}</nav>`)
  }
  etat = null
  page()
  await controler()
  if (ecranActuel === 'reglages') page()
}

async function controler() {
  etat = await horsligne.verifier()
  if (etat.manquants.length && navigator.onLine) {
    await horsligne.reparer(etat)
    etat = await horsligne.verifier()
  }
}

// ---------- Au galop ----------
function galop() {
  if (course.mode === 'galop' && ecranActuel === 'jeu') return
  arreter()
  retour = { ecran: ecranActuel, course, html: ecran.innerHTML }
  jouer(creerCourse('galop', nouvelleGraine(), sauvegarde.niveaux), false)
  sauver()
}
function reprendre() {
  const r = retour!
  retour = null
  arreter()
  sauver()
  app.dataset.mode = 'chevauchee'
  if (r.ecran === 'jeu') return jouer(r.course, true)
  if (r.ecran === 'accueil') return accueil()
  course = r.course
  rendu.vider()
  rendu.dessiner(course)
  montrer(r.ecran, r.html)
}

// ---------- Décompte et arrière-plan ----------
let minuterie = 0
function annulerDecompte() {
  clearInterval(minuterie)
  decompte.hidden = true
}
function compter() {
  arreter()
  let n = 3
  decompte.textContent = String(n)
  decompte.hidden = false
  minuterie = window.setInterval(() => {
    if (--n > 0) return void (decompte.textContent = String(n))
    annulerDecompte()
    lancer()
  }, 1000)
}
const couche = matchMedia('(orientation: landscape) and (max-height: 500px)')
function surVisibilite() {
  if (document.hidden || couche.matches) {
    if (ecranActuel === 'jeu') arreter()
    sauver()
  } else if (ecranActuel === 'jeu') compter()
}
document.addEventListener('visibilitychange', surVisibilite)
couche.addEventListener('change', surVisibilite)
window.addEventListener('pagehide', () => sauver())

// ---------- Commandes ----------
const actions: Record<string, () => void> = {
  jouer: () => {
    if (!sauvegarde.aideVue) aide()
    else if (sauvegarde.chevauchee) jouer(sauvegarde.chevauchee, true)
    else nouvelleChevauchee()
  },
  aideVue: () => { sauvegarde.aideVue = true; actions.jouer() },
  repartir: nouvelleChevauchee,
  continuer: () => jouer(course, true),
  passer: arriver,
  pause, accueil, reglages, galop, reprendre,
  maj: horsligne.installerMaj,
}
app.addEventListener('click', (e) => {
  const a = (e.target as Element).closest<HTMLElement>('[data-a]')?.dataset.a
  if (a) actions[a]()
})

let doigt: { id: number; x: number; y: number; t: number; voie: number } | null = null
jeu.addEventListener('pointerdown', (e) => {
  if (course.mode === 'galop') {
    if (!enMarche || (e.target as Element).closest('button')) return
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
addEventListener('keydown', (e) => {
  const g = ({ ArrowLeft: 'gauche', ArrowRight: 'droite', ArrowUp: 'haut', ArrowDown: 'bas' } as const)[e.key as 'ArrowUp']
  if (g && enMarche && (course.mode === 'chevauchee' || g === ('gauche' as string) || g === ('droite' as string))) geste(course, g)
})
// Ni défilement, ni zoom, ni menu contextuel accidentels.
document.addEventListener('touchmove', (e) => { if (!(e.target as Element).closest('.carte')) e.preventDefault() }, { passive: false })
for (const t of ['gesturestart', 'contextmenu', 'dblclick']) document.addEventListener(t, (e) => e.preventDefault())

// ---------- Départ ----------
new ResizeObserver(() => {
  rendu.dimensionner()
  rendu.dessiner(course)
}).observe(app)
rendu.dimensionner()
accueil()
const actualiser = async () => {
  await controler()
  if (ecranActuel === 'accueil') accueil()
}
void horsligne.demarrer(actualiser)
void actualiser()
