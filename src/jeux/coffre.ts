// La vue d'un coffret : un objet qu'on tourne au doigt, des gros plans, une sacoche et une lentille.
import { OBJETS, trouverLieu } from '../contenu/coffres'
import { TEXTES as T } from '../contenu/textes'
import * as C from '../logique/coffre'
import { REGLES, type Point } from '../logique/mecanismes'
import { cadre, COMMUNS, dessinMeca, dessinSerrure, fondFace, GRAVURES, icone, manque, paysage, PIECES, STYLES, tiroir } from './coffre-dessins'
import { LIEUX } from '../contenu/coffres'
import { type Jeu } from './commun'

const ANGLES: Record<C.Face, number> = { avant: 0, droite: 90, arriere: 180, gauche: 270, dessus: 0 }
const FACES = Object.keys(ANGLES) as C.Face[]
const modulo = (x: number) => ((x % 360) + 360) % 360

// Met à jour un dessin sans le recréer, pour que les rotations et les glissements restent animés.
function accorder(vieux: Element, neuf: Element) {
  for (const a of [...vieux.attributes]) if (!neuf.hasAttribute(a.name)) vieux.removeAttribute(a.name)
  for (const a of [...neuf.attributes]) if (vieux.getAttribute(a.name) !== a.value) vieux.setAttribute(a.name, a.value)
  if (!neuf.childElementCount && !vieux.childElementCount) { if (vieux.textContent !== neuf.textContent) vieux.textContent = neuf.textContent; return }
  const v = [...vieux.children], n = [...neuf.children]
  if (v.length !== n.length || v.some((x, i) => x.tagName !== n[i].tagName)) return vieux.replaceChildren(...neuf.childNodes)
  v.forEach((x, i) => accorder(x, n[i]))
}
function peindre(hote: Element, html: string) {
  const t = document.createElement('div')
  t.innerHTML = html
  if (hote.firstElementChild && t.firstElementChild) accorder(hote.firstElementChild, t.firstElementChild)
  else hote.replaceChildren(...t.childNodes)
}

