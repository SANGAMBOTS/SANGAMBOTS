import {effects} from './effects.mjs'
import fs from 'node:fs'
import {createHash} from 'node:crypto'
import * as icons from 'simple-icons'
import subset from 'subset-font'
import {DOMParser} from '@xmldom/xmldom'

const read=f=>JSON.parse(fs.readFileSync(f,'utf8'))
const c=read('profile/config.json')
const range=n=>Array.from({length:n},(_,i)=>i)
const map=(n,fn)=>range(n).map(fn).join('')
const esc=s=>String(s).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;')
const hash=s=>createHash('sha256').update(s).digest('hex').slice(0,7)
const noise=i=>parseInt(hash('grid'+i),16)/0x10000000
const iso=d=>d.toISOString().slice(0,10)

const sampleDays=range(365).map(i=>{
  const d=new Date(Date.UTC(2025,0,1+i))
  return {date:iso(d),weekday:d.getUTCDay(),contributionCount:Math.floor(noise(i)**2*16)}
})
const file='profile/data/github.json'
const raw=fs.existsSync(file)?read(file):null
const sample=raw?.login!==c.username
const data=sample?{commits:846,prs:47,issues:16,stars:125,repos:32,languages:{Python:41,TypeScript:23,Go:17,Java:11,Rust:8},days:sampleDays,total:sampleDays.reduce((s,d)=>s+d.contributionCount,0)}:raw
const {days}=data
let run=[],best=[]
for(const d of days){
  run=d.contributionCount?[...run,d]:[]
  if(run.length>best.length)best=run
}
const entries=Object.entries(data.languages).filter(x=>x[1]>0).sort((a,b)=>b[1]-a[1])
if(entries.length>6)entries.push(['Other',entries.splice(5).reduce((a,x)=>a+x[1],0)])
const bytes=entries.reduce((a,x)=>a+x[1],0)
const langs=entries.map(([name,n])=>({name,n:Math.floor(100*n/bytes),fraction:(100*n/bytes)%1}))
const sorted=[...langs].sort((a,b)=>b.fraction-a.fraction)
for(let i=langs.reduce((a,l)=>a+l.n,0);i<100&&langs.length;i++) sorted[99-i].n++
const grid=langs.flatMap((l,i)=>Array(l.n).fill(i))
const font=fs.readFileSync('node_modules/@fontsource/jetbrains-mono/files/jetbrains-mono-latin-600-normal.woff2')
const themes={
 light:['#FBF3EC','#EAD3CC','#1E0B0C','#7A5E5A','#F1E2DD','#F7C6BF','#F08A80','#E1141A','#9A0B10'],
 dark:['#140A0B','#2E1A1C','#FBF3EC','#A98F8B','#24100F','#5A0D12','#9A1218','#E1141A','#FF5A5E']
}
const letters='A B C D E F G H I J K L M N O P Q R S T U V W X Y Z 0 1 2 3 4 5 6 7 8 9'.split(' ')
const glyphs='0e11111f111111 1e11111e11111e 0f10101010100f 1e11111111111e 1f10101e10101f 1f10101e101010 0f10101711110f 1111111f111111 1f04040404041f 0702020212120c 11121418141211 1010101010101f 111b1515111111 11191513111111 0e11111111110e 1e11111e101010 0e11111115120d 1e11111e141211 0f10100e01011e 1f040404040404 1111111111110e 11111111110a04 1111111515150a 11110a040a1111 11110a04040404 1f01020408101f 0e11131519110e 040c040404040e 0e11010204081f 1e01010e01011e 02060a121f0202 1f10101e01011e 0e10101e11110e 1f010204080808 0e11110e11110e 0e11110f01010e'.split(' ')
const bit=(ch,x,y)=>parseInt(glyphs[letters.indexOf(ch)]?.slice(y*2,y*2+2),16)&(16>>x)
const pixels=read(c.portrait).join('')
const iconMap=new Map(Object.values(icons).filter(x=>x?.path).map(x=>[x.title.toLowerCase(),x.path]))
const lines={LinkedIn:'M4 9v12M4 4v1M10 21V9m0 5q9-10 9 0v7',Email:'M2 5h20v14H2z M2 5l10 8L22 5',Projects:'M2 5h8l2 3h10v12H2z',KiwiDL:'M12 2v14m-6-6 6 6 6-6M3 17v5h18v-5',Stickers:'M3 3h18v12l-6 6H3z M15 21v-6h6'}
// Each bit in a row lights one square of the seven-column project mark.
const marks={
 download:[8,8,42,28,8,0,127],
 android:[34,28,62,85,127,0,54],
 audio:[0,8,42,107,107,42,8],
 sticker:[62,65,85,65,79,50,12]
}
const rows=[],fonts=new Map()
fs.mkdirSync('profile/cards',{recursive:true})
for(const [theme,p] of Object.entries(themes)){
 const [bg,border,ink,muted,empty,low,mid,red,accent]=p
 const {group,glow,sheen,frame,css}=effects(theme,accent,red)
 const shades=p.slice(4)
 const colors=[accent,red,mid,muted,low,ink]
 const box=(x,y,w,h,col,r=3)=>`<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${r}" fill="${col}"/>`
 const text=(x,y,v,size=22,color=ink,anchor='start',width=2000)=>`<text x="${x}" y="${y}" font-size="${Math.min(size,width/(String(v).length*.61)).toFixed(1)}" fill="${color}" text-anchor="${anchor}">${esc(v)}</text>`
 const anim=(s,t=0,k='pop')=>`<g class="${k}" style="animation-delay:${(t-3.1).toFixed(3)}s">${s}</g>`
 const sq=(x,y,z,col,t,k)=>anim(box(x,y,z,z,col,z>12?3:1.6),t,k)
 const icon=(name,x,y,size,col)=>{
   const path=iconMap.get(name.toLowerCase())
   return `<path transform="translate(${x} ${y}) scale(${size/24})" fill="${path?col:'none'}" stroke="${path?'none':col}" stroke-width="2" d="${path||lines[name]||'M8 5l-6 7 6 7M16 5l6 7-6 7M14 3l-4 18'}"/>`
 }
 const heading=(title,w=1280,stats=false)=>map(4,i=>sq(34+i%2*12,32+Math.floor(i/2)*12,10,shades[i+1],i*.08))+text(72,53,title,30)+
 (stats&&sample?box(w-192,24,160,40,empty,7)+text(w-112,51,'Sample data',19,muted,'middle'):'')
 async function card(id,w,h,body,alt,percentage=100,link=''){
   if(theme==='light')rows.push({id,alt,percentage,link})
   if(!fonts.has(id)){
     const chars=new DOMParser().parseFromString('<svg>'+body.replace(/<style>[^<]*<\/style>/g,'')+'</svg>','image/svg+xml').documentElement.textContent
     fonts.set(id,(await subset(font,[...new Set(chars)].join(''),{targetFormat:'woff2'})).toString('base64'))
   }
   const style=`@font-face{font-family:JB;src:url(data:font/woff2;base64,${fonts.get(id)}) format('woff2')}text{font-family:JB,Consolas,monospace}
   .pop,.flip,.drop,.lit,.sweep,.trace{transform-box:fill-box;transform-origin:center;animation:pop 12s ease-in-out infinite}
   .flip{animation-name:flip}.drop{animation-name:drop}.lit{animation-name:lit}.sweep{animation-name:sweep}.trace{animation-name:trace;transform-origin:top}
   @keyframes pop{0%,99%,100%{opacity:0;transform:scale(.2)}3%,94%{opacity:1;transform:scale(1)}}
   @keyframes flip{0%,100%{opacity:0;transform:scaleX(0)}4%,94%{opacity:1;transform:scaleX(1)}}
   @keyframes drop{0%,100%{opacity:0;transform:translateY(-20px)}3%,94%{opacity:1;transform:none}}
   @keyframes trace{0%,100%{transform:scaleY(0)}12%,93%{transform:scaleY(1)}}
   @keyframes lit{0%,100%{opacity:0}2%,94%{opacity:1}6%{filter:brightness(1.55)}}
   @keyframes sweep{0%,100%{opacity:0}2%,94%{opacity:1}18%{filter:brightness(1)}22%{filter:brightness(1.65)}26%{filter:brightness(1)}}
   ${id==='stack'?'@media(prefers-reduced-motion:reduce){g{animation:none!important}}':css}`
   fs.writeFileSync(`profile/cards/${id}-${theme}.svg`,`<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}"><title>${esc(alt)}</title><style>${style}</style><rect x="1" y="1" width="${w-2}" height="${h-2}" fill="${bg}" stroke="${border}" stroke-width="2" rx="22"/>${frame(id,w,h)}${body}</svg>`)
 }

 // Portrait and wordmark
 const tones=theme==='light'?['#F1E2DD','#FFD6CC','#FFB4A7','#F88C80','#ED574B','#D72126','#9A0B10','#48090F']:['#24100F','#520E14','#84151C','#B73036','#EA5152','#FF817B','#FFA39B','#FFD3C9']
 let body=glow(760,175,930,363)+map(1600,i=>{
   const x=i%40,y=Math.floor(i/40)
   return sq(32+x*9,31+y*9,8.15,tones[theme==='dark' && +pixels[i] ? 8-Number(pixels[i]) : Number(pixels[i])],(x+y)*.017)
 })
 body+=text(438,64,c.name,27)+icon("GitHub",1019,41,26,muted)+text(1238,64,'@'+c.username,23,muted,'end',183)
 const name=c.shortName.toUpperCase(),cols=name.length*6-1,step=Math.min(23,800/cols)
 const top=178-3.5*step
 body+=map(cols*7,i=>{
   const x=i%cols,y=Math.floor(i/cols),xx=438+x*step,yy=top+y*step
   const active=x%6<5&&bit(name[Math.floor(x/6)],x%6,y)
   const base=box(xx,yy,step-2.7,step-2.7,noise(i)>.97?mid:noise(i)>.78?low:empty,3)
   return base+(active?sq(xx,yy,step-2.7,y>4?accent:red,.32+x/cols*1.28,'sweep'):'')
 })
 body+=sheen(438,top,cols*step,7*step,.6)+sheen(32,31,360,360,3.2)
 body+=anim(text(438,316,c.role,35,ink,'start',800),.8)
 body+=anim(text(438,369,c.focus,23,muted,'start',452),1)
 const pin=[14,17,21,17,14,4]
 body+=map(30,i=>pin[Math.floor(i/5)]&(16>>(i%5))?sq(1003+i%5*5,346+Math.floor(i/5)*5,4.4,accent,1+i*.015):'')
 body+=anim(text(1238,369,c.location,23,muted,'end',198),1.08)
 await card('header',1280,420,body,c.name+' | '+c.role+' | '+c.focus+' | '+c.location)
 body=heading('git log --graph')
 const h=100+c.about.length*59
 body+=anim(box(47,105,4,(c.about.length-1)*59,mid,1),0,'trace')
 body+=c.about.map(([date,msg],i)=>{
   const y=113+i*59
   return glow(49,y-6,78,64,i*.36)+group('pulse',box(39,y-16,20,20,i?mid:accent),i*.36)+anim(text(82,y,hash(msg),22,accent)+
   (i?'':text(202,y,'(HEAD -> main)',21,accent))+
   text(i?202:398,y,msg,23,ink,'start',i?842:655)+text(1240,y,date,21,muted,'end'),i*.36)
 }).join('')
 await card('about',1280,h,body,'Commit log: '+c.about.map(a=>a.join(' ')).join('; '))
 // Stagger the symbols diagonally. Labels stay visible throughout the loop.
 const stackCSS=`<style>
 .tileIcon,.tileHalo,.tileEdge,.tileDot{transform-box:fill-box;transform-origin:center;animation:tileReveal 12s ease-in-out infinite}
 .tileHalo{opacity:.43;animation-name:glow}
 .tileEdge{stroke-dasharray:72 520;stroke-dashoffset:72;opacity:0;animation-name:runner}
 .tileDot{animation-name:meter}
 @keyframes tileReveal{
   0%,100%{transform:translateY(5px) scale(.08,.76);opacity:0}
   3.6%{transform:translateY(-2px) scale(1.06);opacity:1}
   6%,93%{transform:none;opacity:1}
   96%{transform:scale(.97);opacity:1}
 }
 @keyframes glow{0%,100%{opacity:0}5%{opacity:1}13%,94%{opacity:.43}}
 @keyframes runner{0%{stroke-dashoffset:72;opacity:0}3%{opacity:.9}14%,100%{stroke-dashoffset:-520;opacity:0}}
 @keyframes meter{0%,100%{opacity:.12;transform:scale(.5)}4%{opacity:1;transform:scale(1.15)}9%,94%{opacity:.78;transform:none}}
 @media(prefers-reduced-motion:reduce){.tileIcon,.tileHalo,.tileEdge,.tileDot{animation:none!important}.tileHalo{opacity:.43}}
 </style>`
 body=stackCSS+heading('Tech stack')+c.stack.map((tool,i)=>{
   const x=35+i%8*153,y=84+Math.floor(i/8)*151
   const color=c[theme+'IconColors']?.[tool] || accent
   const delay=((i%8)*.145+Math.floor(i/8)*.32-3.1).toFixed(3)
   const timing=`style="animation-delay:${delay}s"`
   const backing=tool==='JavaScript' ? box(x+44,y+23,49,49,'#181818',1) : ''
   const halo=theme==='dark' ? .31 : .16
   return `<defs>
   <radialGradient id="halo${i}"><stop stop-color="${color}" stop-opacity="${halo}"/><stop offset="1" stop-color="${color}" stop-opacity="0"/></radialGradient>
   <linearGradient id="tint${i}" x2="0" y2="1"><stop stop-color="${color}" stop-opacity=".08"/><stop offset="1" stop-color="${color}" stop-opacity=".01"/></linearGradient>
   </defs>
   <g class="tileDot" ${timing}>${box(1246-(c.stack.length-i)*16,37,11,11,color,2)}</g>
   <g transform="translate(${x} ${y})">
     <rect x="0" y="0" width="137" height="137" rx="15" fill="${empty}" fill-opacity=".55" stroke="${border}" stroke-width="1.5"/>
     <rect width="137" height="137" rx="15" fill="url(#tint${i})"/>
     <rect class="tileEdge" ${timing} width="137" height="137" rx="15" fill="none" stroke="${color}" stroke-width="2.5"/>
     <g class="tileHalo" opacity=".43" ${timing}><rect x="9" y="1" width="119" height="99" fill="url(#halo${i})"/></g>
   </g>
   <g class="tileIcon" ${timing}>${backing}${icon(tool,x+42,y+21,53,color)}</g>
   ${text(x+68.5,y+112,tool,21,ink,'middle',121)}`
 }).join('')
 await card('stack',1280,100+151*Math.ceil(c.stack.length/8),body,'Tech stack: '+c.stack.join(', '))
 const stats=[['Commits',data.commits],['PRs',data.prs],['Issues',data.issues],['Stars',data.stars],['Repos',data.repos]]
 const max=Math.max(...stats.map(a=>a[1]),1)
 body=heading('GitHub stats',630,true)+stats.map(([label,v],i)=>{
   const x=81+i*117,n=Math.ceil(Math.log1p(v)*10/Math.log1p(max))
   return glow(x,346-n*22,122,96,.6+i*.19)+text(x,381,label,22,ink,'middle')+group('rise',text(x,333-n*22,v.toLocaleString('en-US'),26,ink,'middle',110),n*.08+i*.12)+
     map(40,j=>Math.floor(j/4)<n+2?"":box(x-42+j%4*22,323-Math.floor(j/4)*22,19,19,empty))+
     map(n*4,j=>sq(x-42+j%4*22,323-Math.floor(j/4)*22,19,shades[Math.min(4,1+Math.floor(j/12))],j*.022+i*.1,'drop'))
 }).join('')
 const label=sample?'Sample data. ':''
 await card('stats',630,410,body,label+stats.map(a=>a.join(' ')).join(', '),49)
 body=heading('Languages',630,true)+map(100,i=>sq(35+i%10*28,93+Math.floor(i/10)*28,24,colors[grid[i]]||empty,i*.016,'wave'))+
 langs.map((l,i)=>{
   const y=135+i*42
   return group('pulse',box(351,y-16,17,17,colors[i]),i*.2)+anim(text(381,y,l.name,21,ink,'start',147)+text(596,y,l.n+'%',22,ink,'end'),i*.2)
 }).join('')
 if(!langs.length)body+=text(350,235,'No language data',20,muted)
 await card('languages',630,410,body,label+(langs.map(l=>l.name+' '+l.n+'%').join(', ')||'No languages'),49)
 const start=days[0]?.weekday||0
 const dateRange=a=>a.length?a[0].date+' / '+a.at(-1).date:'No active days'
 const peak=Math.max(1,...days.map(d=>d.contributionCount))
 const first=days.indexOf(best[0])
 body=heading('Contribution calendar',1280,true)
 let last=-80
 body+=days.map((d,i)=>{
   const x=34+Math.floor((i+start)/7)*16,y=135+d.weekday*16
   const v=d.contributionCount,l=v?Math.ceil(4*Math.sqrt(v/peak)):0
   let title=''
   if(d.date.endsWith('-01')&&x>last+44&&x<838){
     title=text(x,115,new Date(d.date).toLocaleString('en',{month:'short',timeZone:'UTC'}),16,muted)
     last=x
   }
   const highlight=i>=first&&i<first+best.length
   return title+(highlight?glow(x+6,y+6,34,34,1.1+(i-first)/best.length*1.8):'')+sq(x,y,13,shades[l],i*.0026)+(highlight?sq(x,y,13,accent,1.1+(i-first)/best.length*1.8,'lit'):'')
 }).join('')
 body+=text(34,291,'Less',17,muted)+map(5,i=>sq(92+i*19,278,14,shades[i],i*.1))+text(196,291,'More',17,muted)+text(885,291,'Last 12 months',17,muted,'end')
 body+=sheen(34,135,862,110,2.6)+box(916,85,2,219,border)
 const metrics=[['Contributions',data.total,days],['Current streak',run.length,run],['Longest streak',best.length,best]]
 body+=metrics.map(([key,val,dates],i)=>glow(1200,101+78*i,158,79,i*.42)+anim(text(949,108+78*i,key,20)+text(1242,108+78*i,val+(i?'d':''),25,accent,'end')+text(949,137+78*i,dateRange(dates),17,muted),.3*i)).join('')
 await card('streak',1280,340,body,label+metrics.map(([k,v,a])=>k+' '+v+' '+dateRange(a)).join('; '))
 await card('projects',1280,82,heading('Selected projects')+glow(1185,42,185,80)+map(5,i=>sq(1130+i*23,32,18,shades[i],i*.16,'wave')),'Selected projects')
 for(const [i,project] of c.projects.entries()){
   const {name,description,language,tags,link}=project
   const lines=['']
   for(const word of description.split(' ')){
     if(lines.at(-1).length+word.length>=43)lines.push('')
     lines[lines.length-1]=(lines.at(-1)+' '+word).trim()
   }
   const mark=marks[project.symbol]||marks.download
   body=glow(57,46,144,118,i*.33)+map(49,j=>{
     const x=j%7,y=Math.floor(j/7)
     return sq(33+x*7,22+y*7,6,mark[y]&(64>>x)?accent:empty,(x+y)*.055)
   })
   body+=anim(text(102,57,name,32,ink,'start',435)+group('jump',`<path d="M565 62l28-28m-24 0h24v24" stroke="${accent}" fill="none" stroke-width="4"/>`,i*.33))
   body+=lines.map((line,n)=>anim(text(33,107+n*30,line,22,ink,'start',562),.24+n*.15)).join('')
   let offset=34
   body+=anim(box(offset,212,16,16,({Python:accent,Java:mid,Rust:red})[language]||accent)+text(offset+28,227,language,20),.6)
   offset+=60+language.length*12
   body+=tags.map((tag,j)=>{
     const w=28+tag.length*11,xx=offset
     offset+=w+12
     return anim(box(xx,199,w,40,empty,7)+text(xx+w/2,226,tag,19,accent,'middle'),.8+j*.17)
   }).join('')
   body+=sheen(33,199,offset-45,40,i*.48)
   await card('repo-'+(i+1),630,268,body,name+' - '+description+' '+language+', '+tags.join(', '),49,link)
 }
 let linkIndex=0
 for(const [key,url] of Object.entries(c.links)){
   const [title,href]=url?[key,url]:c.fallbackLinks[key]
   const t=linkIndex++*.24
   body=glow(44,46,120,100,t)+group('pulse',icon(title,27,29,34,accent),t)+anim(text(78,54,title,23,ink,'start',160),.2)+map(25,j=>{
     const x=j%5,y=Math.floor(j/5)
     return (x+y===4||(!y&&x>0)||(x===4&&y<4))?sq(251+x*5,34+y*5,4.5,accent,.3+x*.08+t,'wave'):''
   })
   await card('link-'+key.toLowerCase(),300,92,body,title,23,href)
 }
 body=glow(902,57,168,110,1.7)+text(35,66,'$ git push origin main',23)+map(26,i=>box(382+i*20,49,16,16,empty)+sq(382+i*20,49,16,shades[1+Math.floor(i/7)],i*.064,'wave'))+anim(text(1242,66,'Everything up-to-date',23,accent,'end'),1.7)
 body+=group('blink',box(349,46,11,23,accent,1))+sheen(382,49,516,16,1.4)
 await card('footer',1280,116,body,'git push origin main - Everything up-to-date')
}
let md='<!-- Generated by profile/render.mjs. Edit profile/config.json. -->\n\n'
for(let i=0;i<rows.length;){
 const n=({100:1,49:2,23:4})[rows[i].percentage]
 md+='<p align="center">\n'+rows.slice(i,i+n).map(({id,alt,percentage,link})=>{
   const base='profile/cards/'+id
   const pic=`<picture><source media="(prefers-color-scheme: dark)" srcset="${base}-dark.svg"><img src="${base}-light.svg" width="${percentage}%" alt="${esc(alt)}"></picture>`
   return link?`<a href="${esc(link)}">${pic}</a>`:pic
 }).join(' ')+'\n</p>\n\n'
 i+=n
}
fs.writeFileSync('README.md',md.trimEnd()+'\n')
console.log(rows.length*2,'SVGs written.',sample?'Sample data':'GitHub data')
