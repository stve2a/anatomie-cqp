// Construit src/data/nomenclature.json : pour chaque structure du modèle 3D,
// son nom français et latin (source : Terminologia Anatomica 2, fichier TA2.csv de Z-Anatomy).
// Usage : node tools/build-nomenclature.mjs <TA2.csv> <dossier des .glb>
import { NodeIO } from '@gltf-transform/core'
import { ALL_EXTENSIONS } from '@gltf-transform/extensions'
import fs from 'node:fs'
import path from 'node:path'

const [csvPath, glbDir] = process.argv.slice(2)
const ta = new Map()
for (const raw of fs.readFileSync(csvPath, 'utf8').split(/\r?\n/).slice(1)) {
  const line = raw.replace(/^"|"$/g, '')
  const [, en, la, fr] = line.split(';')
  if (en && !ta.has(en.toLowerCase())) ta.set(en.toLowerCase(), { fr, la })
}
const io = new NodeIO().registerExtensions(ALL_EXTENSIONS)
const out = {}
let miss = 0
for (const f of fs.readdirSync(glbDir).filter((f) => f.endsWith('.glb'))) {
  const doc = await io.read(path.join(glbDir, f))
  for (const n of doc.getRoot().listNodes()) {
    const x = n.getExtras()
    const z = x.zname
    if (!z || out[z] || x.kind) continue
    const key = z.toLowerCase().replace(/\s*\(.*?\)\s*$/,'')
    const t = ta.get(z.toLowerCase()) || ta.get(key) || ta.get(key.replace(/ muscle$/, '')) || ta.get(key + ' muscle')
    if (!t) miss++
    out[z] = { fr: t?.fr || '', la: t?.la || '', layer: x.layer }
  }
}
const sorted = Object.fromEntries(Object.entries(out).sort(([a], [b]) => a.localeCompare(b)))
fs.writeFileSync('src/data/nomenclature.json', JSON.stringify(sorted, null, 0).replace(/},"/g, '},\n"'))
console.log('structures', Object.keys(out).length, 'sans traduction', miss)
