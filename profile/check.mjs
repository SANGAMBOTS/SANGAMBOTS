import fs from 'node:fs'
import assert from 'node:assert/strict'
import {DOMParser} from '@xmldom/xmldom'
import sharp from 'sharp'
const readme=fs.readFileSync('README.md','utf8')
const files=fs.readdirSync('profile/cards').filter(f=>f.endsWith('.svg'))
assert.equal(files.length,32)
for(const f of files){
 const path='profile/cards/'+f
 assert(readme.includes(path),path)
 const xml=fs.readFileSync(path,'utf8')
 const doc=new DOMParser({onError(level,msg){throw Error(f+msg)}}).parseFromString(xml,'image/svg+xml')
 assert.equal(doc.documentElement.localName,'svg')
 assert(!/<(?:image|script|foreignObject)\b|https?:\/\/(?!www.w3.org)|data:image|@import/i.test(xml),f)
 assert(xml.includes('prefers-reduced-motion')&&xml.includes('data:font/woff2;base64,'))
 assert(!/NaN|undefined/.test(xml))
 await sharp(path).resize({width:300}).png().toBuffer()
}
assert.equal((readme.match(/<img [^>]*alt="[^"]+"/g)||[]).length,16)
assert.equal((readme.match(/<a href=/g)||[]).length,8)
assert.match(JSON.parse(fs.readFileSync('profile/portrait.json')).join(''),/^[0-7]{1600}$/)
console.log('Validated all 32 SVGs, rendered thumbnails, checked alt text, links and portrait format.')
