// SVG-only motion. Static geometry is the resting frame, including in reduced motion.
export function effects(theme,accent,red){
 const dark=theme==='dark'
 const group=(cls,content,delay=0)=>`<g class="${cls}" style="animation-delay:${(delay-3.1).toFixed(3)}s">${content}</g>`
 const glow=(x,y,w,h,delay=0)=>group('aura',`<ellipse cx="${x}" cy="${y}" rx="${w/2}" ry="${h/2}" fill="url(#bloom)"/>`,delay)
 function sheen(x,y,w,h,delay=0){
   const span=Math.round(w*.38)
   return `<svg x="${x}" y="${y}" width="${w}" height="${h}" overflow="hidden"><g class="glint" opacity="0" style="--travel:${w+span}px;animation-delay:${(delay-3.1).toFixed(3)}s"><rect x="-${span}" width="${span}" height="${h}" fill="url(#shine)"/></g></svg>`
 }
 function frame(id,w,h){
   if(id==='stack')return ''
   const index=Number(id.split('-')[1])||0
   const color=red
   return `<defs>
     <radialGradient id="bloom"><stop stop-color="${color}" stop-opacity="${dark ? .34 : .18}"/><stop offset="1" stop-color="${color}" stop-opacity="0"/></radialGradient>
     <linearGradient id="shine" x1="0" y1="0" x2="1" y2=".15"><stop stop-color="#fff" stop-opacity="0"/><stop offset=".48" stop-color="#fff" stop-opacity=".38"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></linearGradient>
     <linearGradient id="edge"><stop stop-color="${red}"/><stop offset=".5" stop-color="${accent}"/><stop offset="1" stop-color="${red}"/></linearGradient>
   </defs>
   <rect class="rim" x="1.7" y="1.7" width="${w-3.4}" height="${h-3.4}" rx="21" pathLength="100" fill="none" stroke="url(#edge)" stroke-width="2.5" stroke-linecap="round" stroke-dasharray="9 101" opacity="0" style="animation-delay:${(index*.29-3.1).toFixed(2)}s"/>`
 }
 const css=`
 .aura,.jump,.pulse,.glint,.rim,.blink,.rise,.wave{
   transform-box:fill-box;transform-origin:center;animation:aura 12s ease-in-out infinite
 }
 .aura{opacity:.5}.jump{animation-name:jump}.pulse{animation-name:pulse}
 .glint{animation-name:glint}.rim{animation-name:rim}.blink{animation-name:blink}
 .rise{animation-name:rise}.wave{animation-name:wave}
 @keyframes aura{0%,100%{opacity:0}8%,61%{opacity:1}19%,49%,91%{opacity:.43}}
 @keyframes rim{0%,34%,100%{opacity:0}5%,25%{opacity:.72}0%{stroke-dashoffset:9}34%,100%{stroke-dashoffset:-101}}
 @keyframes glint{0%,18%{transform:translateX(0);opacity:0}21%,33%{opacity:.82}37%,100%{transform:translateX(var(--travel));opacity:0}}
 @keyframes jump{0%,25%,32%,100%{transform:none}28%{transform:translate(4px,-4px)}}
 @keyframes pulse{0%,100%{opacity:.1;transform:scale(.6)}4%,46%,93%{opacity:1;transform:none}8%,50%{transform:scale(1.18);filter:brightness(1.35)}14%,56%{transform:none;filter:brightness(1)}}
 @keyframes rise{0%,100%{opacity:0;transform:translateY(10px)}4%,92%{opacity:1;transform:none}}
 @keyframes wave{0%,100%{opacity:0;transform:scale(.3)}3%,48%,94%{opacity:1;transform:none}51%{transform:translateY(-3px);filter:brightness(1.4)}55%{transform:none;filter:brightness(1)}}
 @keyframes blink{0%,6%,12%,18%,24%,30%,100%{opacity:0}3%,9%,15%,21%,27%{opacity:1}}
 @media(prefers-reduced-motion:reduce){.rim,.glint,.blink{opacity:0}*{animation:none!important}}
 `
 return {group,glow,sheen,frame,css:css.trim()}
}
