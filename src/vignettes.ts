// Illustrations du Carnet, en aplats, dessinées par le code. Une par page.
const N = '#17386B', A = '#1746A2', O = '#E8641B', S = '#FFF1CC', T = '#C58F5A', B = '#8A4F33', V = '#2F7D3B', C = '#FBF3E2', E = '#4AA0AC'
const r = (x: number, y: number, l: number, h: number, c: string) => `<rect x="${x}" y="${y}" width="${l}" height="${h}" fill="${c}"/>`
const p = (d: string, c: string) => `<path d="${d}" fill="${c}"/>`
const o = (x: number, y: number, k: number, c: string) => `<circle cx="${x}" cy="${y}" r="${k}" fill="${c}"/>`
const fois = (n: number, f: (i: number) => string) => Array.from({ length: n }, (_, i) => f(i)).join('')
const texte = (x: number, y: number, t: string, c: string, taille = 40) => `<text x="${x}" y="${y}" fill="${c}" font-size="${taille}" font-weight="800" text-anchor="middle" font-family="Avenir Next Condensed, Futura, sans-serif">${t}</text>`
const ciel = (...c: string[]) => c.map((x, i) => r(0, (i * 120) / c.length, 320, 121 - (i * 120) / c.length, x)).join('')
const JOUR = ciel('#5E93BF', '#A9C6CC', '#F0DDB0', '#F6C878'), SOIR = ciel('#4A5C9C', '#D59FA9', '#F3A35E', '#FBC25A'), NUIT = ciel('#0F1E3D', '#1D2F5E', '#2B3F7A')
const sol = (c = '#6E8B47') => r(0, 98, 320, 22, c)
const eau = r(0, 92, 320, 28, E) + fois(6, (i) => r(14 + i * 52, 101 + (i % 2) * 8, 30, 3, '#A9DCE0'))
const oranger = (x: number, y: number) => r(x - 2, y, 4, 24, B) + o(x, y - 6, 17, V) + o(x - 7, y - 8, 3.4, O) + o(x + 6, y - 3, 3.4, O) + o(x + 1, y - 15, 3.4, O)
const etoile = (x: number, y: number, k: number, c: string) => p('M' + fois(10, (i) => { const a = -Math.PI / 2 + (i * Math.PI) / 5, q = i % 2 ? k * 0.42 : k; return `${i ? 'L' : ''}${(x + q * Math.cos(a)).toFixed(1)} ${(y + q * Math.sin(a)).toFixed(1)}` }) + 'Z', c)
const minaret = (x: number) => r(x - 13, 40, 26, 58, T) + r(x - 3, 52, 6, 12, B) + r(x - 3, 72, 6, 12, B)

