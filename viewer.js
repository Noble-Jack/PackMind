let selected='',hover='',filterSku='',numbers=false,film=null,speed=1,playing=false,animation=0,stamp=0
const countBefore=i=>activePlan().boxes.slice(0,i).reduce((sum,b)=>sum+b.length,0)
function pauseFilm(){
 cancelAnimationFrame(animation)
 playing=false
 if($('play'))$('play').textContent=t('▶ 播放','▶ Play')
}
function clearView(){
 pauseFilm()
 selected=hover=filterSku=''
 film=null
}
function chooseItem(id){
 pauseFilm()
 selected=id
 hover=''
 film=null
 if(id){
   page=activePlan().boxes.findIndex(b=>b.some(p=>p.id===id))
   filterSku=''
 }
 render()
}
function toolsFor(r){
 if(r.bad.length)return ''
 const all=r.boxes.flat(),n=all.length
 const pos=film??n
 return `<div class="toolrow">
 <select id="sku" onchange="filterSku=this.value;selected=hover='';render()"><option value="">${t('全部 SKU','All SKUs')}</option>${['A','B','C','D','E'].map(k=>`<option ${filterSku===k?'selected':''}>${k}</option>`).join('')}</select>
 <select id="item" onchange="chooseItem(this.value)"><option value="">${t('定位商品','Find item')}</option>${all.filter(p=>p.id.startsWith(filterSku)).map(p=>`<option ${selected===p.id?'selected':''}>${p.id}</option>`).join('')}</select>
 <button class="mini ${numbers?'on':''}" onclick="numbers=!numbers;render()">${t('编号','Labels')}</button>
 ${selected?`<button class="mini" onclick="chooseItem('')">× ${selected}</button>`:''}
 </div>
 <div class="toolrow film"><button class="mini" id="play" onclick="toggleFilm()">${playing?t('Ⅱ 暂停','Ⅱ Pause'):t('▶ 播放','▶ Play')}</button>
 <button class="mini" onclick="seek(0)">|◀</button>
 <input aria-label="${t('装箱进度','Packing progress')}" id="timeline" type="range" step="1" min="0" max="${n}" value="${Math.floor(pos)}" oninput="seek(+this.value)">
 <small id="progress">${Math.floor(pos)}/${n}</small>
 <select id="speed" onchange="speed=+this.value">${[.5,1,2,4].map(v=>`<option value="${v}" ${v===speed?'selected':''}>${v}×</option>`).join('')}</select></div>`
}
function reveal(pos){
 const n=activePlan().boxes.flat().length
 film=Math.min(n,pos)
 let i=0
 while(i+1<activePlan().boxes.length&&film>countBefore(i+1))i++
 if(i!==page){page=i;render()}
 $('timeline').value=Math.floor(film)
 $('progress').textContent=Math.floor(film)+'/'+n
 draw()
 if(film>=n)pauseFilm()
}
function prepareFilm(){
 selected=hover=filterSku=''
 gap=false
 expand(0,true)
 render()
}
function seek(pos){
 pauseFilm()
 if(selected||filterSku||gap||spread||target)prepareFilm()
 reveal(pos)
}
function toggleFilm(){
 if(playing){pauseFilm();return}
 const start=film===null||film>=result.items.length?0:film
 prepareFilm()
 playing=true
 $('play').textContent=t('Ⅱ 暂停','Ⅱ Pause')
 reveal(start)
 stamp=performance.now()
 function advance(now){
   if(!playing)return
   reveal(film+Math.max(0,Math.min(100,now-stamp))*speed/520)
   stamp=now
   if(playing)animation=requestAnimationFrame(advance)
 }
 animation=requestAnimationFrame(advance)
}
function visibleBox(){
 const box=activePlan().boxes[page]
 if(film===null)return box
 const shown=Math.max(0,film-countBefore(page))
 const part=shown%1
 return box.slice(0,Math.ceil(shown)).map((p,i)=>i===Math.floor(shown)&&part?
   {...p,z:p.z+Math.min(15,45-p.z-p.h)*(1-part)**2}:p)
}
function detail(){
 if(!$('info'))return
 const id=hover||selected
 const p=activePlan().boxes[page].find(p=>p.id===id)
 $('info').hidden=!p
 if(!p)return
 $('info').innerHTML=`<strong>${id}　·　BOX ${page+1}</strong>　${p.w} × ${p.d} × ${p.h} cm　·　${Pack.kinds[p.k][3]/1000} kg<br>
 XYZ (${p.x}, ${p.y}, ${p.z}) cm　·　${t('支撑 100% · 无碰撞','100% supported · No collision')}`
}
function pointer(c){
 c.onwheel=e=>{e.preventDefault();setScale(cad.scale*Math.exp(-e.deltaY*.001))}
 let x=0,y=0,moved=false
 function hit(e){
   if(c.id!=='scene'||activePlan().bad.length)return ''
   const rect=c.getBoundingClientRect()
   const ctx=c.getContext('2d')
   return c.targets?.findLast(o=>ctx.isPointInPath(o.path,2*(e.clientX-rect.left),2*(e.clientY-rect.top)))?.id||''
 }
 c.onpointerdown=e=>{x=e.clientX;y=e.clientY;moved=false;c.setPointerCapture(e.pointerId)}
 c.onpointermove=e=>{
   if(c.hasPointerCapture(e.pointerId)){
     if(Math.hypot(e.clientX-x,e.clientY-y)<4&&!moved)return
     moved=true;hover=''
     angle+=(e.clientX-x)*.01;lift=Math.min(1.5,Math.max(.1,lift+(e.clientY-y)*.01))
     x=e.clientX;y=e.clientY;draw()
   }else if(!playing){
     const next=hit(e)
     if(next!==hover){hover=next;draw()}
   }
 }
 c.onpointerleave=()=>{if(hover){hover='';draw()}}
 c.onpointerup=e=>{
   if(moved||c.id!=='scene'||activePlan().bad.length)return
   const id=hit(e)
   if(id||selected)chooseItem(selected===id?'':id)
 }
}
