'use strict'
const cad={scale:1,wire:false,opacity:1,dimensions:true}
function cadReset(){angle=-.68;lift=.56;Object.assign(cad,{scale:1,wire:false,opacity:1,dimensions:true})}
function setScale(n){
 cad.scale=Math.min(3,Math.max(.4,n))
 $('zoomLevel').textContent=Math.round(100*cad.scale)+'%'
 draw()
}
function camera(i){
 const views=[[-Math.PI/4,Math.asin(1/Math.sqrt(3))],[0,Math.PI/2],[0,0],[Math.PI/2,0]]
 ;[angle,lift]=views[i]
 setScale(1)
}
function fullView(){
 const view=$('scene').closest('.view')
 if(document.fullscreenElement)document.exitFullscreen()
 else if(view.requestFullscreen)view.requestFullscreen().catch(()=>view.classList.toggle('large'))
 else view.classList.toggle('large')
}
document.addEventListener('fullscreenchange',()=>requestAnimationFrame(draw))
function cadPanel(){
 return `<div class="cad toolrow">
 ${['ISO',t('顶','Top'),t('正','Front'),t('侧','Side')].map((n,i)=>`<button class="mini" onclick="camera(${i})">${n}</button>`).join('')}
 <button id="wire" class="mini ${cad.wire?'on':''}" onclick="cad.wire=!cad.wire;this.classList.toggle('on');draw()">${t('线框','Wire')}</button>
 <button class="mini ${cad.dimensions?'on':''}" onclick="cad.dimensions=!cad.dimensions;this.classList.toggle('on');draw()">${t('尺寸','Size')}</button>
 <input type="range" min="10" max="100" value="${100*cad.opacity}" aria-label="${t('不透明度','Opacity')}" title="${t('商品不透明度','Opacity')}" oninput="cad.opacity=this.value/100;draw()">
 <button class="mini" id="zoomLevel" onclick="setScale(1)">${Math.round(cad.scale*100)}%</button>
 <button class="mini" title="${t('全屏','Fullscreen')}" onclick="fullView()">⛶</button></div>`
}
function cadOverlay(ctx,point,w,h,L,W,H){
 ctx.save()
 const origin=point(0,0,0)
 ctx.font='bold 11px Consolas';ctx.textAlign='center'
 const vectors=[[L,0,0],[0,W,0],[0,0,H]]
 vectors.forEach((v,i)=>{
   const end=point(...v),x=(end[0]-origin[0])/v[i],y=(end[1]-origin[1])/v[i]
   const len=Math.hypot(x,y)
   if(len<.01)return
   const X=-w/2+39,Y=h/2-42
   ctx.strokeStyle=ctx.fillStyle=['#d44154','#01885e','#286ad7'][i]
   ctx.lineWidth=1.6;ctx.beginPath();ctx.moveTo(X,Y);ctx.lineTo(X+23*x/len,Y+23*y/len);ctx.stroke()
   ctx.fillText('XYZ'[i],X+31*x/len,Y+31*y/len+4)
 })
 if(cad.dimensions){
   ctx.textAlign='right';ctx.font='12px Consolas, monospace'
   ctx.fillStyle='#ffffffdc';ctx.fillRect(w/2-153,-h/2+4,148,22)
   ctx.fillStyle='#254763';ctx.fillText([L,W,H].join(' × ')+' cm',w/2-11,-h/2+19)
   if(!spread&&!gap){
     const sx=Math.sin(angle)>0?0:L,sy=Math.cos(angle)>0?0:W
     const edges=[[[0,sy,0],[L,sy,0]],[[sx,0,0],[sx,W,0]],[[sx,sy,0],[sx,sy,H]]]
     ctx.textAlign='center'
     edges.forEach(([u,v],i)=>{
       const [x0,y0]=point(...u),[x1,y1]=point(...v)
       if(Math.hypot(x1-x0,y1-y0)<50)return
       const x=(x0+x1)/2,y=(y0+y1)/2
       ctx.fillStyle='#213854d9';ctx.fillRect(x-14,y-9,28,18)
       ctx.fillStyle='white';ctx.fillText([L,W,H][i],x,y+4)
     })
   }
 }
 ctx.restore()
}
let nodeIndex=-1
function progressRing(name,log){
 const event=log.findLast(e=>e.name===name)
 const f=event?(event.iteration||160)/160:0
 return `<circle cx="-81" r="7" fill="var(--paper)" stroke="var(--b)" stroke-width="3"/><circle cx="-81" r="7" fill="none" stroke="var(--g)" stroke-width="3" stroke-dasharray="${44*f} 45" transform="rotate(-90 -81 0)"/>`
}
function flowPaths(pos,miners,last,Y,done){
 if(matchMedia('(prefers-reduced-motion: reduce)').matches||paused&&!done)return ''
 const dot=(path,color='var(--g)',dur=1.6)=>`<circle r="4.5" fill="${color}"><animateMotion dur="${dur}s" repeatCount="indefinite" path="${path}"/></circle>`
 return pos.map((y,i)=>{
   if(!done&&miners[i]!==last?.name)return ''
   const wire=`M150 ${Y} C205 ${Y} 192 ${y} 245 ${y} L385 ${y} C440 ${y} 430 ${Y} 473 ${Y}`
   if(!done)return dot(wire,miners[i]==='Probe'?'#d44154':'var(--g)',.44)
   const r=result.rows.find(v=>v.name===miners[i])
   return r?.share?dot(`M736 ${Y} C690 -8 435 -8 380 ${y}`,'#e59922',1.3+i*.21):''
 }).join('')
}
function nodeDetail(i){
 nodeIndex=i
 const name=[...labNames,'Probe','Echo 1','Echo 2'][i]
 const list=(race?historyLog:result.events).filter(e=>e.name===name),e=list.at(-1)
 const r=!race&&result.rows.find(v=>v.name===name)
 $('nodeDetail').innerHTML=`<div class="proof"><div class="flex"><strong>${name}</strong>
 <small>${list.reduce((a,b)=>a+b.ms,0).toFixed(2)} ms</small>
 <button class="push mini" onclick="nodeIndex=-1;$('nodeDetail').innerHTML=''">×</button></div>
 <p>${e?describe(e):t('等待发题','Waiting')} ${e?.iteration?'/160':''} ${e?.pattern?' · '+e.pattern:''}
 ${r?' · '+t('奖励权重 ','Share ')+ratio(r.share):''}</p>
 ${r?`<button class="mini" onclick="choose(${result.rows.indexOf(r)});showPage(0)">${t('检查方案','Inspect')}</button>`:''}</div>`
}
