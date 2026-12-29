// Tout le dessin des coffrets, en SVG : matières, gravures, objets et mécanismes.
// Un mécanisme est une fonction pure de son état. La même image sert en gros plan et en miniature sur le coffret.
// data-i marque ce qui se touche. La classe « cache » marque l'encre invisible.
import { TEXTES as T } from '../contenu/textes'
import type { Face } from '../logique/coffre'
import { parcourues, penche, rayon, saut, transmission, type Meca, type P } from '../logique/mecanismes'
import type { Symbole } from '../contenu/portes'
import { TRACES } from '../symboles'

export interface Style { clair: string; moyen: string; sombre: string; encre: string; accent: string; plaque: string; metal: string }
const S = (clair: string, moyen: string, sombre: string, encre: string, accent: string, plaque: string, metal = 'laiton'): Style => ({ clair, moyen, sombre, encre, accent, plaque, metal: `url(#${metal})` })
export const STYLES: Record<string, Style> = {
  italica: S('#E9D3AC', '#CFAE7C', '#8A6540', '#3B2616', '#B4432B', '#F3E4C6', 'bronze'),
  cordoue: S('#F6E9CF', '#E3CDA0', '#A07D48', '#3F2A14', '#A8352A', '#FBF2DE', 'argent'),
  tolede: S('#2F5C93', '#1E3F6E', '#0F2444', '#1A2B45', '#E2B04A', '#E9D9B2'),
  grenade: S('#F4F1EA', '#DAD9D2', '#8E9A98', '#1F3A3A', '#1C7A63', '#FBFAF5'),
  salamanque: S('#EFC580', '#D79E54', '#8F5B27', '#40230E', '#8E2F1F', '#F9E6C1', 'fer'),
  mancha: S('#FBF8F0', '#E8E2D4', '#9B9382', '#2B2A33', '#1F4FA0', '#F6EFDD', 'fer'),
  cadix: S('#A4562F', '#7E3B1E', '#451C0C', '#2C1710', '#1F6FA8', '#F4E3C3'),
  madrid: S('#3E5A50', '#294339', '#14251F', '#1B2A25', '#D9A63C', '#F4EBD3'),
}
const degrade = (id: string, l: [number, string][], x2 = 0, y2 = 1) => `<linearGradient id="${id}" x1="0" y1="0" x2="${x2}" y2="${y2}">${l.map(([o, c]) => `<stop offset="${o}" stop-color="${c}"/>`).join('')}</linearGradient>`
// Posé une fois dans la page, partagé par tous les dessins.
export const COMMUNS = `<svg class="communs" width="0" height="0" aria-hidden="true"><defs>
  ${degrade('laiton', [[0, '#FBE7A6'], [0.35, '#D9A63C'], [0.6, '#A8751F'], [0.8, '#E3B652'], [1, '#8A5C17']], 1)}
  ${degrade('bronze', [[0, '#E9B27A'], [0.4, '#A8653A'], [0.65, '#74401F'], [0.85, '#B9774A'], [1, '#5E3217']], 1)}
  ${degrade('argent', [[0, '#FFFFFF'], [0.4, '#C3CCD6'], [0.65, '#8593A3'], [0.85, '#DCE3EA'], [1, '#6E7C8C']], 1)}
  ${degrade('fer', [[0, '#8C95A3'], [0.45, '#4C5563'], [0.7, '#2F3642'], [1, '#5D6776']], 1)}
  ${degrade('bois', [[0, '#C98B4E'], [0.5, '#9C6230'], [1, '#6D3F1B']])}
  ${degrade('marbre', [[0, '#FFFFFF'], [0.6, '#E2E6E4'], [1, '#B9C3C0']], 1)}
  ${degrade('eau', [[0, '#8ED6F2'], [1, '#1C7FB4']])}
  ${degrade('tambour', [[0, '#00000088'], [0.28, '#00000000'], [0.72, '#00000000'], [1, '#00000088']])}
  <radialGradient id="creux"><stop offset=".55" stop-color="#1a120c"/><stop offset="1" stop-color="#4a3522"/></radialGradient>
  <radialGradient id="lueur"><stop offset="0" stop-color="#FFF6C8"/><stop offset="1" stop-color="#FFD34E00"/></radialGradient>
  <radialGradient id="perle" cx=".35" cy=".3"><stop offset="0" stop-color="#FFF3B8"/><stop offset=".6" stop-color="#E5AE35"/><stop offset="1" stop-color="#8E5F12"/></radialGradient>
  <radialGradient id="grain" cx=".35" cy=".3"><stop offset="0" stop-color="#E4F0A0"/><stop offset=".6" stop-color="#93B23C"/><stop offset="1" stop-color="#55721B"/></radialGradient>
</defs></svg>`

const cercle = (x: number, y: number, r: number, f: string, plus = '') => `<circle cx="${x}" cy="${y}" r="${r}" fill="${f}" ${plus}/>`
const rect = (x: number, y: number, w: number, h: number, f: string, r = 0, plus = '') => `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${r}" fill="${f}" ${plus}/>`
const txt = (x: number, y: number, t: string | number, taille: number, f: string, plus = '') => `<text x="${x}" y="${y}" font-size="${taille}" fill="${f}" text-anchor="middle" dominant-baseline="central" ${plus}>${t}</text>`
const trait = (d: string, c: string, w: number, plus = '') => `<path d="${d}" fill="none" stroke="${c}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round" ${plus}/>`
const pol = (cx: number, cy: number, r: number, deg: number) => { const a = (deg * Math.PI) / 180; return [cx + r * Math.sin(a), cy - r * Math.cos(a)] as const }
const suiteDe = <X,>(n: number, f: (i: number) => X) => Array.from({ length: n }, (_, i) => f(i))
const cache = (h: string) => `<g class="cache">${h}</g>`
const ENCRE = '#8CFFF0'
const etoile = (cx: number, cy: number, r: number, n: number, k = 0.5, rot = 0) => `M${suiteDe(n * 2, (i) => pol(cx, cy, i % 2 ? r * k : r, rot + (i * 180) / n).map((x) => x.toFixed(1)).join(' ')).join('L')}Z`
const symbole = (s: Symbole, x: number, y: number, t: number, c?: string) => `<g transform="translate(${x - t / 2} ${y - t / 2}) scale(${t / 24})">${TRACES[s].map(([d, f]) => `<path d="${d}" fill="${c ?? f}"/>`).join('')}</g>`
const dans = (x: number, y: number, t: number, h: string, vb = 100) => `<svg x="${x - t / 2}" y="${y - t / 2}" width="${t}" height="${t}" viewBox="0 0 ${vb} ${vb}">${h}</svg>`
const plaque = (s: Style, f = s.plaque) => `${rect(2, 2, 296, 296, s.metal, 16)}${rect(10, 10, 280, 280, f, 10)}${rect(10, 10, 280, 280, 'none', 10, `stroke="${s.encre}" stroke-opacity=".45" stroke-width="2"`)}${[[17, 17], [283, 17], [17, 283], [283, 283]].map(([x, y]) => cercle(x, y, 3.4, s.sombre)).join('')}`
const boutonSvg = (i: number, x: number, y: number, w: number, h: number, t: string, s: Style, taille = 18) => `<g data-i="${i}">${rect(x, y, w, h, s.encre, 7)}${txt(x + w / 2, y + h / 2 + 1, t, taille, '#FBF3E2', 'font-weight="700"')}</g>`

// ---------- Emblèmes des huit pièces, dans une grille de 100 ----------
const piece = (h: string) => `${cercle(50, 50, 47, 'url(#laiton)')}${cercle(50, 50, 39, '#4A2F0B')}${cercle(50, 50, 37, '#6B4714')}<g fill="#FBE7A6" stroke="#FBE7A6">${h}</g>`
export const PIECES = [
  piece(`${rect(30, 24, 40, 7, '#FBE7A6', 2, 'stroke="none"')}${rect(30, 69, 40, 7, '#FBE7A6', 2, 'stroke="none"')}${[36, 46, 56].map((x) => rect(x, 33, 7, 34, '#FBE7A6', 1, 'stroke="none"')).join('')}`),
  piece('<path stroke="none" d="M62 24A28 28 0 1 0 62 76A22 22 0 1 1 62 24Z"/>'),
  piece(`<path stroke="none" d="${etoile(50, 50, 28, 8, 0.45)}"/>`),
  piece('<path stroke="none" d="M50 33C70 33 74 48 72 58C70 70 60 77 50 77C40 77 30 70 28 58C26 48 30 33 50 33ZM42 22L46 29L50 21L54 29L58 22L56 34H44Z"/><path fill="#6B4714" stroke="none" d="M50 42C60 46 60 62 50 69C40 62 40 46 50 42Z"/><g stroke="none">' + [[50, 50], [47, 57], [53, 57], [50, 63]].map(([x, y]) => cercle(x, y, 2.6, '#FBE7A6')).join('') + '</g>'),
  piece('<path stroke="none" d="M50 74L44 68C30 62 24 50 26 40C30 28 40 24 50 24C60 24 70 28 74 40C76 50 70 62 56 68Z"/><g stroke="#6B4714" stroke-width="2.4" fill="none"><path d="M50 68V28M47 67L35 32M53 67L65 32M45 66L28 42M55 66L72 42"/></g>'),
  piece('<path stroke="none" d="M42 76L45 46H55L58 76ZM43 44L50 36L57 44Z"/><g fill="none" stroke-width="4" stroke-linecap="round"><path d="M50 44L32 26M50 44L68 26M50 44L32 62M50 44L68 62"/></g>'),
  piece('<path stroke="none" d="M26 62H74L67 74H34ZM48 24H51V60H48ZM53 28C64 34 68 46 66 57H53ZM46 32C38 38 34 48 33 57H46Z"/>'),
  piece(`<path stroke="none" d="${etoile(50, 50, 31, 12, 0.62)}"/>${cercle(50, 50, 13, '#6B4714', 'stroke="none"')}${cercle(50, 50, 9, '#FBE7A6', 'stroke="none"')}`),
]

