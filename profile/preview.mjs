import http from 'node:http'
import fs from 'node:fs'
const cards=new Set(fs.readdirSync('profile/cards').map(f=>'/profile/cards/'+f))
function preview(theme){
 const markup=fs.readFileSync('README.md','utf8').replace(/<source [^>]+>/g,'').replaceAll('-light.svg','-'+theme+'.svg')
 return '<section id="'+theme+'"><article>'+markup+'</article></section>'
}
http.createServer((req,res)=>{
 if(cards.has(req.url)){
   res.writeHead(200,{'Content-Type':'image/svg+xml','Cache-Control':'no-store'})
   return res.end(fs.readFileSync('.'+req.url))
 }
 if(req.url!=='/'){res.writeHead(404);return res.end()}
 res.writeHead(200,{'Content-Type':'text/html; charset=utf-8','Cache-Control':'no-store'})
 res.end(`<!doctype html><html lang="en"><meta name="viewport" content="width=device-width,initial-scale=1"><title>README preview</title>
 <style>body{margin:0;font:14px system-ui;background:#0d1117}nav{position:sticky;top:0;background:#21262d;color:white;padding:13px;text-align:center}a{color:inherit;margin:0 10px}section{padding:24px 12px;scroll-margin-top:46px}#light{background:white}article{max-width:896px;margin:auto}p{margin:0 0 12px;font-size:0;display:flex;align-items:center;justify-content:space-between}article a, picture{display:contents;margin:0}img{display:block}</style>
 <nav>README preview <a href="#light">Light</a><a href="#dark">Dark</a></nav>`+preview('light')+preview('dark')+'</html>')
}).listen(4173,'127.0.0.1',()=>console.log('http://127.0.0.1:4173/'))
