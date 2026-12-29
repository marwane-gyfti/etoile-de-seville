// Après la construction : liste tous les fichiers de dist avec leur empreinte et écrit le service worker.
import { createHash } from 'node:crypto'
import { readdirSync, readFileSync, writeFileSync } from 'node:fs'
import { join, relative } from 'node:path'

const DIST = 'dist'
const sha = (b) => createHash('sha256').update(b).digest('hex')
const lister = (d) => readdirSync(d, { withFileTypes: true }).flatMap((e) => (e.isDirectory() ? lister(join(d, e.name)) : [join(d, e.name)]))
const decrire = (f) => ({ url: relative(DIST, f).replaceAll('\\', '/'), hash: sha(readFileSync(f)) })

const sources = lister(DIST).filter((f) => !['sw.js', 'precache.json', '.nojekyll'].some((n) => f.endsWith(n)))
const modele = readFileSync('scripts/sw.js', 'utf8')
const version = sha(sources.map((f) => decrire(f).hash).join('') + modele).slice(0, 8)

const page = join(DIST, 'index.html')
writeFileSync(page, readFileSync(page, 'utf8').replace('</head>', `<meta name="version" content="${version}">\n</head>`))
const fichiers = sources.map(decrire)
writeFileSync(join(DIST, 'precache.json'), JSON.stringify({ version, fichiers }))
const complet = [...fichiers, decrire(join(DIST, 'precache.json'))]
writeFileSync(join(DIST, 'sw.js'), modele.replace('__VERSION__', version).replace('__FICHIERS__', JSON.stringify(complet)))
console.log(`Version ${version}, ${complet.length} fichiers en cache`)