// ---------- Objets de la sacoche, dans une grille de 100 ----------
const cle = (m: string, tete: string) => `<g transform="rotate(-45 50 50)"><g fill="none" stroke="url(#${m})" stroke-width="9">${tete}</g>${rect(40, 46, 48, 8, `url(#${m})`, 2)}${rect(70, 52, 7, 13, `url(#${m})`, 1)}${rect(80, 52, 7, 17, `url(#${m})`, 1)}</g>`
const dent = (cx: number, cy: number, r: number, n: number) => `M${suiteDe(n * 4, (i) => pol(cx, cy, i % 4 < 2 ? r + 4 : r - 4, ((i - 0.5) * 360) / (n * 4)).map((x) => x.toFixed(1)).join(' ')).join('L')}Z`
const plante = (nom: string, x: number, y: number, t: number) => dans(x, y, t, {
  jasmin: `<path d="M50 90V50" stroke="#3E7A36" stroke-width="6"/>${[[50, 34], [30, 50], [70, 50], [38, 22], [64, 20]].map(([a, b]) => `<path d="${etoile(a, b, 14, 5, 0.42)}" fill="#fff" stroke="#9DB39A" stroke-width="1.5"/>${cercle(a, b, 3.5, '#F2C53D')}`).join('')}`,
  grenadier: `<path d="M50 92V60" stroke="#6D4522" stroke-width="7"/>${cercle(50, 42, 32, '#3F7F3A')}${[[38, 34], [62, 38], [48, 56]].map(([a, b]) => `${cercle(a, b, 9, '#C2362B')}<path d="M${a - 4} ${b - 8}L${a} ${b - 14}L${a + 4} ${b - 8}Z" fill="#C2362B"/>`).join('')}`,
  figuier: `<path d="M50 92V55M50 65L34 48M50 62L66 46" stroke="#7B6B58" stroke-width="6" fill="none"/>${[[34, 38], [66, 36], [50, 22]].map(([a, b]) => `<path d="M${a} ${b + 16}C${a - 20} ${b + 8} ${a - 18} ${b - 10} ${a - 7} ${b - 5}C${a - 6} ${b - 20} ${a + 6} ${b - 20} ${a + 7} ${b - 5}C${a + 18} ${b - 10} ${a + 20} ${b + 8} ${a} ${b + 16}Z" fill="#5E9440"/>`).join('')}${cercle(42, 58, 7, '#5B3568')}${cercle(60, 60, 7, '#5B3568')}`,
  myrte: `<path d="M50 92V24" stroke="#5A6B3A" stroke-width="5"/>${suiteDe(5, (i) => `<ellipse cx="36" cy="${30 + i * 12}" rx="13" ry="5" fill="#2F6B4C" transform="rotate(28 36 ${30 + i * 12})"/><ellipse cx="64" cy="${30 + i * 12}" rx="13" ry="5" fill="#2F6B4C" transform="rotate(-28 64 ${30 + i * 12})"/>`).join('')}${[[50, 22], [28, 44], [72, 56]].map(([a, b]) => cercle(a, b, 5, '#2C3C7A')).join('')}`,
}[nom]!)
const aiguille = (r: number, w: number, c: string) => `<path d="M${-w} 14L${-w * 0.7} ${-r * 0.7}L0 ${-r}L${w * 0.7} ${-r * 0.7}L${w} 14Z" fill="${c}"/>`
export const ICONES: Record<string, string> = {
  lentille: `<path d="M66 66L90 90" stroke="url(#bois)" stroke-width="13" stroke-linecap="round"/>${cercle(42, 42, 34, 'url(#laiton)')}${cercle(42, 42, 26, '#0E4A55')}${cercle(42, 42, 26, '#8CFFF0', 'fill-opacity=".45"')}<path d="M26 38A18 18 0 0 1 42 24" stroke="#fff" stroke-width="5" fill="none" stroke-linecap="round"/>`,
  tesselle: `${rect(16, 16, 68, 68, '#8A6540', 6, 'transform="rotate(8 50 50)"')}<g transform="rotate(8 50 50)">${suiteDe(9, (i) => rect(21 + (i % 3) * 20, 21 + Math.floor(i / 3) * 20, 17, 17, ['#1F5C8E', '#F3E4C6', '#3E8FC0'][i % 3], 2)).join('')}</g>`,
  gnomon: '<path d="M22 84L74 14L82 20L34 90Z" fill="url(#bronze)"/><ellipse cx="30" cy="86" rx="20" ry="7" fill="url(#bronze)"/>',
  cleBronze: cle('bronze', '<circle cx="26" cy="50" r="15"/>'),
  miroir: `<ellipse cx="50" cy="42" rx="32" ry="34" fill="url(#laiton)"/><ellipse cx="50" cy="42" rx="25" ry="27" fill="url(#argent)"/><path d="M36 46L56 24M46 54L64 34" stroke="#fff" stroke-width="5" stroke-linecap="round"/>${rect(44, 74, 12, 22, 'url(#laiton)', 4)}`,
  plants: ['jasmin', 'grenadier', 'figuier', 'myrte'].map((n, i) => plante(n, 28 + (i % 2) * 44, 28 + Math.floor(i / 2) * 44, 48)).join(''),
  cleArgent: cle('argent', '<path d="M34 58A15 15 0 1 1 34 42"/>'),
  cavalier: symbole('cheval', 50, 44, 74, '#5A2E14') + rect(20, 80, 60, 13, '#5A2E14', 5),
  coupe: `<path d="M22 24H78C78 54 66 64 56 67V80H70V90H30V80H44V67C34 64 22 54 22 24Z" fill="url(#bronze)"/><ellipse cx="50" cy="25" rx="28" ry="7" fill="#5E3217"/>${txt(50, 46, 3, 24, '#FBE7A6', 'font-weight="800"')}`,
  alidade: `<g transform="rotate(35 50 50)">${rect(44, 6, 12, 88, 'url(#laiton)', 5)}${cercle(50, 50, 13, 'url(#laiton)')}${cercle(50, 50, 5, '#4A2F0B')}<path d="M50 0L60 16H40Z" fill="url(#laiton)"/></g>`,
  poids: [[28, 66, 23, 27], [66, 70, 18, 9], [48, 32, 14, 3], [78, 38, 10, 1]].map(([x, y, r, n]) => `${cercle(x, y, r, 'url(#fer)')}${txt(x, y + 1, n, r * 0.95, '#fff', 'font-weight="800"')}`).join(''),
  bec: '<path d="M10 34H52C76 34 84 46 84 70H64C64 56 60 54 50 54H10Z" fill="url(#bronze)"/><path d="M4 26H18V62H4Z" fill="url(#bronze)"/><path d="M74 78C82 90 66 90 74 78Z" fill="#2A9BDD"/>',
  cleGrenade: cle('laiton', '<circle cx="26" cy="50" r="14" fill="#B4332B"/>'),
  enie: `${rect(20, 14, 60, 74, 'url(#fer)', 5)}<g transform="translate(100 0) scale(-1 1)">${txt(50, 54, 'Ñ', 54, '#E8ECF2', 'font-weight="800"')}</g>`,
  encre: '<path d="M30 34H70V46C82 52 84 62 84 74C84 86 76 90 50 90C24 90 16 86 16 74C16 62 18 52 30 46Z" fill="#27324A"/><path d="M34 22H66V34H34Z" fill="url(#bois)"/><path d="M26 66C28 58 32 55 38 52" stroke="#8FA0C0" stroke-width="5" fill="none" stroke-linecap="round"/>',
  papier: '<path d="M22 10H66L80 24V90H22Z" fill="#FFFBEF" stroke="#C9B88F" stroke-width="3"/><path d="M66 10V24H80Z" fill="#E4D6B0"/>',
  rouage: `<path d="${dent(38, 56, 28, 12)}" fill="url(#bois)"/>${cercle(38, 56, 8, '#3B1F0B')}<path d="${dent(76, 28, 15, 8)}" fill="url(#bois)"/>${cercle(76, 28, 4, '#3B1F0B')}`,
  girouette: `<path d="M50 38V94" stroke="url(#fer)" stroke-width="7"/><path d="M6 30H64V20L94 34L64 48V38H20L6 48Z" fill="#1F4FA0"/>${cercle(50, 34, 7, 'url(#laiton)')}`,
  oculaire: `${rect(12, 32, 34, 36, 'url(#laiton)', 5)}${rect(46, 24, 36, 52, 'url(#laiton)', 6)}<ellipse cx="82" cy="50" rx="9" ry="26" fill="#143A52"/><ellipse cx="82" cy="50" rx="6" ry="20" fill="#6FC3E8"/>`,
  sceau: `<path d="${etoile(50, 50, 42, 11, 0.86)}" fill="#A8241D"/>${cercle(50, 50, 27, '#8B1812')}${txt(50, 51, 'JOS', 22, '#F6C9B8', 'font-weight="800"')}`,
  remontoir: `<path d="M20 76H50V30H78" stroke="url(#laiton)" stroke-width="12" fill="none" stroke-linejoin="round"/>${rect(70, 14, 16, 32, 'url(#bois)', 7)}${rect(8, 66, 18, 20, 'url(#laiton)', 3)}`,
  aiguilles: `<g transform="translate(36 78) rotate(-14)">${aiguille(66, 6, '#26313F')}</g><g transform="translate(66 78) rotate(18)">${aiguille(44, 8, '#26313F')}</g>`,
  grappe: `<path d="M50 20C50 10 58 6 64 6" stroke="#6D4522" stroke-width="5" fill="none"/><path d="M50 18C34 4 24 12 26 24C36 28 46 26 50 18Z" fill="#5E9440"/>${[[32, 34], [50, 32], [68, 34], [40, 48], [58, 48], [30, 58], [50, 62], [70, 56], [40, 74], [60, 74], [50, 86], [50, 48]].map(([x, y]) => cercle(x, y, 10, 'url(#grain)')).join('')}`,
  cleSoleil: cle('laiton', `<path d="${etoile(26, 50, 22, 10, 0.7)}" fill="url(#laiton)" stroke="none"/><circle cx="26" cy="50" r="8" stroke="none" fill="#6B4714"/>`),
}
export const icone = (nom: string) => `<svg viewBox="0 0 100 100" aria-hidden="true">${ICONES[nom]}</svg>`

// ---------- Mécanismes ----------
const DIEUX = [
  '<path d="M60 18A33 33 0 1 0 60 82A26 26 0 1 1 60 18Z"/>',
  '<circle cx="42" cy="60" r="21" fill="none" stroke-width="9"/><path d="M58 44L82 18M64 16H84V37" fill="none" stroke-width="9"/>',
  '<path d="M50 24V88" fill="none" stroke-width="7"/><path d="M34 34C34 52 66 50 66 64C66 76 36 74 36 84M66 34C66 52 34 50 34 64C34 76 64 74 64 84" fill="none" stroke-width="5"/><path d="M50 26C40 12 24 14 16 22C28 32 42 32 50 26ZM50 26C60 12 76 14 84 22C72 32 58 32 50 26Z"/>',
  '<path d="M60 8L24 56H46L38 92L78 40H54Z"/>',
  '<ellipse cx="50" cy="38" rx="22" ry="25" fill="none" stroke-width="9"/><path d="M50 63V92M36 78H64" fill="none" stroke-width="9"/>',
  '<path d="M30 92L52 44" fill="none" stroke-width="9"/><path d="M52 46C82 46 88 26 66 8C72 26 62 34 40 34Z"/>',
  `<path d="${etoile(50, 50, 44, 8, 0.55)}"/>`,
]
const TRESOR: string[] = ['soleil', 'lune', 'etoile', 'poisson', 'tour', 'cheval', 'orange', 'vague']
const signe = (k: number, x: number, y: number, t: number, c: string) => {
  const n = TRESOR[k]
  if (n === 'lune') return dans(x, y, t, `<path d="M62 12A40 40 0 1 0 62 88A32 32 0 1 1 62 12Z" fill="${c}"/>`)
  if (n === 'poisson') return dans(x, y, t, `<path d="M6 50C24 22 56 22 72 46L94 26V74L72 54C56 78 24 78 6 50Z" fill="${c}"/>${cercle(26, 46, 5, '#F3E4C6')}`)
  return symbole(n as Symbole, x, y, t, c)
}
const lion = (x: number, y: number, r: number, f: string, e: string) => `${suiteDe(9, (i) => { const [a, b] = pol(x, y, r * 0.72, i * 40); return cercle(+a.toFixed(1), +b.toFixed(1), r * 0.34, f) }).join('')}${cercle(x, y, r * 0.66, f)}${cercle(x - r * 0.24, y - r * 0.12, r * 0.09, e)}${cercle(x + r * 0.24, y - r * 0.12, r * 0.09, e)}<path d="M${x - r * 0.16} ${y + r * 0.12}H${x + r * 0.16}L${x} ${y + r * 0.3}Z" fill="${e}"/>`
const crane = (x: number, y: number, r: number) => `<path d="M${x - r} ${y}A${r} ${r} 0 1 1 ${x + r} ${y}C${x + r} ${y + r * 0.5} ${x + r * 0.55} ${y + r * 0.5} ${x + r * 0.5} ${y + r}H${x - r * 0.5}C${x - r * 0.55} ${y + r * 0.5} ${x - r} ${y + r * 0.5} ${x - r} ${y}Z" fill="#F6D9A0" stroke="#8F5B27" stroke-width="1.6"/>${cercle(x - r * 0.38, y, r * 0.24, '#8F5B27')}${cercle(x + r * 0.38, y, r * 0.24, '#8F5B27')}`
const conque = (x: number, y: number, r: number, f: string, e: string) => dans(x, y, r * 2, `<path d="M50 92L42 82C16 74 4 52 8 34C14 14 32 6 50 6C68 6 86 14 92 34C96 52 84 74 58 82Z" fill="${f}"/><path d="M50 82V10M44 80L28 16M56 80L72 16M40 78L12 36M60 78L88 36" stroke="${e}" stroke-width="4" fill="none"/>`)
const moulin = (x: number, y: number, k: number) => `<g transform="translate(${x} ${y}) scale(${k})"><path d="M-13 38L-10 -6H10L13 38Z" fill="#fff" stroke="#2B2A33" stroke-width="2"/><path d="M-12 -6L0 -20L12 -6Z" fill="#3A3F52"/>${rect(-13.5, 28, 27, 10, '#1F4FA0')}${rect(-4, 20, 8, 18, '#5A3A20')}<g stroke="#5A3A20" stroke-width="2.5"><path d="M0 -8L-24 -30M0 -8L24 -30M0 -8L-24 14M0 -8L24 14"/></g></g>`
export const PAVILLONS: Record<string, string> = {
  A: rect(0, 0, 30, 60, '#fff') + rect(30, 0, 30, 60, '#1F5CB8'),
  E: rect(0, 0, 60, 30, '#D8342A') + rect(0, 30, 60, 30, '#fff'),
  O: rect(0, 0, 60, 60, '#F4C52F') + cercle(30, 30, 15, '#1B2238'),
  P: rect(0, 0, 60, 60, '#1F5CB8') + rect(17, 17, 26, 26, '#fff'),
  R: rect(0, 0, 60, 60, '#D8342A') + '<path d="M25 0H35V25H60V35H35V60H25V35H0V25H25Z" fill="#F4C52F"/>',
  V: rect(0, 0, 60, 60, '#fff') + '<path d="M0 0L60 60M60 0L0 60" stroke="#D8342A" stroke-width="11"/>',
}
const pavillon = (l: string, x: number, y: number, t: number) => `<svg x="${x}" y="${y}" width="${t}" height="${t}" viewBox="0 0 60 60">${PAVILLONS[l]}${rect(1, 1, 58, 58, 'none', 0, 'stroke="#1B2238" stroke-width="2"')}</svg>`
const DAUPHIN = `${rect(0, 0, 300, 300, '#1F5C8E')}${rect(26, 26, 248, 248, '#F3E4C6')}${rect(36, 36, 228, 228, '#9CCBE0')}
  ${suiteDe(13, (i) => [[6 + i * 23, 6], [6 + i * 23, 280], [6, 6 + i * 23], [280, 6 + i * 23]].map(([x, y]) => rect(x, y, 14, 14, i % 2 ? '#F3E4C6' : '#C2452D')).join('')).join('')}
  <path d="M52 196C80 100 170 60 226 104C246 108 256 120 260 130C244 136 230 134 220 130C210 170 170 190 130 186C110 190 96 206 92 236C80 222 66 212 48 214Z" fill="#23618F"/>
  <path d="M138 90C142 66 160 54 176 54C170 68 174 76 178 84Z" fill="#23618F"/><path d="M92 176C130 178 190 164 214 130C196 142 140 156 92 176Z" fill="#E9F3F6"/>${cercle(214, 112, 6, '#fff')}${cercle(215, 112, 3, '#1B2238')}
  <path d="M40 246C60 232 80 260 100 246S140 232 160 246S200 260 220 246S250 236 262 246" stroke="#23618F" stroke-width="9" fill="none"/>${cercle(70, 70, 15, '#E8A93A')}${cercle(238, 214, 9, '#C2452D')}${cercle(60, 130, 7, '#C2452D')}`
const NAVIRE = `${rect(0, 0, 300, 240, '#BFE3F2')}${rect(0, 150, 300, 90, '#2C7FA8')}${cercle(236, 40, 17, '#FFE9A0')}
  <path d="M62 150H232L214 184H86Z" fill="#6B3418"/><path d="M62 150H232L229 157H66Z" fill="#E9BE6C"/>${rect(140, 26, 6, 126, '#4A2410')}${rect(94, 62, 5, 90, '#4A2410')}
  <path d="M92 70C66 88 62 116 64 140H92Z" fill="#FFFBEF"/><path d="M138 40C108 62 102 110 104 142H138Z" fill="#FFFBEF"/><path d="M52 190Q70 182 88 190T124 190T160 190T196 190T232 190" stroke="#EAF6FA" stroke-width="4" fill="none"/>
  <path d="M146 28L212 40" stroke="#4A2410" stroke-width="2"/>${[...'PEPA'].map((l, i) => pavillon(l, 156, 30 + i * 28, 26)).join('')}`
const FACADE: [string, number, number][] = [
  ['conque', 46, 70], ['fleur', 46, 118], ['crane', 46, 166], ['conque', 46, 214], ['fleur', 126, 66], ['crane', 176, 66], ['conque', 151, 110], ['fleur', 122, 160], ['conque', 180, 160], ['crane', 151, 206],
  ['conque', 255, 62], ['fleur', 255, 108], ['crane', 232, 166], ['crane', 255, 166], ['crane', 278, 166], ['fleur', 255, 214],
]
const compas: [string, number][] = [['Irún', 25], ['Figueras', 62], ['Valence', 108], ['Cadix', 205], ['Badajoz', 252], ['La Corogne', 316]]
const grains = suiteDe(12, (i) => pol(150, 138, i % 2 ? 76 : 44, i * 30))

type Vue<K extends Meca['t']> = (p: P<K>, e: any, s: Style) => string
const VUES: { [K in Meca['t']]: Vue<K> } = {
  roues(p, e, s) {
    const n = p.roues.length, w = 264 / n
    return plaque(s) + p.roues.map((l, k) => {
      const x = 18 + k * w, cx = x + w / 2, i = e.v[k], long = Math.max(...l.map((t) => t.length))
      const taille = Math.min(54, (w - 14) / (long * 0.53)), tete = p.tetes?.[k]
      const val = (d: number) => l[(i + d + l.length) % l.length]
      return `${tete ? (tete[0] === '#' ? cercle(cx, 34, 13, tete, `stroke="${s.encre}" stroke-width="2"`) : txt(cx, 34, tete, 17, s.encre, 'font-weight="700"')) : ''}
        <g data-i="${2 * k}">${rect(x + 3, 54, w - 6, 86, '#0000')}<path d="M${cx - 15} 80L${cx} 62L${cx + 15} 80Z" fill="${s.accent}"/></g>
        <g data-i="${2 * k + 1}">${rect(x + 3, 170, w - 6, 112, '#0000')}<path d="M${cx - 15} 254L${cx} 272L${cx + 15} 254Z" fill="${s.accent}"/></g>
        <g pointer-events="none">${rect(x + 3, 92, w - 6, 150, s.metal, 8)}${rect(x + 8, 97, w - 16, 140, '#FFF9EA', 5)}
        ${txt(cx, 113, val(-1), taille * 0.6, s.encre, 'opacity=".45"')}${txt(cx, 168, val(0), taille, s.encre, 'font-weight="800"')}${txt(cx, 222, val(1), taille * 0.6, s.encre, 'opacity=".45"')}
        <path d="M${x + 8} 138H${x + w - 8}M${x + 8} 196H${x + w - 8}" stroke="${s.accent}" stroke-width="2.5"/>${rect(x + 8, 97, w - 16, 140, 'url(#tambour)', 5)}</g>`
    }).join('')
  },
  suite(p, e, s) {
    if (p.style === 'lions') {
      return `${plaque(s)}${cercle(150, 150, 70, s.accent)}${cercle(150, 150, 62, 'url(#marbre)')}${cercle(150, 150, 54, 'url(#eau)')}${suiteDe(3, (k) => cercle(150, 150, 14 + k * 14, 'none', 'stroke="#fff" stroke-opacity=".55" stroke-width="2"')).join('')}` + suiteDe(12, (i) => {
        const [x, y] = pol(150, 150, 111, i * 30), [a, b] = pol(150, 150, 60, i * 30), [c, d] = pol(150, 150, 92, i * 30), bu = p.sol.indexOf(i) < e.n
        return `${bu ? trait(`M${c} ${d}L${a} ${b}`, '#2A9BDD', 6) : ''}<g data-i="${i}">${cercle(x, y, 27, '#0000')}${lion(x, y, 24, bu ? '#7CC4E8' : '#D3D8D5', '#22403E')}${i === 0 ? `<path d="${etoile(x, y - 14, 11, 8, 0.5)}" fill="#E9A825" stroke="#7A4F08"/>` : ''}</g>`
      }).join('')
    }
    const noms = T.coffre.dieux, ordreAffiche = [4, 0, 5, 2, 6, 1, 3]
    return `${plaque(s)}${cercle(150, 150, 132, s.moyen)}${cercle(150, 150, 126, s.clair)}` + ordreAffiche.map((d, k) => {
      const [x, y] = k ? pol(150, 150, 90, (k - 1) * 60) : [150, 150], on = d < e.n
      return `<g data-i="${d}">${cercle(x, y, 39, s.metal)}${cercle(x, y, 33, on ? '#FFE08A' : s.plaque)}<svg x="${x - 21}" y="${y - 21}" width="42" height="42" viewBox="0 0 100 100"><g fill="${s.encre}" stroke="${s.encre}" stroke-width="0" stroke-linecap="round">${DIEUX[d]}</g></svg>${cache(txt(x, y + 24, noms[d], 15.5, '#04343A', `font-weight="800" stroke="${ENCRE}" stroke-width="4" paint-order="stroke"`))}</g>`
    }).join('')
  },
  tuiles(p, e, s) {
    const c = 276 / p.n
    return plaque(s, s.sombre) + e.r.map((r: number, i: number) => {
      const x = 12 + (i % p.n) * c, y = 12 + Math.floor(i / p.n) * c, v = 300 / p.n
      return `<g data-i="${i}" transform="translate(${x + c / 2} ${y + c / 2})"><g class="tourne" style="transform:rotate(${r * 90}deg)"><svg x="${-c / 2 + 1.5}" y="${-c / 2 + 1.5}" width="${c - 3}" height="${c - 3}" viewBox="${(i % p.n) * v} ${Math.floor(i / p.n) * v} ${v} ${v}">${DAUPHIN}</svg></g></g>`
    }).join('')
  },
  arc(_, e, s) {
    const n = e.on.length, a0 = -118, pas = 236 / n
    const pt = (r: number, a: number) => pol(150, 142, r, a).map((x) => x.toFixed(1)).join(' ')
    return `${plaque(s)}${rect(76, 190, 148, 100, s.sombre)}${cercle(150, 142, 78, s.sombre)}<path d="M150 88L166 128L206 142L166 156L150 196L134 156L94 142L134 128Z" fill="${s.moyen}" opacity=".5"/>${rect(44, 206, 40, 84, 'url(#marbre)', 2)}${rect(216, 206, 40, 84, 'url(#marbre)', 2)}` + e.on.map((o: number, i: number) => {
      const a = a0 + i * pas, b = a + pas
      return `<path data-i="${i}" d="M${pt(124, a)}A124 124 0 0 1 ${pt(124, b)}L${pt(74, b)}A74 74 0 0 0 ${pt(74, a)}Z" fill="${o ? '#B8402E' : '#FBF2DE'}" stroke="${s.encre}" stroke-width="2.5"/>`
    }).join('')
  },
  miroirs(p, e, s) {
    const c = 252 / p.n, X = (k: number) => 32 + (k + 0.5) * c, Y = (k: number) => 24 + (k + 0.5) * c
    const { chemin, touche } = rayon(p, e.m), br = Math.floor(p.cible / p.n), bc = p.cible % p.n
    const pts = chemin.map(([r, k]) => `${Math.max(22, Math.min(288, X(k))).toFixed(0)} ${Math.max(14, Math.min(286, Y(r))).toFixed(0)}`).join('L')
    return `${plaque(s)}${suiteDe(p.n * p.n, (i) => rect(33 + (i % p.n) * c, 25 + Math.floor(i / p.n) * c, c - 2, c - 2, (i + Math.floor(i / p.n)) % 2 ? s.clair : s.moyen, 3)).join('')}
      ${touche ? cercle(X(bc), Y(br), 60, 'url(#lueur)') : ''}${cercle(X(bc), Y(br), 19, s.metal)}${cercle(X(bc), Y(br), 14, touche ? '#FFF3B8' : 'url(#argent)')}
      ${trait(`M${pts}`, '#F0A81C', 8, 'opacity=".45"')}${trait(`M${pts}`, '#FFF1A8', 3.5)}<path d="${etoile(20, Y(p.ligne), 17, 10, 0.6)}" fill="#F0A81C" stroke="#7A4F08"/>` + p.miroirs.map((i, j) => {
      const x = X(i % p.n), y = Y(Math.floor(i / p.n))
      return `<g data-i="${i}">${rect(x - c / 2, y - c / 2, c, c, '#0000')}${cercle(x, y, 17, s.encre, 'opacity=".22"')}<g transform="translate(${x} ${y})"><g class="tourne" style="transform:rotate(${e.m[j] === '/' ? -45 : 45}deg)">${rect(-19, -4.5, 38, 9, s.encre, 3)}${rect(-17, -2.5, 34, 5, 'url(#argent)', 2)}</g></g></g>`
    }).join('')
  },
  ordre(p, e, s) {
    const sel = (i: number, h: string) => `<g data-i="${i}" class="${e.choisi === i ? 'pris' : ''}">${h}</g>`
    if (p.style === 'jardin') return `${plaque(s, '#B98B52')}<path d="M138 14H162V286H138ZM14 138H286V162H14Z" fill="url(#eau)"/>${cercle(150, 150, 25, 'url(#marbre)')}${cercle(150, 150, 17, 'url(#eau)')}
      ${T.coffre.points.map((t, k) => { const [x, y] = pol(150, 150, 38, k * 90); return `${cercle(x, y, 11, s.encre)}${txt(x, y + 1, t, 16, '#fff', 'font-weight="800"')}` }).join('')}` + e.o.map((o: number, i: number) => {
      const [x, y] = pol(150, 150, 96, i * 90)
      return sel(i, `${cercle(x, y, 43, '#6F8F43')}${cercle(x, y, 38, '#8FB05A')}${plante(p.val[o], x, y - 7, 62)}${txt(x, y + 32, p.val[o], 17, '#fff', `font-weight="700" stroke="${s.encre}" stroke-width="4" paint-order="stroke"`)}`)
    }).join('')
    if (p.style === 'plomb') return `${plaque(s, '#6D3F1B')}${rect(16, 98, 268, 104, '#3B1F0B', 5)}${rect(16, 206, 268, 12, 'url(#bois)', 3)}${rect(16, 82, 268, 12, 'url(#bois)', 3)}` + e.o.map((o: number, i: number) =>
      sel(i, `${rect(20 + i * 43.6, 104, 42, 92, 'url(#fer)', 4)}<g transform="translate(${41 + i * 43.6} 150) scale(-1 1)">${txt(0, 2, p.val[o], 46, '#F1F4F8', 'font-weight="800"')}</g>`)).join('')
    if (p.style === 'phrase') return plaque(s, '#7C4A24') + e.o.map((o: number, i: number) =>
      sel(i, `${rect(18, 18 + i * 53.5, 264, 49, s.plaque, 5)}${txt(150, 36 + i * 53.5, p.val[o], 24, s.encre, 'font-weight="700" lang="es"')}${cache(txt(150, 57 + i * 53.5, p.cache![o], 16, '#06545C', 'font-weight="700"'))}`)).join('')
    if (p.style === 'pieces') return plaque(s, s.sombre) + trait('M48 82H252C290 82 290 150 250 150H84C50 150 50 214 92 214H210', s.accent, 5, 'stroke-dasharray="1 11"') + e.o.map((o: number, i: number) => {
      const [x, y] = [[52, 76], [117, 76], [183, 76], [248, 76], [84, 206], [150, 206], [216, 206]][i]
      return sel(i, `${cercle(x, y, 34, '#0008')}${dans(x, y, 62, PIECES[+p.val[o]])}${txt(x, y + 45, i + 1, 18, s.accent, 'font-weight="800"')}${cache(txt(x, y + 24, p.cache![o], 15.5, '#04343A', `font-weight="800" stroke="${ENCRE}" stroke-width="5" paint-order="stroke"`))}`)
    }).join('')
    return `${plaque(s)}${cercle(150, 150, 42, s.metal)}${cercle(150, 150, 34, s.encre)}${txt(150, 143, 'KM', 18, '#fff', 'font-weight="700"')}${txt(150, 162, '0', 26, '#fff', 'font-weight="800"')}
      ${txt(150, 24, T.coffre.points[0], 18, s.accent, 'font-weight="800"')}${cache(trait('M150 92A58 58 0 1 1 92 150', '#06707A', 5) + '<path d="M84 154L92 138L101 153Z" fill="#06707A"/>')}` + e.o.map((o: number, i: number) => {
      const [nom, a] = compas[i], [x, y] = pol(150, 150, 98, a), [x1, y1] = pol(150, 150, 44, a), [x2, y2] = pol(150, 150, 76, a)
      return `${trait(`M${x1} ${y1}L${x2} ${y2}`, s.encre, 8)}${trait(`M${x1} ${y1}L${x2} ${y2}`, '#fff', 1.8, 'stroke-dasharray="5 6"')}${sel(i, `${cercle(x, y, 23, s.accent)}${cercle(x, y, 19, '#fff')}${txt(x, y + 1, p.val[o], 20, s.encre, 'font-weight="800"')}`)}${txt(Math.min(246, Math.max(54, x)), a < 45 || a > 300 ? y - 33 : y + 33, nom, 17, s.encre, `font-weight="700" stroke="${s.plaque}" stroke-width="4" paint-order="stroke"`)}`
    }).join('')
  },
  anneaux(p, e, s) {
    const R = [[132, 98], [97, 65], [64, 32]]
    return `${plaque(s, '#14305A')}${cercle(150, 156, 139, s.metal)}` + R.map(([a, b], k) => `<g data-i="${k}"><g class="tourne" style="transform:rotate(${(e.v[k] * 360) / p.n}deg);transform-origin:150px 156px">${cercle(150, 156, a, ['#F3DDA0', '#E4C272', '#CFA24A'][k], 'stroke="#4A2F0B" stroke-width="2.5"')}${suiteDe(p.n, (i) => {
      const [x, y] = pol(150, 156, (a + b) / 2, (i * 360) / p.n), [x1, y1] = pol(150, 156, a, ((i + 0.5) * 360) / p.n), [x2, y2] = pol(150, 156, b, ((i + 0.5) * 360) / p.n)
      return `${trait(`M${x1} ${y1}L${x2} ${y2}`, '#4A2F0B', 1.5)}<g transform="rotate(${(i * 360) / p.n} ${x} ${y})">${signe(i, x, y, [25, 23, 19][k], '#3A2408')}</g>`
    }).join('')}</g></g>`).join('') + `<g pointer-events="none">${cercle(150, 156, 30, s.metal)}${cercle(150, 156, 9, '#4A2F0B')}<path d="M136 14H164L158 34H142Z" fill="${s.accent}" stroke="#4A2F0B" stroke-width="2"/><path d="M133 26V124M167 26V124" stroke="#B3202A" stroke-width="4" stroke-linecap="round"/></g>`
  },
  clepsydre(p, e, s) {
    return `${plaque(s)}${rect(16, 226, 268, 12, 'url(#bois)', 3)}` + p.cap.map((c, i) => {
      const h = c * 21, w = [84, 70, 62][i], x = [20, 118, 208][i], y = 224 - h, q = e.v[i] * 21
      return `<g data-i="${i}" class="${e.de === i ? 'pris' : ''}">${rect(x - 4, 20, w + 8, 212, '#0000')}<path d="M${x} ${y - 6}V212Q${x} 224 ${x + 12} 224H${x + w - 12}Q${x + w} 224 ${x + w} 212V${y - 6}" fill="#FFFFFF77" stroke="${s.encre}" stroke-width="4"/>${q ? `<path class="glisse" d="M${x + 3} ${224 - q}V211Q${x + 3} 221 ${x + 13} 221H${x + w - 13}Q${x + w - 3} 221 ${x + w - 3} 211V${224 - q}Z" fill="url(#eau)"/>` : ''}
        ${suiteDe(c - 1, (k) => trait(`M${x + 4} ${224 - (k + 1) * 21}H${x + 14}`, s.encre, 2)).join('')}${txt(x + w / 2 + 6, 204, e.v[i], 30, s.encre, 'font-weight="800" stroke="#fff" stroke-width="5" paint-order="stroke"')}</g>${txt(x + w / 2, 256, `${T.coffre.sur} ${c}`, 19, s.encre, 'font-weight="700"')}`
    }).join('') + boutonSvg(9, 190, 18, 94, 38, T.coffre.vider, s, 17)
  },
  cavalier(p, e, s) {
    const c = 276 / p.n
    return plaque(s, s.sombre) + suiteDe(p.n * p.n, (i) => {
      const x = 12 + (i % p.n) * c, y = 12 + Math.floor(i / p.n) * c, trou = p.trous.includes(i)
      const grain = p.grains.includes(i) && !e.pris.includes(i), peut = !trou && saut(p.n, e.c, i)
      return `<g data-i="${i}">${rect(x + 1, y + 1, c - 2, c - 2, trou ? '#0A1424' : (i % 2 ? '#C99A5B' : '#F3E4C6'), 3)}${trou ? rect(x + 8, y + 8, c - 16, c - 16, '#1C2C48', 3) : ''}${grain ? cercle(x + c / 2, y + c / 2, 13, 'url(#perle)', 'stroke="#6B4714" stroke-width="2"') : ''}${peut && !grain ? cercle(x + c / 2, y + c / 2, 6, '#1F5CB8') : ''}${peut && grain ? cercle(x + c / 2, y + c / 2, 19, 'none', 'stroke="#1F5CB8" stroke-width="4"') : ''}</g>`
    }).join('') + `<g class="tourne" pointer-events="none" style="transform:translate(${12 + (e.c % p.n) * c}px,${12 + Math.floor(e.c / p.n) * c}px)">${symbole('cheval', c / 2, c / 2, 45, '#4A1E0C')}</g>`
  },
  cases(p, e, s) {
    const on = (i: number) => e.on.includes(i)
    if (p.style === 'symetrie') {
      const c = 276 / p.n
      return plaque(s, s.encre) + suiteDe(p.n * p.n, (i) => {
        const x = 12 + (i % p.n) * c, y = 12 + Math.floor(i / p.n) * c, f = p.fixe.includes(i)
        return `<g data-i="${i}">${rect(x + 1, y + 1, c - 2, c - 2, on(i) ? (f ? '#0E4A3C' : s.accent) : '#F4F1EA', 3)}${on(i) ? `<path d="${etoile(x + c / 2, y + c / 2, c * 0.38, 8, 0.72)}" fill="${f ? '#E9BE6C' : '#BFE5D8'}"/>` : ''}</g>`
      }).join('') + trait('M150 12V288M12 150H288', '#D9A63C', 3, 'stroke-dasharray="7 7" pointer-events="none"')
    }
    if (p.style === 'conques') {
      const c = 276 / 5, vois = (i: number) => p.sol.filter((v) => v !== i && Math.abs((v % 5) - (i % 5)) < 2 && Math.abs(Math.floor(v / 5) - Math.floor(i / 5)) < 2)
      return plaque(s, s.moyen) + suiteDe(25, (i) => {
        const x = 12 + (i % 5) * c, y = 12 + Math.floor(i / 5) * c, f = p.fixe.includes(i)
        if (!f) return `<g data-i="${i}">${rect(x + 1, y + 1, c - 2, c - 2, s.clair, 4)}${conque(x + c / 2, y + c / 2, 22, on(i) ? '#FFE08A' : '#FFF4DC', '#B9803D')}${on(i) ? cercle(x + c / 2, y + c / 2 + 2, 12, 'url(#perle)', 'stroke="#6B4714" stroke-width="2"') : ''}</g>`
        const v = vois(i).length, m = e.on.filter((k: number) => Math.abs((k % 5) - (i % 5)) < 2 && Math.abs(Math.floor(k / 5) - Math.floor(i / 5)) < 2).length
        return `${rect(x + 1, y + 1, c - 2, c - 2, s.encre, 4)}${txt(x + c / 2, y + c / 2 + 2, v, 32, m > v ? '#FF9A85' : m === v ? '#9BE3A8' : '#FBF3E2', 'font-weight="800"')}`
      }).join('')
    }
    if (p.style === 'moulins') return `${plaque(s, '#F0C987')}${suiteDe(3, (k) => rect(12, 86 + k * 90, 276, 12, '#B98B52', 2)).join('')}` + suiteDe(9, (i) => {
      const x = 58 + (i % 3) * 92, y = 52 + Math.floor(i / 3) * 90, g = p.sol.includes(i)
      return `<g data-i="${i}">${rect(x - 44, y - 40, 88, 84, on(i) ? '#FFE9A8' : '#0000', 8, on(i) ? `stroke="${s.accent}" stroke-width="4"` : '')}${moulin(x, y, 1)}${g ? cache(`<path d="M${x - 11} ${y + 12}C${x - 36} ${y + 8} ${x - 36} ${y - 18} ${x - 32} ${y - 30}M${x + 11} ${y + 12}C${x + 36} ${y + 8} ${x + 36} ${y - 18} ${x + 32} ${y - 30}" stroke="#06707A" stroke-width="8" fill="none" stroke-linecap="round"/>${cercle(x - 5, y + 4, 3.4, '#06707A')}${cercle(x + 5, y + 4, 3.4, '#06707A')}<path d="M${x} ${y + 11}C${x - 5} ${y + 7} ${x - 10} ${y + 11} ${x - 12} ${y + 17}C${x - 6} ${y + 18} ${x - 2} ${y + 16} ${x} ${y + 13}C${x + 2} ${y + 16} ${x + 6} ${y + 18} ${x + 12} ${y + 17}C${x + 10} ${y + 11} ${x + 5} ${y + 7} ${x} ${y + 11}Z" fill="#06707A"/>`) : ''}</g>`
    }).join('')
    // La façade de l'université : la grenouille est sur un crâne, pas ailleurs.
    return `${plaque(s, '#E3B067')}${[12, 218].map((x) => `${rect(x, 24, 70, 262, '#EFC580')}${rect(x, 24, 70, 262, 'none', 0, 'stroke="#8F5B27" stroke-width="2.5"')}${rect(x - 1, 24, 72, 14, '#C98B45')}`).join('')}${rect(88, 24, 124, 210, '#EBBD75')}${rect(88, 24, 124, 210, 'none', 0, 'stroke="#8F5B27" stroke-width="2.5"')}<path d="M100 286V256A22 22 0 0 1 144 256V286ZM156 286V256A22 22 0 0 1 200 256V286Z" fill="#5A3216"/>
      ${trait('M94 134C110 124 118 144 134 134S158 124 168 134S196 144 206 134M94 184C110 174 118 194 134 184S158 174 168 184S196 194 206 184', '#A8703A', 4)}` + FACADE.map(([t, x, y], i) => `<g data-i="${i}">${rect(x - (t === 'crane' && x > 220 ? 11.5 : 20), y - 21, t === 'crane' && x > 220 ? 23 : 40, 44, '#0000')}${t === 'crane' ? crane(x, y, x > 220 ? 9.5 : 13) : t === 'conque' ? conque(x, y, 17, '#F9DFAE', '#A8703A') : `<path d="${etoile(x, y, 17, 6, 0.6)}" fill="#F9DFAE" stroke="#A8703A" stroke-width="2"/>${cercle(x, y, 5, '#A8703A')}`}${on(i) ? cercle(x, y, 22, 'none', `stroke="${s.accent}" stroke-width="3"`) : ''}</g>`).join('') +
      '<g pointer-events="none" fill="#B07A38" stroke="#6D3F1B" stroke-width="1"><path d="M225.500 158C225 152 228 149.500 232 149.500S239 152 238.500 158Z"/><circle cx="229.500" cy="150" r="2"/><circle cx="234.500" cy="150" r="2"/></g>'
  },
  balance(p, e, s) {
    const d = penche(p, e.c), a = Math.max(-9, Math.min(9, d * 0.8)), pan = (x: number) => { return Math.sin((a * Math.PI) / 180) * (x < 150 ? -100 : 100) }
    const g = pan(50), r = pan(250)
    const plateau = (x: number, dy: number) => `<path d="M${x} ${66 + dy}L${x - 46} ${150 + dy}M${x} ${66 + dy}L${x + 46} ${150 + dy}" stroke="${s.encre}" stroke-width="2.5"/><path d="M${x - 54} ${150 + dy}H${x + 54}C${x + 46} ${172 + dy} ${x - 46} ${172 + dy} ${x - 54} ${150 + dy}Z" fill="${s.metal}" stroke="${s.encre}" stroke-width="2"/>`
    const rang = [0, 0, 0]
    return `${plaque(s)}${rect(145, 50, 10, 172, s.metal)}<path d="M110 222H190L200 234H100Z" fill="${s.metal}"/>${trait(`M50 ${66 + g}L150 66L250 ${66 + r}`, s.encre, 8)}${cercle(150, 60, 11, s.metal)}${plateau(60, g)}${plateau(240, r)}
      <g transform="translate(34 ${122 + g})"><path d="M-16 28C-20 4 -8 -4 0 -4S20 4 16 28Z" fill="#B8402E"/><path d="M-8 -4H8L12 -14H-12Z" fill="#8E2B1E"/>${txt(0, 14, p.charge, 18, '#fff', 'font-weight="800"')}</g>` + p.poids.map((v, i) => {
      const k = e.c[i], t = [15, 17, 20, 23][i], q = rang[k + 1]++
      const [x, y] = k === 0 ? [45 + i * 70, 262] : k === 1 ? [208 + q * 22, 136 + r - (q % 2) * 26] : [66 + q * 20, 136 + g - (q % 2) * 26]
      return `<g data-i="${i}">${cercle(x, y, 22, '#0000')}${cercle(x, y, k ? 14 + i : t, 'url(#fer)', 'stroke="#fff" stroke-width="1.5"')}${txt(x, y + 1, v, k ? 17 : 21, '#fff', 'font-weight="800"')}</g>`
    }).join('')
  },
  glissiere(p, e, s) {
    const c = 46
    return `${plaque(s, '#33504D')}${rect(12, 12, 276, 276, '#24403D')}${suiteDe(5, (k) => trait(`M${12 + (k + 1) * c} 14V286M14 ${12 + (k + 1) * c}H286`, '#3E625E', 1)).join('')}${rect(286, 12 + 2 * c, 14, c, '#24403D')}<path d="M289 ${12 + 2.5 * c - 9}L299 ${12 + 2.5 * c}L289 ${12 + 2.5 * c + 9}Z" fill="#F2C53D"/>` + p.blocs.map((b, i) => {
      const w = b.v ? c : b.l * c, h = b.v ? b.l * c : c, x = 12 + (b.v ? b.c : e.v[i]) * c, y = 12 + (b.v ? e.v[i] : b.r) * c
      return `<g data-i="${i}" class="tourne" style="transform:translate(${x}px,${y}px)">${rect(2, 2, w - 4, h - 4, i ? 'url(#marbre)' : 'url(#laiton)', 6, 'stroke="#1F3A3A" stroke-width="2"')}${i ? trait(b.v ? `M${w * 0.3} 10C${w * 0.7} ${h * 0.3} ${w * 0.3} ${h * 0.6} ${w * 0.6} ${h - 10}` : `M10 ${h * 0.3}C${w * 0.3} ${h * 0.7} ${w * 0.6} ${h * 0.3} ${w - 10} ${h * 0.6}`, '#A9B8B4', 2) : `${cercle(24, 23, 9, 'none', 'stroke="#4A2F0B" stroke-width="5"')}<path d="M33 23H78M66 23V32M74 23V32" stroke="#4A2F0B" stroke-width="5"/>`}</g>`
    }).join('')
  },
  engrenages(p, e, s) {
    const t = transmission(p, e.pose), sens = new Map([[0, 1]])
    for (const a of t.mus) for (const b of t.mus) if (!sens.has(b)) {
      const r = (x: number) => (x < 2 ? p.bout[x] : p.rayons[e.pose[x]])
      if (Math.abs(Math.hypot(p.axes[a][0] - p.axes[b][0], p.axes[a][1] - p.axes[b][1]) - r(a) - r(b)) <= 3) sens.set(b, -sens.get(a)!)
    }
    const roue = (x: number, y: number, r: number, f: string, tourne = 0) => `<g transform="translate(${x} ${y})"><g class="${tourne ? (tourne > 0 ? 'rotor' : 'rotor inverse') : ''}" style="--duree:${(r / 9).toFixed(1)}s"><path d="${dent(0, 0, r, Math.round(r / 2.6))}" fill="${f}" stroke="${s.encre}" stroke-width="1.5"/>${r > 22 ? suiteDe(4, (k) => { const [a, b] = pol(0, 0, r * 0.55, 45 + k * 90); return cercle(+a.toFixed(1), +b.toFixed(1), r * 0.18, s.sombre) }).join('') : ''}${cercle(0, 0, 5, s.encre)}</g></g>`
    const maxY = Math.max(...p.axes.map((a) => a[1])), bas = maxY > 200 ? 262 : 256
    return `${plaque(s)}${rect(14, 232, 272, 56, 'url(#bois)', 6)}` + p.axes.map(([x, y], a) => {
      if (a < 2) return roue(x, y, p.bout[a], a ? s.accent : s.metal, sens.get(a) ?? 0)
      const k = e.pose[a]
      return `<g data-i="${a}">${cercle(x, y, 23, '#0000')}${k < 0 ? `${e.choisi >= 0 ? cercle(x, y, 16, 'none', `stroke="${s.accent}" stroke-width="3" stroke-dasharray="5 5"`) : ''}${cercle(x, y, 7, s.encre)}${cercle(x, y, 3, '#fff')}` : roue(x, y, p.rayons[k], t.coince ? '#C2574A' : 'url(#bois)', sens.get(a) ?? 0)}</g>`
    }).join('') + p.rayons.map((r, k) => {
      const x = 14 + (272 / p.rayons.length) * (k + 0.5)
      return `<g data-i="${10 + k}">${rect(x - 26, 234, 52, 52, e.choisi === k ? '#FFE08A' : '#0000', 6)}${e.pose.includes(k) ? cercle(x, bas, 4, '#3B1F0B') : roue(x, 260, r * 0.52, '#E3B77D')}</g>`
    }).join('')
  },
  trace(p, e, s) {
    const faits = parcourues(e.chemin), L = ([a, b]: [number, number] | number[]) => `M${p.pts[a].join(' ')}L${p.pts[b].join(' ')}`
    return `${plaque(s, '#24406F')}${p.aretes.map((a) => trait(L(a), '#6F8BB8', 6, 'stroke-dasharray="2 11"')).join('')}${p.aretes.filter(([a, b]) => faits.includes(a < b ? `${a}-${b}` : `${b}-${a}`)).map((a) => trait(L(a), '#FFE08A', 8)).join('')}` + p.pts.map(([x, y], i) => `<g data-i="${i}">${cercle(x, y, 24, '#0000')}${cercle(x, y, 12, e.chemin.at(-1) === i ? '#F57F17' : '#FBF3E2', 'stroke="#0F1E3D" stroke-width="3"')}</g>`).join('') + (e.chemin.length ? boutonSvg(99, 216, 238, 70, 46, T.coffre.effacer, s, 18) : '')
  },
  nettete(p, e, s) {
    const dx = (e.v[0] - p.sol[0]) * 150, dy = (e.v[1] - p.sol[1]) * 150, juste = Math.abs(dx) < 5.3 && Math.abs(dy) < 5.3
    const image = `<svg x="-94" y="-94" width="188" height="188" viewBox="30 0 240 240">${NAVIRE}</svg>`
    return `${plaque(s)}${cercle(150, 108, 99, s.metal)}<svg x="60" y="18" width="180" height="180" viewBox="-90 -90 180 180"><g clip-path="url(#oeil)"><defs><clipPath id="oeil"><circle r="90"/></clipPath></defs>${rect(-90, -90, 180, 180, '#BFE3F2')}<g opacity="1">${juste ? '' : `<g transform="translate(${dx} ${dy})">${image}</g>`}</g><g opacity="${juste ? 1 : 0.55}">${image}</g></g></svg>` + [0, 1].map((k) => {
      const y = 228 + k * 38, x = 40 + e.v[k] * 220
      return `<g data-i="${k}">${rect(12, y - 19, 276, 38, '#0000')}${rect(36, y - 4, 228, 8, s.encre, 4)}${suiteDe(12, (j) => trait(`M${40 + j * 20} ${y + 7}V${y + 12}`, s.encre, 1.5)).join('')}${cercle(x, y, 17, s.metal, `stroke="${s.encre}" stroke-width="2"`)}${cercle(x, y, 6, s.encre)}</g>`
    }).join('')
  },
  tours(p, e, s) {
    const c = 52, o = 46, [h, d, b, g] = p.bords
    const vu = (x: number, y: number, v: number) => (v ? `${cercle(x, y, 16, s.accent)}${txt(x, y + 1, v, 23, '#fff', 'font-weight="800"')}` : '')
    return `${plaque(s)}${suiteDe(4, (i) => `${vu(o + (i + 0.5) * c, 27, h[i])}${vu(273, o + (i + 0.5) * c, d[i])}${vu(o + (i + 0.5) * c, 273, b[i])}${vu(27, o + (i + 0.5) * c, g[i])}`).join('')}` + e.v.map((v: number, i: number) => {
      const x = o + (i % 4) * c, y = o + Math.floor(i / 4) * c, ht = v * 9, r = Math.floor(i / 4)
      const double = v && e.v.some((w: number, j: number) => j !== i && w === v && (Math.floor(j / 4) === r || j % 4 === i % 4))
      return `<g data-i="${i}">${rect(x + 1, y + 1, c - 2, c - 2, double ? '#F3C9C2' : (i + r) % 2 ? '#DDEAF1' : '#EDF4F7', 4)}${v ? `${rect(x + 7, y + 46 - ht, 19, ht, '#fff', 1, 'stroke="#2C1710" stroke-width="2"')}<path d="M${x + 5} ${y + 46 - ht}L${x + 16.5} ${y + 38 - ht}L${x + 28} ${y + 46 - ht}Z" fill="${s.accent}"/>${txt(x + 39, y + 28, v, 27, s.encre, 'font-weight="800"')}` : ''}</g>`
    }).join('')
  },
  heure(p, e, s) {
    if (p.style === 'vents') return `${plaque(s)}${cercle(150, 150, 130, s.accent)}${cercle(150, 150, 122, '#fff')}<path d="${etoile(150, 150, 84, 4, 0.3, 45)}" fill="#9DB6D8"/><path d="${etoile(150, 150, 92, 4, 0.28)}" fill="${s.accent}"/>${T.coffre.vents.map((t, k) => { const [x, y] = pol(150, 150, 106, k * 45); return txt(x, y, t, k % 2 ? 19 : 27, k % 2 ? '#55606F' : '#B3202A', 'font-weight="800"') }).join('')}<g data-i="0">${cercle(150, 150, 130, '#0000')}<g class="tourne" style="transform:rotate(${e.h * 45}deg);transform-origin:150px 150px"><path d="M143 210V104H132L150 72L168 104H157V210L150 200Z" fill="#26313F" stroke="#fff" stroke-width="2"/></g></g>${cercle(150, 150, 10, s.metal)}`
    const horloge = p.style === 'horloge', gh = (e.h + e.m / 60) * 30
    return `${plaque(s, horloge ? s.sombre : s.plaque)}${cercle(150, 150, 134, s.metal)}${cercle(150, 150, 124, horloge ? '#FFFDF4' : s.clair)}${suiteDe(12, (k) => { const [x, y] = pol(150, 150, 104, k * 30), [a, b] = pol(150, 150, 122, k * 30), [c, d] = pol(150, 150, 115, k * 30); return `${trait(`M${a} ${b}L${c} ${d}`, s.encre, 3)}${txt(x, y, T.coffre.romains[k], 23, s.encre, 'font-weight="700"')}` }).join('')}` + (horloge
      ? `<g data-i="1">${cercle(150, 150, 134, '#0000')}</g><g data-i="0">${cercle(150, 150, 66, '#0000')}</g><g pointer-events="none"><g transform="translate(150 150)"><g style="transform:rotate(${gh}deg)">${aiguille(62, 8, '#1B2A25')}</g><g style="transform:rotate(${e.m * 6}deg)">${aiguille(98, 5.5, '#1B2A25')}</g></g>${cercle(150, 150, 9, s.metal)}</g>`
      : `<path d="${etoile(150, 150, 50, 12, 0.7)}" fill="${s.moyen}"/><g data-i="0">${cercle(150, 150, 134, '#0000')}<g class="tourne" style="transform:rotate(${gh}deg);transform-origin:150px 150px"><path d="M143 150L147 62L150 54L153 62L157 150Z" fill="#3B2616" opacity=".72"/></g></g><g pointer-events="none">${cercle(150, 150, 15, s.metal)}<path d="M150 150L168 118" stroke="${s.metal}" stroke-width="7" stroke-linecap="round"/><path d="M150 150L168 118" stroke="#5E3217" stroke-width="5" stroke-linecap="round"/></g>`)
  },
  nim(p, e, s) {
    const N = T.coffre.nim, msg = e.fin === 'perdu' ? N.perdu : e.fin === 'gagne' ? N.gagne : e.cloche ? N.cloche(e.cloche) : N.debut
    return `${plaque(s, '#2A4A3F')}${cercle(150, 138, 96, 'url(#marbre)')}${cercle(150, 138, 60, 'none', 'stroke="#B9C3C0" stroke-width="2"')}${grains.map(([x, y], i) => (i < e.r ? `${cercle(x, y, 17, 'url(#grain)', 'stroke="#3E5510" stroke-width="1.5"')}` : cercle(x, y, 4, '#C9CFC8'))).join('')}${txt(150, 139, e.r, 34, s.encre, 'font-weight="800"')}
      ${txt(150, 26, msg, 18, '#fff', `font-weight="700" stroke="${s.encre}" stroke-width="6" paint-order="stroke"`)}` + (e.fin === 'perdu' ? boutonSvg(5, 60, 238, 180, 46, N.encore, s, 20) : e.fin ? '' :
      (e.r === p.n ? boutonSvg(4, 158, 238, 128, 46, N.toi, s, 17) : '') + [1, 2, 3].filter((k) => k <= e.r).map((k, j) => boutonSvg(k, e.r === p.n ? 14 + j * 47 : 30 + j * 82, 238, e.r === p.n ? 43 : 76, 46, String(k), { ...s, encre: '#8A5C17' }, 26)).join(''))
  },
}
export const dessinMeca = (m: Meca, etat: unknown, s: Style) => (VUES[m.t] as Vue<any>)(m, etat, s)
export const cadre = (h: string) => `<svg viewBox="0 0 300 300" aria-hidden="true">${h}</svg>`

// Une serrure, ou l'emplacement d'un objet qui manque.
export const dessinSerrure = (besoin: string, s: Style, ouverte: boolean) => `${plaque(s, s.moyen)}${cercle(150, 150, 104, s.metal)}${cercle(150, 150, 88, 'url(#creux)')}${ouverte ? `<g transform="rotate(45 150 150)">${dans(150, 150, 150, ICONES[besoin])}</g>` : /^cle/.test(besoin) ? `${cercle(150, 130, 24, '#000')}<path d="M139 140H161L170 204H130Z" fill="#000"/>` : `<g opacity=".28">${dans(150, 150, 120, ICONES[besoin])}</g>`}`
export const manque = (besoin: string) => `${cercle(150, 150, 62, '#0B1626', 'opacity=".72"')}${cercle(150, 150, 56, 'none', 'stroke="#FFE08A" stroke-width="5" stroke-dasharray="12 10"')}<g opacity=".5">${dans(150, 150, 78, ICONES[besoin])}</g>`
export const tiroir = (objet: string | null, s: Style) => `${rect(2, 2, 296, 296, s.metal, 16)}${rect(16, 16, 268, 268, '#1A110A', 10)}${rect(16, 16, 268, 26, '#000', 10, 'opacity=".55"')}${objet ? `${cercle(150, 156, 128, 'url(#lueur)', 'opacity=".55"')}${dans(150, 154, 190, ICONES[objet])}` : ''}`

// ---------- Gravures, indices ----------
const amphore = (x: number, y: number, c: string) => `<g transform="translate(${x} ${y})"><path d="M-7 -24H7V-17C17 -12 15 8 0 26C-15 8 -17 -12 -7 -17Z" fill="${c}" stroke="#3B2616" stroke-width="2"/><path d="M-7 -20C-19 -20 -17 -5 -12 -4M7 -20C19 -20 17 -5 12 -4" fill="none" stroke="#3B2616" stroke-width="3"/><path d="M-12 -2H12" stroke="#F3E4C6" stroke-width="3"/></g>`
const fleur = (x: number, y: number, n: number, r = 23) => `${n === 1 ? `<ellipse cx="${x}" cy="${y - 12}" rx="7" ry="13" fill="#A8352A"/>` : suiteDe(n, (i) => `<ellipse cx="${x}" cy="${y - r * 0.6}" rx="${n > 6 ? 5 : 6.5}" ry="${r * 0.45}" fill="#A8352A" transform="rotate(${(i * 360) / n} ${x} ${y})"/>`).join('')}${cercle(x, y, 6, '#E2B04A')}`
const astre = (x: number, y: number, r = 5, c = '#fff') => `<path d="${etoile(x, y, r * 2, 4, 0.32)}" fill="${c}"/>`
const ligneEtoiles = (pts: number[][], liens: number[][]) => `${liens.map(([a, b]) => trait(`M${pts[a][0]} ${pts[a][1]}L${pts[b][0]} ${pts[b][1]}`, '#7FA2D4', 2.5)).join('')}${pts.map(([x, y, r = 4, c]) => astre(x, y, r, (c as unknown as string) ?? '#fff')).join('')}`
const nomEtoile = (x: number, y: number, t: string) => cache(txt(x, y, t, 27, ENCRE, 'font-weight="800"'))
const parchemin = (h: string, f = '#F3E0B4') => `${rect(6, 6, 288, 288, '#8A6540', 10)}${rect(14, 14, 272, 272, f, 6)}${h}`
const lignes = (l: string[], y: number, taille: number, c: string, pas = taille * 1.35) => l.map((t, i) => txt(150, y + i * pas, t, taille, c, 'font-weight="700"')).join('')
const G = T.coffre.gravures
export const GRAVURES: Record<string, (s: Style) => string> = {
  'italica.fresque': () => parchemin(`${[[50, 62, 0], [98, 62, 1], [146, 62, 0], [194, 62, 2], [246, 62, 0], [50, 132, 1], [98, 132, 0], [146, 132, 1], [194, 132, 0], [246, 132, 2], [50, 202, 0], [98, 202, 2], [146, 202, 0], [194, 202, 1], [246, 202, 0], [74, 262, 1], [122, 262, 2], [170, 262, 0], [222, 262, 1]].map(([x, y, c]) => amphore(x, y, ['#2E6DB4', '#3E8E4E', '#C2452D'][c])).join('')}`, '#EBCB94'),
  'italica.tablette': (s) => parchemin(`${lignes(G.tablette, 70, 25, s.encre)}<path d="M100 40H200" stroke="${s.encre}" stroke-width="3"/>`, '#D8BE93'),
  'italica.sexta': (s) => parchemin(`${rect(30, 30, 240, 240, 'none', 6, `stroke="${s.sombre}" stroke-width="4"`)}${cache(`${rect(14, 14, 272, 272, '#06343A', 6, 'opacity=".86"')}${lignes(G.sexta, 88, 29, ENCRE, 42)}`)}`, '#CDB083'),
  'cordoue.table': (s) => parchemin(suiteDe(9, (i) => {
    const n = [4, 9, 1, 7, 6, 2, 3, 8, 5][i], x = 58 + (i % 3) * 92, y = 50 + Math.floor(i / 3) * 90, h = `${fleur(x, y, n)}${txt(x, y + 40, '٠١٢٣٤٥٦٧٨٩'[n], 34, s.encre, 'font-weight="700"')}`
    return n === 1 || n === 6 || n === 8 ? cache(`${rect(x - 42, y - 32, 84, 88, '#BFF5EC', 6)}${h}`) : h
  }).join(''), '#FBF2DE'),
  'cordoue.pierre': (s) => parchemin(`<path d="M60 250V130A90 90 0 1 1 240 130V250" fill="none" stroke="${s.accent}" stroke-width="16" stroke-dasharray="22 16"/>${lignes(G.pierre, 128, 21, s.encre)}${txt(150, 214, '936', 56, s.accent, 'font-weight="800"')}`, '#EFDDB6'),
  'cordoue.jardinier': (s) => parchemin(`<path d="M150 270V60M150 200C110 190 90 160 92 130M150 170C190 160 210 130 208 100" stroke="${s.moyen}" stroke-width="7" fill="none"/>${cache(`${rect(14, 14, 272, 272, '#06343A', 6, 'opacity=".9"')}${lignes(G.jardinier, 58, 23, ENCRE, 31)}`)}`, '#FBF2DE'),
  'tolede.cygne': () => parchemin(ligneEtoiles([[62, 222, 9], [118, 166, 5], [176, 110, 4], [238, 56, 5], [60, 96, 5], [186, 236, 5]], [[0, 1], [1, 2], [2, 3], [4, 1], [1, 5]]) + trait('M46 240C70 250 80 214 118 166C150 130 190 100 246 48M118 166C70 150 50 110 44 84M118 166C150 190 180 220 200 250', '#D7E6FB', 1.8, 'stroke-dasharray="4 7"') + nomEtoile(112, 262, 'DENEB'), '#10264A'),
  'tolede.orion': () => parchemin(ligneEtoiles([[96, 70, 7, '#FFB08A' as unknown as number], [196, 78, 5], [128, 150, 4], [150, 146, 4], [172, 142, 4], [108, 232, 5], [204, 226, 9, '#A9CBFF' as unknown as number], [146, 44, 4]], [[0, 2], [1, 4], [2, 3], [3, 4], [2, 5], [4, 6], [0, 7], [1, 7]]) + trait('M96 70L60 40L52 90M196 78L246 60', '#D7E6FB', 1.8, 'stroke-dasharray="4 7"') + nomEtoile(206, 262, 'RIGEL'), '#10264A'),
  'tolede.taureau': () => parchemin(ligneEtoiles([[120, 170, 9, '#FF9A66' as unknown as number], [96, 142, 4], [84, 120, 4], [140, 150, 4], [150, 126, 4], [44, 82, 5], [60, 214, 4], [230, 70, 4], [246, 84, 4], [238, 54, 4], [252, 62, 4], [222, 56, 4]], [[0, 1], [1, 2], [0, 3], [3, 4], [2, 5], [0, 6]]) + cercle(238, 66, 34, 'none', 'stroke="#D7E6FB" stroke-width="2" stroke-dasharray="4 7"') + txt(222, 116, G.pleiades, 20, '#D7E6FB') + trait('M150 164C180 150 200 130 212 100', '#FF9A66', 3, 'stroke-dasharray="3 8"') + nomEtoile(164, 214, 'ALDÉBARAN'), '#10264A'),
  'tolede.cercles': () => parchemin(`${[118, 80, 42].map((r) => cercle(150, 150, r, 'none', 'stroke="#D9A63C" stroke-width="4"')).join('')}${cache(`${signe(2, 150, 51, 36, ENCRE)}${signe(5, 150, 89, 34, ENCRE)}${signe(3, 150, 150, 46, ENCRE)}`)}`, '#10264A'),
  'grenade.regleau': (s) => parchemin(`${cercle(150, 150, 122, s.accent)}${cercle(150, 150, 112, '#F4F1EA')}${suiteDe(12, (i) => { const [x, y] = pol(150, 150, 92, i * 30); return i ? cercle(x, y, 11, '#8E9A98') : `<path d="${etoile(x, y, 19, 8, 0.5)}" fill="#E9A825" stroke="#7A4F08"/>` }).join('')}${cache(`${trait('M164 72C190 84 196 170 188 214', '#06707A', 7)}<path d="M180 206L194 226L200 202Z" fill="#06707A"/>${suiteDe(5, (k) => { const [x, y] = pol(150, 150, 92, (k + 1) * 30); return txt(x, y + 1, k + 1, 18, '#fff', 'font-weight="800"') }).join('')}`)}`, '#DDE8E2'),
  'salamanque.pierre': (s) => parchemin(G.latin.map(([a, b], i) => `${txt(88, 62 + i * 60, a, 28, s.encre, 'font-weight="700"')}${trait(`M150 ${62 + i * 60}H172M165 ${55 + i * 60}L173 ${62 + i * 60}L165 ${69 + i * 60}`, s.accent, 4)}${txt(230, 62 + i * 60, b, 28, s.accent, 'font-weight="800"')}`).join(''), '#F1D29B'),
  'mancha.porte': () => `${rect(6, 6, 288, 288, 'url(#bois)', 10)}${rect(22, 22, 256, 256, '#26332F', 4)}${lignes(G.vent, 96, 32, '#F4F1EA')}${trait('M70 172C100 162 120 182 150 172S210 162 232 172', '#F4F1EA', 4)}${cache(`${lignes(G.solano, 204, 22, ENCRE, 29)}`)}`,
  'cadix.livre': (s) => parchemin(`<path d="M150 14V286" stroke="#C9A973" stroke-width="4"/>${[...'AEOPRV'].map((l, i) => { const x = i % 2 ? 172 : 32, y = 30 + Math.floor(i / 2) * 86; return `${pavillon(l, x, y, 60)}${txt(x + 84, y + 32, l, 42, s.encre, 'font-weight="800"')}` }).join('')}`, '#FBF0D4'),
  'cadix.almanach': (s) => parchemin(`${rect(14, 14, 272, 62, s.accent, 6)}${txt(150, 47, G.mars, 34, '#fff', 'font-weight="800"')}${G.saints.map(([j, n], i) => `${txt(54, 112 + i * 44, j, 30, s.accent, 'font-weight="800"')}${txt(170, 112 + i * 44, n, 24, s.encre, 'font-weight="700"')}`).join('')}${cache(`${rect(24, 222, 252, 56, '#06343A', 6)}${txt(150, 251, 'MDCCCXII', 36, ENCRE, 'font-weight="800"')}`)}`, '#FBF0D4'),
  'madrid.vitrine': () => `${rect(6, 6, 288, 288, '#5A2E14', 10)}${rect(20, 20, 260, 260, '#9FC4CF', 4)}<path d="M20 120L120 20H180L20 180ZM130 280L280 130V170L170 280Z" fill="#fff" opacity=".3"/><g transform="translate(300 0) scale(-1 1)">${cercle(150, 140, 96, '#3B4C46')}${cercle(150, 140, 87, '#FFFDF4')}${suiteDe(12, (k) => { const [x, y] = pol(150, 140, 71, k * 30); return txt(x, y, T.coffre.romains[k], 18, '#1B2A25', 'font-weight="700"') }).join('')}<g transform="translate(150 140)"><g transform="rotate(140)">${aiguille(42, 7, '#1B2A25')}</g><g transform="rotate(240)">${aiguille(66, 5, '#1B2A25')}</g></g>${cercle(150, 140, 6, '#D9A63C')}</g>${rect(20, 246, 260, 34, '#5A2E14')}${txt(150, 264, 'CAFÉ', 24, '#F2D58A', 'font-weight="800" letter-spacing="6"')}`,
}

// ---------- Matières des faces ----------
const FONDS: Record<string, (l: number, h: number, f: Face, s: Style) => string> = {
  italica: (l, h, f, s) => `${suiteDe(Math.ceil(h / 38), (r) => suiteDe(Math.ceil(l / 62) + 1, (c) => rect(c * 62 - (r % 2) * 31 + 1, r * 38 + 1, 60, 36, (r * 3 + c) % 4 ? s.clair : '#DFC495', 3, 'opacity=".7"')).join('')).join('')}${frise(l, h, f, (x, y) => `<path d="M${x} ${y + 11}V${y + 1}H${x + 14}V${y + 11}H${x + 6}V${y + 6}H${x + 9}" stroke="${s.accent}" stroke-width="2" fill="none"/>`, 18)}`,
  cordoue: (l, h, f, s) => `${suiteDe(Math.ceil(l / 50) * Math.ceil(h / 50), (i) => { const x = (i % Math.ceil(l / 50)) * 50 + 25, y = Math.floor(i / Math.ceil(l / 50)) * 50 + 25; return trait(`M${x} ${y + 18}C${x - 24} ${y + 14} ${x - 22} ${y - 14} ${x} ${y - 14}C${x + 14} ${y - 14} ${x + 14} ${y + 6} ${x + 2} ${y + 6}M${x} ${y - 14}C${x + 4} ${y - 24} ${x + 18} ${y - 24} ${x + 22} ${y - 14}`, s.sombre, 2.6, 'opacity=".55"') }).join('')}${frise(l, h, f, (x, y) => `<path d="M${x} ${y + 12}V${y + 6}A5 5 0 0 1 ${x + 10} ${y + 6}V${y + 12}" stroke="${s.accent}" stroke-width="2.2" fill="none"/>`, 15)}`,
  tolede: (l, h, f, s) => `${suiteDe(26, (i) => astre((i * 67 + 21) % l, (i * 43 + 17) % h, i % 4 ? 2 : 3.4, '#BBD3F2')).join('')}<path d="${etoile(l / 2, h / 2, Math.min(l, h) * 0.52, 8, 0.77)}" fill="none" stroke="${s.accent}" stroke-width="2" opacity=".7"/>${frise(l, h, f, (x, y) => `<path d="${etoile(x + 8, y + 6, 6, 8, 0.6)}" fill="${s.accent}"/>`, 18)}`,
  grenade: (l, h, f, s) => `${trait(`M0 ${h * 0.4}C${l * 0.3} ${h * 0.3} ${l * 0.5} ${h * 0.7} ${l} ${h * 0.5}M${l * 0.2} 0C${l * 0.3} ${h * 0.4} ${l * 0.1} ${h * 0.7} ${l * 0.24} ${h}`, '#B9C3C0', 2, 'opacity=".7"')}${f === 'dessus' ? '' : suiteDe(Math.ceil(l / 22), (i) => `${rect(i * 22, h - 34, 21, 21, i % 2 ? s.accent : '#1B4E8C')}<path d="${etoile(i * 22 + 10.5, h - 23.5, 8, 8, 0.7)}" fill="${i % 2 ? '#F2D58A' : '#fff'}"/>`).join('')}${frise(l, h, f, (x, y) => `<path d="M${x} ${y + 12}L${x + 6} ${y + 2}L${x + 12} ${y + 12}Z" fill="${s.accent}"/>`, 13)}`,
  salamanque: (l, h, f, s) => `${suiteDe(Math.ceil(l / 60) * Math.ceil(h / 60), (i) => conque((i % Math.ceil(l / 60)) * 60 + 30, Math.floor(i / Math.ceil(l / 60)) * 60 + 30, 13, '#F6D79C', '#C08A47')).join('')}${frise(l, h, f, (x, y) => `${cercle(x + 7, y + 6, 5, s.sombre)}${cercle(x + 7, y + 6, 2, s.clair)}`, 16)}`,
  mancha: (l, h, f, s) => `${suiteDe(16, (i) => rect((i * 53 + 11) % l, (i * 37 + 9) % h, 20 + (i % 3) * 9, 5, '#DDD6C4', 2)).join('')}${f === 'dessus' ? '' : `${rect(0, h - 46, l, 46, s.accent)}${rect(0, h - 50, l, 4, '#0F2F6B')}`}${frise(l, h, f, (x, y) => rect(x, y + 1, 26, 10, '#7C4A24', 2), 29)}`,
  cadix: (l, h, _f, s) => `${suiteDe(Math.ceil(h / 24), (i) => `${rect(0, i * 24, l, 23, i % 2 ? '#8E4524' : '#984C29')}${trait(`M0 ${i * 24 + 9}C${l * 0.3} ${i * 24 + 3} ${l * 0.6} ${i * 24 + 18} ${l} ${i * 24 + 10}`, '#6B2E15', 1.5, 'opacity=".6"')}`).join('')}${[[0, 0, 1, 1], [l, 0, -1, 1], [0, h, 1, -1], [l, h, -1, -1]].map(([x, y, a, b]) => `<path d="M0 0H42L30 12H12V30L0 42Z" transform="translate(${x} ${y}) scale(${a} ${b})" fill="${s.metal}"/>`).join('')}${rect(1, 1, l - 2, h - 2, 'none', 0, `stroke="${s.metal}" stroke-width="5"`)}`,
  madrid: (l, h, f, s) => `${suiteDe(Math.ceil(l / 30), (i) => trait(`M${i * 30 + 15} 0V${h}`, s.sombre, 1.5, 'opacity=".7"')).join('')}${rect(9, 9, l - 18, h - 18, 'none', 8, `stroke="${s.accent}" stroke-width="3"`)}${rect(15, 15, l - 30, h - 30, 'none', 5, `stroke="${s.accent}" stroke-width="1.2"`)}${frise(l, h, f, (x, y) => cercle(x + 6, y + 5, 2.6, s.accent), 15)}`,
}
function frise(l: number, h: number, f: Face, m: (x: number, y: number) => string, pas: number) {
  const n = Math.floor(l / pas), o = (l - n * pas) / 2 + 1
  return suiteDe(n, (i) => m(o + i * pas, 0) + (f === 'dessus' ? m(o + i * pas, h - 13) : '')).join('')
}
export const fondFace = (lieu: string, l: number, h: number, f: Face) => {
  const s = STYLES[lieu]
  return `<svg class="matiere" viewBox="0 0 ${l} ${h}" width="${l}" height="${h}" aria-hidden="true">${rect(0, 0, l, h, s.moyen)}${FONDS[lieu](l, h, f, s)}</svg>`
}

// ---------- Le paysage derrière chaque coffret ----------
const colonne = (x: number, h: number, c: string) => rect(x, 560 - h, 14, h, c) + rect(x - 4, 554 - h, 22, 8, c)
const cypres = (x: number, h: number, c: string) => `<ellipse cx="${x}" cy="${560 - h / 2}" rx="${h * 0.13}" ry="${h / 2}" fill="${c}"/>`
const PAYSAGES: Record<string, [ciel: string[], sol: string, silhouette: string]> = {
  italica: [['#7FB6D9', '#A9D0E2', '#D7E4D4', '#F6E2B4'], '#C9A265', `${[40, 92, 144, 250, 302, 354].map((x, i) => colonne(x, [120, 150, 96, 150, 150, 70][i], '#B78E5C')).join('')}${rect(36, 402, 126, 12, '#B78E5C')}${rect(246, 398, 74, 12, '#B78E5C')}${[14, 206, 386].map((x, i) => cypres(x, 170 - i * 20, '#4E6B43')).join('')}`],
  cordoue: [['#4E7FB3', '#8FB2CC', '#E5C9A6', '#F2B983'], '#8DA05A', `<path d="M0 470L90 400L190 440L290 380L400 430V560H0Z" fill="#6E7F5C"/>${suiteDe(6, (i) => `<path d="M${10 + i * 66} 560V492A24 26 0 1 1 ${54 + i * 66} 492V560" fill="none" stroke="#D9A07A" stroke-width="13"/>`).join('')}${rect(0, 446, 400, 12, '#D9A07A')}${[70, 200, 332].map((x) => cypres(x, 90, '#3F5F3C')).join('')}`],
  tolede: [['#0D1B3E', '#1B2F5E', '#3B4678', '#7A5A83'], '#2B3550', `${suiteDe(38, (i) => astre((i * 83) % 400, (i * 47) % 330, i % 5 ? 1.4 : 2.6, '#E5EEFF')).join('')}<path d="M0 520L60 480L150 470L230 440L330 470L400 500V560H0Z" fill="#1A2342"/>${rect(170, 380, 26, 80, '#1A2342')}<path d="M170 380L183 346L196 380Z" fill="#1A2342"/>${[[228, 398, 76], [284, 420, 40], [90, 446, 50]].map(([x, y, w]) => rect(x, y, w, 80, '#1A2342')).join('')}`],
  grenade: [['#5B8FC0', '#9CC3D6', '#F0D6C0', '#F3B7A0'], '#B9C7B0', `<path d="M0 420L70 360L130 392L210 330L290 380L400 340V560H0Z" fill="#EDF1F4"/><path d="M0 460L400 440V560H0Z" fill="#6B8A63"/>${[[60, 410, 60, 110], [120, 440, 130, 80], [250, 396, 54, 124], [304, 446, 60, 74]].map(([x, y, w, h]) => rect(x, y, w, h, '#C4714F') + suiteDe(Math.floor(w / 12), (i) => rect(x + i * 12, y - 8, 7, 9, '#C4714F')).join('')).join('')}${[30, 384].map((x) => cypres(x, 150, '#3F5F3C')).join('')}`],
  salamanque: [['#6FA6CF', '#A6CBDD', '#F3DDB0', '#F2C07A'], '#D9A55E', `${rect(0, 470, 400, 90, '#C88B47')}${rect(230, 370, 90, 190, '#B87A3A')}<path d="M226 372A49 60 0 0 1 324 372Z" fill="#B87A3A"/>${rect(268, 290, 12, 30, '#B87A3A')}${rect(70, 340, 50, 220, '#B87A3A')}<path d="M66 340L95 286L124 340Z" fill="#B87A3A"/>${suiteDe(9, (i) => `<path d="M${8 + i * 44} 560V520A15 15 0 0 1 ${38 + i * 44} 520V560Z" fill="#8F5B27"/>`).join('')}`],
  mancha: [['#5FA0D0', '#9CCBE0', '#E9E3BC', '#F5D27C'], '#D9A94C', `<path d="M0 500Q200 430 400 500V560H0Z" fill="#B98B3E"/>${[[54, 446, 1.5], [140, 424, 1.7], [262, 424, 1.7], [348, 448, 1.4]].map(([x, y, k]) => moulin(x, y, k)).join('')}`],
  cadix: [['#4C9AD0', '#8CC7E4', '#CDE9F0', '#FBEFD0'], '#EFE3CB', `${rect(0, 440, 400, 120, '#2C86B4')}${suiteDe(5, (i) => trait(`M${i * 90 - 20} ${466 + (i % 3) * 16}h50`, '#BDE3F0', 3)).join('')}${[[20, 420, 46, 140], [74, 390, 26, 170], [106, 446, 60, 114], [250, 436, 54, 124], [310, 380, 28, 180], [344, 430, 50, 130]].map(([x, y, w, h]) => rect(x, y, w, h, '#FFFDF6') + rect(x, y - 7, w, 8, '#E2C99A')).join('')}`],
  madrid: [['#1A2350', '#3A3A72', '#8A4F7A', '#E58A5A'], '#6B5A63', `${rect(0, 460, 400, 100, '#5A3F56')}${rect(130, 420, 140, 140, '#6E4A5C')}${rect(182, 330, 36, 92, '#6E4A5C')}<path d="M176 332L200 292L224 332Z" fill="#6E4A5C"/>${cercle(200, 356, 12, '#FFE9A0')}${suiteDe(22, (i) => rect(12 + (i % 11) * 36, 478 + Math.floor(i / 11) * 34, 12, 18, i % 3 ? '#FFD98A' : '#4A3448')).join('')}`],
}
export const paysage = (lieu: string) => {
  const [ciel, sol, h] = PAYSAGES[lieu]
  return `<svg class="paysage" viewBox="0 230 400 800" preserveAspectRatio="xMidYMin slice" aria-hidden="true">${ciel.map((c, i) => rect(-400, 230 + i * 80, 1200, 420, c)).join('')}${h}${rect(-400, 558, 1200, 500, sol)}<ellipse cx="206" cy="684" rx="186" ry="44" fill="#000" opacity=".2"/><ellipse cx="206" cy="678" rx="150" ry="30" fill="#000" opacity=".18"/></svg>`
}

// ---------- La carte des étapes ----------
const PENINSULE = '-9.3 43|-8.4 43.4|-7.7 43.8|-7 43.55|-5.8 43.65|-4.5 43.4|-3.8 43.5|-2.9 43.4|-1.8 43.35|-1.4 43.05|-.7 42.9|.7 42.7|1.7 42.5|3.15 42.43|3.3 42.3|3.15 41.85|2.2 41.35|1.2 41.05|.85 40.7|0 39.9|-.3 39.4|.2 38.75|-.5 38.3|-.75 37.65|-1.6 37.35|-2.2 36.75|-3 36.75|-4.4 36.7|-5.35 36.15|-5.6 36|-6.3 36.55|-6.4 36.85|-7.4 37.2|-8.95 37|-8.75 37.9|-9.2 38.45|-9.5 38.75|-9 39.6|-8.7 40.6|-8.8 41.6|-8.87 41.9|-8.9 42.5'
const PORTUGAL = '-8.87 41.9|-8.2 42.1|-6.6 41.95|-6.2 41.6|-6.9 41|-6.85 40.3|-7 39.7|-7.3 39.45|-7 38.9|-7.3 38.4|-7 38.1|-7.45 37.5|-7.4 37.2|-8.95 37|-8.75 37.9|-9.2 38.45|-9.5 38.75|-9 39.6|-8.7 40.6|-8.8 41.6'
const VILLES: Record<string, [number, number]> = { italica: [-6.04, 37.44], cordoue: [-4.87, 37.89], tolede: [-4.02, 39.86], grenade: [-3.59, 37.18], salamanque: [-5.66, 40.96], mancha: [-3.12, 39.4], cadix: [-6.29, 36.53], madrid: [-3.7, 40.42] }
const lieuCarte = (lon: number, lat: number) => [(lon + 9.9) * 25, (44.2 - lat) * 31.500] as const
const contour = (t: string) => `M${t.split('|').map((p) => lieuCarte(...(p.split(' ').map(Number) as [number, number])).map((x) => x.toFixed(1)).join(' ')).join('L')}Z`
export const carte = (ordre: string[], faits: string[], prochain?: string) => `<svg class="espagne" viewBox="0 0 342 268" role="img" aria-label="Carte">${rect(0, 0, 342, 268, '#7DB9CF', 5)}<path d="${contour(PENINSULE)}" fill="#F3E0B4" stroke="#8A6540" stroke-width="2.5" stroke-linejoin="round"/><path d="${contour(PORTUGAL)}" fill="#DCCBA2"/>
  ${trait(`M${ordre.map((v) => lieuCarte(...VILLES[v]).map((x) => x.toFixed(1)).join(' ')).join('L')}`, '#B4432B', 2.5, 'stroke-dasharray="2 7"')}${ordre.map((v, i) => {
    const [x, y] = lieuCarte(...VILLES[v]), f = faits.includes(v)
    return `${v === prochain ? cercle(x, y, 17, 'none', 'stroke="#C94F0A" stroke-width="3"') : ''}${cercle(x, y, 12, f ? '#1B7A34' : v === prochain ? '#C94F0A' : '#17386B', 'stroke="#fff" stroke-width="2"')}${txt(x, y + 1, i + 1, 16, '#fff', 'font-weight="800"')}`
  }).join('')}</svg>`