const DESSINS = [
  JOUR + o(250, 40, 20, S) + sol('#A9A04C') + fois(5, (i) => r(50 + i * 48, 40, 12, 58, C) + r(45 + i * 48, 36, 22, 5, C) + r(45 + i * 48, 95, 22, 5, C)) + r(45, 27, 118, 9, C) + p('M45 27L104 10L163 27Z', T),
  JOUR + r(0, 58, 320, 40, T) + fois(13, (i) => p(`M${8 + i * 25} 98V76A8 8 0 0 1 ${24 + i * 25} 76V98Z`, B)) + fois(2, (i) => r(22 + i * 254, 18, 22, 80, T) + p(`M${20 + i * 254} 18L${33 + i * 254} 2L${46 + i * 254} 18Z`, N)) + eau + p('M95 104Q160 52 225 104L212 104Q160 70 108 104Z', C) + fois(7, (i) => r(114 + i * 14, 72 + Math.abs(i - 3) * 4, 5, 9, A)),
  NUIT + r(70, 0, 180, 120, '#B58A62') + p('M118 120V54A42 42 0 0 1 202 54V120Z', '#47243A') + o(160, 58, 17, '#D9CDB8') + p('M128 112C128 84 144 80 160 80S192 84 192 112Z', '#D9CDB8') + p('M143 48L146 32L153 40L160 29L167 40L174 32L177 48Z', '#EFE6D5') + r(118, 110, 84, 10, '#8A6A4A'),
  JOUR + sol() + minaret(160) + r(152, 24, 16, 16, T) + p('M150 24L160 10L170 24Z', N) + r(159, 0, 2, 12, N) + p('M161 1L174 5L161 9Z', O) + oranger(60, 80) + oranger(262, 80),
  ciel('#E3E4BE', '#F0DDB0') + r(0, 88, 320, 32, B) + p('M60 30C90 20 130 22 158 34V98C130 86 90 84 60 94Z', C) + p('M256 30C226 20 186 22 162 34V98C186 86 226 84 256 94Z', '#F3E6CC') + fois(4, (i) => r(76, 42 + i * 11, 66, 3, '#B8A98C') + r(178, 42 + i * 11, 44, 3, '#B8A98C')) + o(232, 74, 10, '#B3202A') + p('M252 86L292 20L298 24L262 90Z', N),
  JOUR + sol() + minaret(64) + r(58, 30, 12, 10, T) + o(64, 27, 6, O) + minaret(160) + r(150, 28, 20, 12, T) + p('M156 28V20H164V28Z', B) + minaret(256) + r(246, 26, 20, 14, C) + r(249, 14, 14, 12, C) + p('M249 14A7 7 0 0 1 263 14Z', A) + fois(2, (i) => p(`M${100 + i * 96} 66H${116 + i * 96}V60L${126 + i * 96} 69L${116 + i * 96} 78V72H${100 + i * 96}Z`, N)),
  r(0, 0, 320, 120, A) + r(8, 8, 304, 104, C) + r(12, 12, 296, 96, A) + texte(92, 80, 'NO', C, 62) + texte(228, 80, 'DO', C, 62) + '<path d="M160 60C142 50 142 24 160 24S178 50 160 60S140 96 160 96S180 70 160 60Z" fill="none" stroke="#E8641B" stroke-width="10"/><path d="M160 60C142 50 142 24 160 24S178 50 160 60S140 96 160 96S180 70 160 60Z" fill="none" stroke="#FFD9A8" stroke-width="2"/>',
  SOIR + fois(4, (i) => p(`M${i * 80} 0H${80 + i * 80}V120H${70 + i * 80}V52A30 30 0 0 0 ${10 + i * 80} 52V120H${i * 80}Z`, T)) + r(120, 0, 2, 44, N) + r(206, 0, 2, 44, N) + p('M54 52L112 42H222C246 42 262 54 286 60C258 66 240 66 224 62H120L62 64L84 57Z', '#5E6B3E') + p('M118 62L110 74H120L128 62ZM202 62L196 74H206L212 62Z', '#5E6B3E') + o(100, 49, 2.6, C) + fois(8, (i) => p(`M${128 + i * 12} 42L${133 + i * 12} 36L${138 + i * 12} 42Z`, '#3B4A28')),
  JOUR + r(0, 40, 320, 58, '#F3E6CC') + fois(6, (i) => p(`M${16 + i * 52} 98V70A9 9 0 0 1 ${34 + i * 52} 70V98Z`, '#C75F4C')) + sol('#D9B06A') + fois(6, (i) => oranger(50 + i * 52, 78)) + fois(5, (i) => o(38 + i * 60, 110, 4, O)),
  JOUR + o(60, 34, 17, S) + r(0, 74, 320, 18, B) + fois(9, (i) => r(6 + i * 36, 62 + (i % 3) * 5, 26, 30, i % 2 ? C : T)) + r(0, 92, 320, 28, E) + fois(6, (i) => p(`M${6 + i * 54} 98H${50 + i * 54}L${42 + i * 54} 111H${14 + i * 54}Z`, B)) + r(0, 91, 320, 7, '#E9BE6C'),
  SOIR + o(254, 62, 24, S) + eau + p('M92 88H214L200 108H108Z', B) + r(122, 26, 4, 62, B) + r(168, 18, 4, 70, B) + p('M126 32C152 38 152 66 126 74Z', C) + p('M172 24C206 32 206 66 172 76Z', C) + r(180, 40, 5, 22, '#B3202A') + r(174, 48, 18, 5, '#B3202A') + p('M172 18L190 12L172 8Z', O),
  JOUR + eau + fois(2, (i) => r(66 + i * 104, 22, 84, 70, C) + r(66 + i * 104, 22, 84, 17, i ? O : A)) + texte(108, 82, '9', N, 46) + texte(212, 82, '10', N, 46) + p('M152 54H162V48L170 58L162 68V62H152Z', O),
  SOIR + o(70, 66, 22, S) + r(0, 84, 320, 10, B) + eau + r(136, 40, 60, 54, '#E0A459') + fois(6, (i) => r(136 + i * 11, 34, 6, 7, '#E0A459')) + r(150, 18, 32, 18, '#E0A459') + r(159, 6, 14, 13, '#FBC25A') + p('M158 6A8 8 0 0 1 174 6Z', '#FFD98A') + fois(3, (i) => r(146 + i * 17, 54, 6, 12, B)) + r(136, 98, 60, 4, '#FBC25A') + r(144, 107, 44, 3, '#FBC25A'),
  NUIT + sol('#33234A') + etoile(160, 32, 25, '#FFD87A') + fois(3, (i) => { const x = 62 + i * 98; return p(`M${x - 17} 98C${x - 17} 76 ${x - 8} 72 ${x} 72S${x + 17} 76 ${x + 17} 98Z`, [A, '#B3202A', V][i]) + o(x, 65, 9, ['#E5B98F', '#C98F62', '#7A4A2C'][i]) + p(`M${x - 10} 60L${x - 11} 47L${x - 4} 54L${x} 45L${x + 4} 54L${x + 11} 47L${x + 10} 60Z`, '#F2B632') }),
]
export const vignette = (page: number) => `<svg class="vignette" viewBox="0 0 320 120" preserveAspectRatio="xMidYMid slice" aria-hidden="true">${DESSINS[page - 1]}</svg>`
