// Local only. The input stays outside the repository. Export only 1,600 shade indices.
import fs from 'node:fs'
import sharp from 'sharp'
const c=JSON.parse(fs.readFileSync('profile/config.json','utf8'))
const input=process.argv[2]
if(!input)throw Error('Pass the path to a private portrait outside this repository')
let im=sharp(input).autoOrient()
if(c.crop)im=im.extract(c.crop)
const gray=await im.resize(40,40,{fit:'cover',position:sharp.strategy.attention})
 .flatten({background:'#fff'}).greyscale().normalize().raw().toBuffer()
// Local detail helps preserve the eyes and smile after quantization.
const soft=await sharp(gray,{raw:{width:40,height:40,channels:1}})
 .blur(1.3).greyscale().raw().toBuffer()
const rows=Array.from({length:40},(_,y)=>Array.from({length:40},(_,x)=>{
 const left=c.mask?.left[y]??0,right=c.mask?.right[y]??39
 if(x<left||x>right)return 0
 const i=y*40+x
 const level=gray[i]+.62*(gray[i]-soft[i])
 return Math.max(1,Math.min(7,Math.round((240-level)*6/222)+1))
}).join(''))
fs.writeFileSync(c.portrait,JSON.stringify(rows,null,2))