export const coffre: Jeu<C.Coffre> = {
  sorte: 'enigme',
  creer: () => C.creerCoffre(LIEUX[0], false),
  monter({ racine, etat: c, sauver, finir }) {
    const lieu = trouverLieu(c.lieu), s = STYLES[lieu.id], [l, h, p] = lieu.taille, rang = LIEUX.indexOf(lieu)
    let choisi = '' // objet de la sacoche en main
    let gros: { genre: 'etape' | 'indice' | 'objet'; id: string } | null = null
    let yaw = c.yaw, tangage = 0, cibleYaw = c.yaw, minuteur = 0, trame = 0, detruit = false

    racine.innerHTML = `${COMMUNS}${paysage(lieu.id)}<div class="scene3d"><div class="objet">
        ${FACES.map((f) => `<div class="face socle ${f}" data-socle="${f}"></div>`).join('')}
        ${FACES.map((f) => `<div class="face ${f}" data-face="${f}">${fondFace(lieu.id, f === 'droite' || f === 'gauche' ? p : l, f === 'dessus' ? p : h, f)}<div class="zones"></div><i class="ombre"></i></div>`).join('')}
      </div></div>
      <button class="tourner gauche" data-t="gauche" aria-label="${T.coffre.tourne.gauche}">‹</button><button class="tourner droite" data-t="droite" aria-label="${T.coffre.tourne.droite}">›</button>
      <button class="tourner haut" data-t="haut" aria-label="${T.coffre.tourne.haut}">⌃</button>
      <p class="progres"></p><div class="gros" hidden></div><p class="mot" hidden></p><div class="sacoche"></div>`
    const q = <E extends HTMLElement>(x: string) => racine.querySelector<E>(x)!
    const faces = racine.querySelectorAll<HTMLElement>('.face'), scene = q('.scene3d'), objet = q('.objet'), plan = q('.gros'), mot = q('.mot'), sac = q('.sacoche')
    racine.style.setProperty('--sombre', s.sombre); racine.style.setProperty('--moyen', s.moyen)
    for (const [k, v] of Object.entries({ l, h, p })) objet.style.setProperty(`--${k}`, `${v}px`)

    // ---------- Orientation ----------
    const repos = () => (c.haut ? -62 : -13)
    function orienter() {
      // L'œil, vu depuis le coffret. Seules les faces tournées vers lui sont dessinées, le socle d'abord :
      // chaque face porte sa transformation complète, le navigateur n'a aucun plan à trier.
      const t = (tangage * Math.PI) / 180, y = (yaw * Math.PI) / 180, haut = scene.clientHeight * -0.11, loin = 1210
      const oy = haut * Math.cos(t) + loin * Math.sin(t), fond = loin * Math.cos(t) - haut * Math.sin(t), ox = fond * Math.sin(y), oz = fond * Math.cos(y)
      const vue = (f: C.Face, marge: number) => ({ avant: oz > p / 2 + marge, arriere: -oz > p / 2 + marge, droite: ox > l / 2 + marge, gauche: -ox > l / 2 + marge, dessus: marge ? oy < h / 2 : oy < -h / 2 })[f]
      for (const f of faces) {
        const nom = f.dataset.face as C.Face
        const cote = nom ?? (f.dataset.socle as C.Face), montree = vue(cote, nom ? 0 : 13)
        f.style.visibility = montree ? 'visible' : 'hidden'
        if (!montree) continue
        const m = nom ? 0 : 13, bas = nom ? 0 : h / 2 + 13
        f.style.transform = `translateY(${haut}px) perspective(1150px) translateY(${-haut}px) translateZ(-60px) rotateX(${tangage}deg) rotateY(${-yaw}deg) ` + (cote === 'dessus'
          ? `translateY(${nom ? -h / 2 : h / 2}px) rotateX(90deg)`
          : `translateY(${bas}px) rotateY(${ANGLES[cote]}deg) translateZ(${(cote === 'avant' || cote === 'arriere' ? p : l) / 2 + m}px)`)
        if (!nom) continue
        // Lumière fixe, en haut à gauche : la face s'éclaire ou s'éteint quand elle tourne.
        const a = ((ANGLES[nom] - yaw + 28) * Math.PI) / 180
        f.style.setProperty('--nuit', String(nom === 'dessus' ? 0.02 : +(0.34 - 0.34 * Math.cos(a)).toFixed(3)))
      }
    }
    let avant = 0
    function animer(t: number) {
      trame = 0
      // Même vitesse à 60 et à 120 images par seconde.
      const dy = cibleYaw - yaw, dt = repos() - tangage, pas = 1 - Math.exp(-Math.max(8, t - avant) / 75)
      avant = t
      yaw += dy * pas; tangage += dt * pas
      if (Math.abs(dy) < 0.15 && Math.abs(dt) < 0.15) { yaw = cibleYaw; tangage = repos() }
      else if (!detruit) trame = requestAnimationFrame(animer)
      orienter()
    }
    const lancer = () => { if (!trame) { avant = performance.now(); trame = requestAnimationFrame(animer) } }
    const DECALAGE = 11 // au repos, on voit toujours un peu d'une deuxième face
    function viser(quart: number, haut = false) {
      c.yaw = quart * 90 - DECALAGE; c.haut = haut
      cibleYaw = c.yaw
      q('.tourner.haut').classList.toggle('bas', haut)
      q('.tourner.haut').setAttribute('aria-label', haut ? T.coffre.tourne.bas : T.coffre.tourne.haut)
      lancer()
    }
    const quart = () => Math.round((cibleYaw + DECALAGE) / 90)
    function montrerFace(f: C.Face) {
      if (f === 'dessus') return viser(Math.round(quart() / 4) * 4, true)
      const ici = quart() * 90
      viser(quart() + Math.round((modulo(ANGLES[f] - ici + 180) - 180) / 90))
    }

    // ---------- Les faces ----------
    const dessinEtape = (e: C.Etape) => {
      if (e.type === 'poser') {
        const pour = e.pour && lieu.etapes.find((x) => x.id === e.pour)
        return pour && pour.type === 'meca' ? dessinMeca(pour.m, REGLES[pour.m.t].depart(pour.m), s) + manque(e.besoin) : dessinPose(e)
      }
      if (C.butin(e) && C.fait(c, e.id)) return C.fait(c, C.butin(e)) ? dessinMeca(e.m, C.etatMeca(c, e), s) : tiroir(e.donne!, s)
      return dessinMeca(e.m, C.etatMeca(c, e), s)
    }
    // Les étapes posées sur un mécanisme déjà résolu (encre, papier) le laissent voir.
    function dessinPose(e: C.Etape & { type: 'poser' }) {
      const dessous = lieu.etapes.find((x) => x.type === 'meca' && x.m.t === 'ordre' && x.face === e.face && x.x === e.x && x.y === e.y)
      if (dessous?.type !== 'meca') return dessinSerrure(e.besoin, s, C.fait(c, e.id))
      return dessinMeca(dessous.m, C.etatMeca(c, dessous), s) + (C.fait(c, e.id) ? '' : manque(e.besoin))
    }
    const zone = (z: { id: string; x: number; y: number; c: number }, genre: string, classe: string, html: string) =>
      `<button class="zone ${classe}" data-z="${genre}:${z.id}" style="left:${z.x}px;top:${z.y}px;width:${z.c}px;height:${z.c}px"><i></i>${cadre(html)}</button>`
    const vus: Record<string, string> = {}
    function dessiner() {
      for (const f of FACES) {
        const html = lieu.indices.filter((i) => i.face === f).map((i) => zone(i, 'indice', 'plate', GRAVURES[`${lieu.id}.${i.id}`](s))).join('') +
          lieu.etapes.filter((e) => e.face === f && C.visible(c, lieu, e)).map((e) => {
            const plein = C.butin(e) && C.fait(c, e.id) && !C.fait(c, C.butin(e))
            return zone(e, 'etape', plein ? 'ouverte' : C.fait(c, e.id) ? 'faite' : '', dessinEtape(e))
          }).join('')
        if (vus[f] !== html) { vus[f] = html; q(`[data-face=${f}] .zones`).innerHTML = html }
      }
      const total = lieu.etapes.length
      q('.progres').textContent = T.coffre.faits(lieu.etapes.filter((e) => C.fait(c, e.id)).length, total)
      sac.innerHTML = c.sac.length ? c.sac.map((o) => `<button class="${o === choisi || (o === 'lentille' && c.loupe) ? 'pris' : ''}" data-o="${o}" aria-label="${OBJETS[o].nom}">${icone(o)}</button>`).join('') : `<span>${T.coffre.sac}</span>`
      racine.classList.toggle('loupe', c.loupe)
    }

    // ---------- Petits messages ----------
    function dire(t: string) {
      clearTimeout(minuteur)
      mot.textContent = t; mot.hidden = false
      mot.classList.remove('parait'); void mot.offsetWidth; mot.classList.add('parait')
      minuteur = window.setTimeout(() => { mot.hidden = true }, 4200)
    }

    // ---------- Gros plan ----------
    const etapeDe = (id: string) => lieu.etapes.find((e) => e.id === id)!
    function reculer() { gros = null; plan.hidden = true; plan.innerHTML = ''; dessiner() }
    function approcher(g: NonNullable<typeof gros>) {
      gros = g
      mot.hidden = true
      plan.hidden = false
      plan.dataset.genre = g.genre
      plan.innerHTML = `<h3></h3><div class="vue"></div><p></p><button class="reculer" data-r>${T.coffre.reculer}</button>`
      actualiserPlan()
    }
    function actualiserPlan() {
      if (!gros) return
      const vue = plan.querySelector('.vue')!, titre = plan.querySelector('h3')!, texte = plan.querySelector('p')!
      if (gros.genre === 'objet') {
        titre.textContent = OBJETS[gros.id].nom; texte.textContent = OBJETS[gros.id].texte
        return peindre(vue, icone(gros.id))
      }
      if (gros.genre === 'indice') {
        const i = lieu.indices.find((x) => x.id === gros!.id)!
        titre.textContent = i.titre; texte.textContent = c.loupe && i.lentille ? i.lentille : i.texte
        return peindre(vue, cadre(GRAVURES[`${lieu.id}.${i.id}`](s)))
      }
      const e = etapeDe(gros.id)
      if (e.type !== 'meca') return
      titre.textContent = e.titre; texte.textContent = C.fait(c, e.id) ? T.coffre.dejaOuvert : e.texte
      peindre(vue, cadre(dessinMeca(e.m, C.etatMeca(c, e), s)))
    }

    // ---------- Avancer ----------
    const franchi = () => racine.dispatchEvent(new Event('etape', { bubbles: true }))
    function resolue() {
      choisi = ''
      franchi()
      dessiner()
      sauver()
      if (!C.termine(c, lieu)) return false
      racine.classList.add('fini'); c.loupe = false
      dessiner()
      gros = null; plan.hidden = false; plan.dataset.genre = 'fin'
      plan.innerHTML = `<h3>${T.coffre.piece(rang + 1)}</h3><div class="vue piece"><svg viewBox="0 0 100 100">${PIECES[rang]}</svg></div><p>${lieu.fin}</p>`
      finir({ reussi: true })
      return true
    }
    function gagner(e: C.Etape) {
      C.resoudre(c, e)
      actualiserPlan()
      plan.classList.add('reussi')
      sauver()
      // Un instant pour voir le mécanisme résolu, puis on recule vers le coffret.
      window.setTimeout(() => {
        if (detruit) return
        plan.classList.remove('reussi')
        // La longue-vue reste ouverte : ce qu'on y voit sert d'indice.
        if (e.type === 'meca' && e.m.t === 'nettete') { actualiserPlan(); dessiner(); return }
        reculer()
        if (!resolue()) dire(C.butin(e) ? T.coffre.tiroir : T.resolu)
      }, 850)
    }
    function prendre(e: C.Etape) {
      const o = C.ramasser(c, e)
      if (!o) return
      franchi(); sauver(); dessiner()
      dire(T.coffre.trouve(OBJETS[o].nom))
    }
    function toucherZone(genre: string, id: string) {
      if (genre === 'indice') return approcher({ genre, id })
      const e = etapeDe(id)
      if (C.butin(e) && C.fait(c, e.id) && !C.fait(c, C.butin(e))) return prendre(e)
      if (e.type === 'poser') {
        if (C.fait(c, e.id)) return
        if (choisi && C.poser(c, e, choisi)) { if (!resolue() && e.pour) approcher({ genre: 'etape', id: e.pour }); return }
        return dire(choisi ? T.coffre.refus : e.texte)
      }
      approcher({ genre: 'etape', id })
    }
    function toucherObjet(o: string) {
      if (o === 'lentille') { c.loupe = !c.loupe; sauver(); dessiner(); actualiserPlan(); return }
      if (choisi === o) { choisi = ''; dessiner(); return approcher({ genre: 'objet', id: o }) }
      choisi = o
      dessiner()
      if (gros?.genre === 'objet') approcher({ genre: 'objet', id: o })
      else dire(OBJETS[o].nom)
    }

    // ---------- Gestes ----------
    const pointDe = (e: PointerEvent): Point => { const r = plan.querySelector('svg')!.getBoundingClientRect(); return { x: ((e.clientX - r.left) * 300) / r.width, y: ((e.clientY - r.top) * 300) / r.height } }
    let geste: { id: number; i: number; e: C.Etape & { type: 'meca' }; base: any; de: Point } | null = null
    plan.addEventListener('pointerdown', (ev) => {
      if (gros?.genre !== 'etape' || geste) return
      const cible = (ev.target as Element).closest<SVGElement>('.vue [data-i]'), e = etapeDe(gros.id)
      if (!cible || e.type !== 'meca' || C.fait(c, e.id)) return
      const i = Number(cible.dataset.i), regle = REGLES[e.m.t], etat = C.etatMeca(c, e)
      if (regle.tirer) {
        geste = { id: ev.pointerId, i, e, base: structuredClone(etat), de: pointDe(ev) }
        plan.setPointerCapture(ev.pointerId)
        if (e.m.t === 'heure') { regle.tirer(e.m, etat, i, geste.base, geste.de, geste.de); actualiserPlan() }
        return
      }
      const r = regle.agir!(e.m, etat, i)
      actualiserPlan()
      if (r === 'faux') { const v = plan.querySelector('.vue')!; v.classList.remove('non'); void (v as HTMLElement).offsetWidth; v.classList.add('non') }
      sauver()
      if (regle.ok(e.m, etat)) gagner(e)
    })
    plan.addEventListener('pointermove', (ev) => {
      if (!geste || ev.pointerId !== geste.id) return
      const { e, i, base, de } = geste
      REGLES[e.m.t].tirer!(e.m, C.etatMeca(c, e), i, base, de, pointDe(ev))
      actualiserPlan()
    })
    for (const t of ['pointerup', 'pointercancel'] as const) plan.addEventListener(t, (ev) => {
      if (!geste || (ev as PointerEvent).pointerId !== geste.id) return
      const { e } = geste
      geste = null
      sauver()
      if (REGLES[e.m.t].ok(e.m, C.etatMeca(c, e))) gagner(e)
    })

    let tour: { id: number; x: number; y: number; yaw: number; bouge: boolean } | null = null
    let bloque = false // un glissé n'est pas un toucher
    scene.addEventListener('pointerdown', (ev) => { bloque = false; tour ??= { id: ev.pointerId, x: ev.clientX, y: ev.clientY, yaw, bouge: false } })
    const surDeplacement = (ev: PointerEvent) => {
      if (!tour || ev.pointerId !== tour.id) return
      const dx = ev.clientX - tour.x, dy = ev.clientY - tour.y
      if (!tour.bouge && Math.hypot(dx, dy) < 9) return
      tour.bouge = bloque = true
      if (trame) { cancelAnimationFrame(trame); trame = 0 }
      yaw = tour.yaw - dx * 0.5
      tangage = Math.max(-72, Math.min(4, repos() - dy * 0.3))
      orienter()
    }
    const surFin = (ev: PointerEvent) => {
      if (!tour || ev.pointerId !== tour.id) return
      const { bouge, x, y } = tour, dx = ev.clientX - x, dy = ev.clientY - y
      tour = null
      if (!bouge) return
      if (Math.abs(dy) > 45 && Math.abs(dy) > Math.abs(dx) * 1.2) return dy > 0 ? viser(quart(), true) : viser(quart(), false)
      // Un petit coup de doigt suffit pour passer à la face suivante.
      const elan = Math.abs(dx) > 26 ? -Math.sign(dx) * 26 : 0
      viser(Math.round((yaw + DECALAGE + elan) / 90), c.haut)
    }
    addEventListener('pointermove', surDeplacement)
    addEventListener('pointerup', surFin); addEventListener('pointercancel', surFin)
    racine.addEventListener('click', (ev) => {
      const t = (ev.target as Element).closest<HTMLElement>('[data-z],[data-o],[data-t],[data-r]')
      if (!t || racine.classList.contains('fini')) return
      if (t.dataset.o) return toucherObjet(t.dataset.o)
      if (t.dataset.r !== undefined) return reculer()
      if (t.dataset.t === 'haut') return viser(quart(), !c.haut)
      if (t.dataset.t) return viser(quart() + (t.dataset.t === 'droite' ? 1 : -1), c.haut)
      if (!bloque && t.dataset.z) { const [g, id] = t.dataset.z.split(':'); toucherZone(g, id) }
    })

    const accomplir = () => {
      const n = C.prochaine(c, lieu)
      if (!n) return ''
      C.accomplir(c, n)
      reculer(); montrerFace(n.e.face)
      const o = n.ramasser ? OBJETS[(n.e as { donne: string }).donne].nom : ''
      sauver()
      resolue()
      return o ? T.coffre.trouve(o) : n.e.aides[2]
    }
    if (!c.yaw) c.yaw = cibleYaw = yaw = -DECALAGE
    tangage = repos()
    viser(quart(), c.haut)
    orienter(); dessiner()
    return {
      marche() {},
      detruire() {
        detruit = true
        clearTimeout(minuteur); cancelAnimationFrame(trame)
        removeEventListener('pointermove', surDeplacement); removeEventListener('pointerup', surFin); removeEventListener('pointercancel', surFin)
      },
      aide(k) {
        const n = C.prochaine(c, lieu)
        if (!n) return ''
        if (k === 3) return accomplir()
        // On tourne le coffret vers le bon côté, sauf si le joueur a déjà le nez dessus.
        if (gros?.id !== n.e.id) { reculer(); montrerFace(n.e.face) }
        return n.ramasser ? T.coffre.oubli(OBJETS[(n.e as { donne: string }).donne].nom) : n.e.aides[k - 1]
      },
      passer() { const t = accomplir(); if (!C.termine(c, lieu)) dire(t) },
    }
  },
}
